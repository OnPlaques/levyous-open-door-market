// Web Push (RFC 8030, VAPID RFC 8292, message encryption RFC 8291) using only WebCrypto, so it
// runs on the Cloudflare Worker with no extra packages.

const textEncoder = new TextEncoder();
const encoder = {
  encode: (text: string): Uint8Array<ArrayBuffer> => new Uint8Array(textEncoder.encode(text)),
};

export type VapidKeys = { publicKey: string; privateJwk: JsonWebKey };
export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushSendResult = { ok: boolean; status: number; gone: boolean };

export function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const byte of view) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const padded = text
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(text.length / 4) * 4, "=");
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function concat(...parts: Uint8Array<ArrayBuffer>[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** A new key pair for signing notifications. The public key goes to phones, the private stays here. */
export async function generateVapidKeys(): Promise<VapidKeys> {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
    "verify",
  ]);
  const publicRaw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  return { publicKey: toBase64Url(publicRaw), privateJwk };
}

/** The `Authorization` header that proves the notification comes from this website. */
export async function vapidAuthorization(
  endpoint: string,
  keys: VapidKeys,
  subject: string,
  now: number = Date.now(),
): Promise<string> {
  const audience = new URL(endpoint).origin;
  const header = toBase64Url(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = toBase64Url(
    encoder.encode(
      JSON.stringify({ aud: audience, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject }),
    ),
  );
  const signingKey = await crypto.subtle.importKey(
    "jwk",
    keys.privateJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    signingKey,
    encoder.encode(`${header}.${claims}`),
  );
  return `vapid t=${header}.${claims}.${toBase64Url(signature)}, k=${keys.publicKey}`;
}

async function hkdf(
  salt: Uint8Array<ArrayBuffer>,
  ikm: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  bytes: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8),
  );
}

/** Encrypts a message for one phone (aes128gcm content coding). */
export async function encryptForPhone(
  message: string,
  target: Pick<PushTarget, "p256dh" | "auth">,
  random?: { salt?: Uint8Array<ArrayBuffer>; senderKeys?: CryptoKeyPair },
): Promise<Uint8Array<ArrayBuffer>> {
  const phonePublic = fromBase64Url(target.p256dh);
  const authSecret = fromBase64Url(target.auth);
  const salt = random?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const sender =
    random?.senderKeys ??
    (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]));
  const senderPublic = new Uint8Array(await crypto.subtle.exportKey("raw", sender.publicKey));

  const phoneKey = await crypto.subtle.importKey(
    "raw",
    phonePublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: phoneKey }, sender.privateKey, 256),
  );

  const keyInfo = concat(encoder.encode("WebPush: info\0"), phonePublic, senderPublic);
  const secret = await hkdf(authSecret, shared, keyInfo, 32);
  const contentKey = await hkdf(salt, secret, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, secret, encoder.encode("Content-Encoding: nonce\0"), 12);

  // One record: the message, then 0x02 to mark it as the last one.
  const plain = concat(encoder.encode(message), new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey("raw", contentKey, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aesKey, plain),
  );

  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = senderPublic.length;
  return concat(header, senderPublic, cipher);
}

/** Sends one notification. `gone` means the phone unsubscribed, so the entry should be removed. */
export async function sendPush(
  target: PushTarget,
  message: string,
  keys: VapidKeys,
  subject: string,
  options: { ttl?: number; urgency?: "very-low" | "low" | "normal" | "high" } = {},
): Promise<PushSendResult> {
  const body = await encryptForPhone(message, target);
  const response = await fetch(target.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuthorization(target.endpoint, keys, subject),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(options.ttl ?? 86400),
      Urgency: options.urgency ?? "high",
    },
    body,
  });
  return {
    ok: response.ok,
    status: response.status,
    gone: response.status === 404 || response.status === 410,
  };
}
