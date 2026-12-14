import { describe, expect, it } from "vitest";

import {
  encryptForPhone,
  fromBase64Url,
  generateVapidKeys,
  toBase64Url,
  vapidAuthorization,
} from "./web-push";

const decoder = new TextDecoder();

/** What a phone does with the message: the other half of the encryption. */
async function decryptAsPhone(
  body: Uint8Array<ArrayBuffer>,
  phone: CryptoKeyPair,
  authSecret: Uint8Array<ArrayBuffer>,
): Promise<string> {
  const salt = body.slice(0, 16);
  const size = new DataView(body.buffer, body.byteOffset).getUint32(16, false);
  const idLength = body[20] ?? 0;
  const senderPublic = body.slice(21, 21 + idLength);
  const cipher = body.slice(21 + idLength);
  const enc = new TextEncoder();
  const phonePublic = new Uint8Array(await crypto.subtle.exportKey("raw", phone.publicKey));

  const senderKey = await crypto.subtle.importKey(
    "raw",
    senderPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: senderKey }, phone.privateKey, 256),
  );
  const derive = async (s: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, n: number) =>
    new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: "HKDF",
          hash: "SHA-256",
          salt: s,
          info,
        },
        await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]),
        n * 8,
      ),
    );
  const info = new Uint8Array([...enc.encode("WebPush: info\0"), ...phonePublic, ...senderPublic]);
  const secret = await derive(authSecret, shared, info, 32);
  const key = await derive(salt, secret, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await derive(salt, secret, enc.encode("Content-Encoding: nonce\0"), 12);
  const plain = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce },
      await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"]),
      cipher,
    ),
  );
  expect(size).toBe(4096);
  expect(plain[plain.length - 1]).toBe(2);
  return decoder.decode(plain.slice(0, -1));
}

describe("web push", () => {
  it("encrypts a message the phone can read", async () => {
    const phone = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
      "deriveBits",
    ]);
    const authSecret = crypto.getRandomValues(new Uint8Array(16));
    const target = {
      p256dh: toBase64Url(await crypto.subtle.exportKey("raw", phone.publicKey)),
      auth: toBase64Url(authSecret),
    };
    const message = JSON.stringify({
      title: "Shop 2 · Sigito",
      body: "Closed the day. Cash KSh 5,200",
    });
    const body = await encryptForPhone(message, target);
    expect(await decryptAsPhone(body, phone, authSecret)).toBe(message);
  });

  it("signs a notification with the website's key", async () => {
    const keys = await generateVapidKeys();
    expect(fromBase64Url(keys.publicKey)).toHaveLength(65);
    const header = await vapidAuthorization(
      "https://fcm.googleapis.com/fcm/send/abc",
      keys,
      "mailto:a@b.co",
    );
    const match = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(header);
    expect(match).not.toBeNull();
    const claims = JSON.parse(decoder.decode(fromBase64Url(match![2]!)));
    expect(claims.aud).toBe("https://fcm.googleapis.com");
    const publicKey = await crypto.subtle.importKey(
      "raw",
      fromBase64Url(keys.publicKey),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const ok = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      publicKey,
      fromBase64Url(match![3]!),
      new TextEncoder().encode(`${match![1]}.${match![2]}`),
    );
    expect(ok).toBe(true);
  });
});
