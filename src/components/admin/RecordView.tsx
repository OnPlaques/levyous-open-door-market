import { createContext, useContext, useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Paperclip, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Confirm, SELECT_CLASS } from "@/components/admin/Confirm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addPurchase,
  addTransfer,
  attachReceipt,
  deletePurchase,
  deleteTransfer,
  getReceiptUrl,
  saveClosing,
  submitRecord,
  unlockRecord,
  type DailyRecord,
  type OwnerSend,
  type Purchase,
} from "@/data/records";
import { useMe } from "@/data/session";
import { addOwnerSend, deleteOwnerSend } from "@/data/workflow";
import {
  ACCOUNTS,
  ACCOUNT_LABEL,
  dayFlags,
  expectedBalances,
  summariseDay,
  type Account,
  type Balances,
} from "@/lib/daily-record";
import { formatDateTime, formatDay } from "@/lib/dates";
import { formatKsh, parseMoney } from "@/lib/money";
import { RECEIPT_ACCEPT, receiptProblem } from "@/lib/receipt";

/** Which of Cash, Float and Till this worker records. The owner sees all three. */
const AccountsContext = createContext<readonly Account[]>(ACCOUNTS);
const useAccounts = () => useContext(AccountsContext);

function BalanceRow({ balances }: { balances: Balances }) {
  const accounts = useAccounts();
  return (
    <dl
      className={`grid gap-3 ${accounts.length === 1 ? "grid-cols-1" : accounts.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
    >
      {accounts.map((account) => (
        <div key={account}>
          <dt className="text-sm text-muted-foreground">{ACCOUNT_LABEL[account]}</dt>
          <dd
            className={`font-medium tabular-nums ${balances[account] < 0 ? "text-destructive" : ""}`}
          >
            {formatKsh(balances[account])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ErrorText({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className="text-sm font-medium text-destructive">
      {children}
    </p>
  ) : null;
}

function AccountSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Account;
  onChange: (value: Account) => void;
}) {
  const accounts = useAccounts();
  return (
    <select
      id={id}
      className={SELECT_CLASS}
      value={value}
      onChange={(e) => onChange(e.target.value as Account)}
    >
      {accounts.map((account) => (
        <option key={account} value={account}>
          {ACCOUNT_LABEL[account]}
        </option>
      ))}
    </select>
  );
}

function PurchaseDialog({
  record,
  camera,
  onDone,
}: {
  record: DailyRecord;
  /** Workers take the receipt photo with the camera; they cannot pick a file. */
  camera: boolean;
  onDone: (saved: boolean, warning?: string | null) => void;
}) {
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<Record<Account, { on: boolean; amount: string }>>({
    cash: { on: false, amount: "" },
    float: { on: false, amount: "" },
    till: { on: false, amount: "" },
  });
  const [receipt, setReceipt] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const accounts = useAccounts();
  const lines = accounts.flatMap((account) => {
    const entry = picked[account];
    const value = entry.on ? parseMoney(entry.amount) : null;
    return entry.on && value !== null && value > 0 ? [{ account, value }] : [];
  });
  const total = lines.reduce((sum, l) => sum + l.value, 0);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const chosen = accounts.filter((a) => picked[a].on);
    if (chosen.length === 0)
      return setError("Tick where the money came from: Cash, Float or Till.");
    if (lines.length !== chosen.length) {
      return setError("Enter an amount above 0 for each one you ticked.");
    }
    if (receipt) {
      const invalid = receiptProblem(receipt);
      if (invalid) return setError(invalid);
    }
    setError(null);
    setSaving(true);
    let warning: string | null = null;
    for (const [index, line] of lines.entries()) {
      const result = await addPurchase(
        record,
        {
          supplier: "Stock",
          description: note.trim() || "Stock added",
          amount: line.value,
          paidFrom: line.account,
        },
        index === 0 ? receipt : null,
      );
      if (result.error) {
        setSaving(false);
        return setError(
          index === 0
            ? result.error
            : `${result.error} Part of this was already saved. Check the list.`,
        );
      }
      warning = warning ?? result.warning;
    }
    setSaving(false);
    onDone(true, warning);
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onDone(false))}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Stock added</DialogTitle>
          <DialogDescription>
            Tick every place the money came from and enter how much came from each.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Money used to buy the stock</legend>
            {accounts.map((account) => (
              <div key={account} className="flex items-center gap-3">
                <label className="flex min-h-11 w-28 items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={picked[account].on}
                    onChange={(e) =>
                      setPicked((s) => ({
                        ...s,
                        [account]: { ...s[account], on: e.target.checked },
                      }))
                    }
                  />
                  {ACCOUNT_LABEL[account]}
                </label>
                <Input
                  aria-label={`Amount from ${ACCOUNT_LABEL[account]} (KSh)`}
                  inputMode="decimal"
                  placeholder="KSh"
                  className="h-12"
                  disabled={!picked[account].on}
                  value={picked[account].amount}
                  onChange={(e) =>
                    setPicked((s) => ({
                      ...s,
                      [account]: { ...s[account], amount: e.target.value },
                    }))
                  }
                />
              </div>
            ))}
            <p className="text-sm font-medium">
              Stock bought in total: <span className="tabular-nums">{formatKsh(total)}</span>
            </p>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="purchase-description">What was bought (optional)</Label>
            <Input
              id="purchase-description"
              className="h-12"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="purchase-receipt">Receipt photo (optional)</Label>
            <Input
              id="purchase-receipt"
              type="file"
              accept={camera ? "image/*" : RECEIPT_ACCEPT}
              {...(camera ? { capture: "environment" as const } : {})}
              className="h-12 pt-2.5"
              onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
            />
            <p className="text-sm text-muted-foreground">
              {camera
                ? "This opens your camera. Take a clear photo of the receipt."
                : "Choose a photo or PDF of the receipt."}
            </p>
          </div>
          <ErrorText>{error}</ErrorText>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => onDone(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : "Save stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SendDialog({ record, onDone }: { record: DailyRecord; onDone: (saved: boolean) => void }) {
  const [amount, setAmount] = useState("");
  const accounts = useAccounts();
  const [source, setSource] = useState<Account>(accounts[0] ?? "cash");
  const [method, setMethod] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = parseMoney(amount);
    if (value === null || value <= 0) return setError("Enter the amount as a number above 0.");
    setError(null);
    setSaving(true);
    const failed = await addOwnerSend(record, {
      amount: value,
      source,
      method: method.trim(),
      note: note.trim(),
    });
    setSaving(false);
    if (failed) return setError(failed);
    onDone(true);
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onDone(false))}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Money sent to the owner</DialogTitle>
          <DialogDescription>
            The owner will confirm when it arrives. The amount comes off the balance you pick.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="send-amount">Amount (KSh)</Label>
              <Input
                id="send-amount"
                inputMode="decimal"
                className="h-12"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="send-source">Taken from</Label>
              <AccountSelect id="send-source" value={source} onChange={setSource} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="send-method">How it was sent (optional)</Label>
            <Input
              id="send-method"
              className="h-12"
              maxLength={80}
              placeholder="M-Pesa, bank, handed over…"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="send-note">Note (optional)</Label>
            <Input
              id="send-note"
              className="h-12"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <ErrorText>{error}</ErrorText>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => onDone(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const SEND_STATUS: Record<OwnerSend["status"], string> = {
  pending: "Waiting for the owner",
  confirmed: "Owner confirmed",
  rejected: "Owner says not received",
};

function TransferDialog({
  recordId,
  onDone,
}: {
  recordId: string;
  onDone: (saved: boolean) => void;
}) {
  const accounts = useAccounts();
  const [from, setFrom] = useState<Account>(
    accounts.includes("till") ? "till" : (accounts[0] ?? "till"),
  );
  const [to, setTo] = useState<Account>(accounts.find((a) => a !== from) ?? "cash");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = parseMoney(amount);
    if (from === to) return setError("Choose two different balances.");
    if (value === null || value <= 0) return setError("Enter the amount as a number above 0.");
    setError(null);
    setSaving(true);
    const failed = await addTransfer(recordId, { from, to, amount: value });
    setSaving(false);
    if (failed) return setError(failed);
    onDone(true);
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onDone(false))}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Move money</DialogTitle>
          <DialogDescription>
            Use this when money moves between Cash, Float and Till.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="transfer-from">From</Label>
              <AccountSelect id="transfer-from" value={from} onChange={setFrom} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transfer-to">To</Label>
              <AccountSelect id="transfer-to" value={to} onChange={setTo} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="transfer-amount">Amount (KSh)</Label>
            <Input
              id="transfer-amount"
              inputMode="decimal"
              className="h-12"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <ErrorText>{error}</ErrorText>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => onDone(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : "Move money"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReceiptDialog({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const isPdf = purchase.receiptPath?.toLowerCase().endsWith(".pdf") ?? false;

  useEffect(() => {
    let active = true;
    void getReceiptUrl(purchase.receiptPath ?? "").then((link) => {
      if (!active) return;
      if (link) setUrl(link);
      else setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [purchase.receiptPath]);

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Receipt from {purchase.supplier}</DialogTitle>
          <DialogDescription>
            {purchase.description} · {formatKsh(purchase.amount)}
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            We could not open this receipt. Please try again.
          </p>
        ) : !url ? (
          <p className="text-muted-foreground">Opening…</p>
        ) : isPdf ? (
          <a
            className="font-medium text-primary underline"
            href={url}
            target="_blank"
            rel="noopener"
          >
            Open the PDF receipt
          </a>
        ) : (
          <img
            src={url}
            alt={`Receipt from ${purchase.supplier}`}
            className="w-full rounded-lg border"
          />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" className="h-11" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReceiptControl({
  record,
  purchase,
  editing,
  onChanged,
}: {
  record: DailyRecord;
  purchase: Purchase;
  editing: boolean;
  onChanged: () => void;
}) {
  const [viewing, setViewing] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const failed = await attachReceipt(record, purchase.id, file);
    setUploading(false);
    if (failed) return void toast.error(failed);
    toast.success("Receipt added.");
    onChanged();
  }

  if (purchase.receiptPath) {
    return (
      <>
        <button
          type="button"
          className="inline-flex min-h-8 items-center gap-1 text-sm font-medium text-primary underline"
          onClick={() => setViewing(true)}
        >
          <Paperclip className="size-4" /> View receipt
        </button>
        {viewing ? <ReceiptDialog purchase={purchase} onClose={() => setViewing(false)} /> : null}
      </>
    );
  }
  if (!editing) return <span className="text-sm text-muted-foreground">No receipt</span>;
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 text-sm font-medium text-primary underline">
      <Paperclip className="size-4" /> {uploading ? "Uploading…" : "Add receipt"}
      <input
        type="file"
        accept={RECEIPT_ACCEPT}
        className="sr-only"
        disabled={uploading}
        onChange={(e) => {
          void onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}

function Figure({ label, value, hint }: { label: string; value: number | null; hint?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={`text-lg font-semibold tabular-nums ${value !== null && value < 0 ? "text-destructive" : ""}`}
      >
        {value === null ? "—" : formatKsh(value)}
      </dd>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/**
 * One shop's day. People who may edit see the forms while the day is open;
 * everyone else (and every submitted day) sees it read only.
 */
export function RecordView({
  record,
  shopName,
  canEdit,
  isAdmin,
  usualTakings = null,
  focus,
}: {
  record: DailyRecord;
  shopName: string;
  canEdit: boolean;
  isAdmin: boolean;
  usualTakings?: number | null;
  /** Show only the stock or funds part of the day (the worker tabs). */
  focus?: "stock" | "funds" | undefined;
}) {
  const full = !focus;
  const me = useMe();
  const accounts: readonly Account[] = isAdmin ? ACCOUNTS : me.tracks;
  const queryClient = useQueryClient();
  const editing = canEdit && record.status === "open";
  const [dialog, setDialog] = useState<"purchase" | "transfer" | "send" | null>(null);
  const [typed, setTyped] = useState<Record<Account, string>>({
    cash: record.closing ? String(record.closing.cash) : "",
    float: record.closing ? String(record.closing.float) : "",
    till: record.closing ? String(record.closing.till) : "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["records"] });

  // A balance this worker does not record simply carries forward as it should be.
  const carried = expectedBalances(
    record.opening,
    record.purchases,
    record.transfers,
    record.ownerSends
      .filter((s) => s.status !== "rejected")
      .map((s) => ({ amount: s.amount, paidFrom: s.source })),
  );
  const value = (a: Account) => (accounts.includes(a) ? parseMoney(typed[a]) : carried[a]);
  const parsed = { cash: value("cash"), float: value("float"), till: value("till") };
  const typedClosing: Balances | null =
    parsed.cash !== null && parsed.float !== null && parsed.till !== null
      ? { cash: parsed.cash, float: parsed.float, till: parsed.till }
      : null;
  const closing = editing ? typedClosing : record.closing;
  const summary = summariseDay({
    opening: record.opening,
    closing,
    purchases: record.purchases,
    transfers: record.transfers,
    ownerSends: record.ownerSends
      .filter((s) => s.status !== "rejected")
      .map((s) => ({ amount: s.amount, paidFrom: s.source })),
  });
  const flags = dayFlags(summary, isAdmin ? usualTakings : null);

  async function run(action: () => Promise<string | null>, done: string) {
    setBusy(true);
    const failed = await action();
    setBusy(false);
    if (failed) {
      toast.error(failed);
      return false;
    }
    toast.success(done);
    await refresh();
    return true;
  }

  async function saveForLater() {
    if (!typedClosing) {
      return setError("Enter each closing balance as a number, 0 or more.");
    }
    setError(null);
    await run(() => saveClosing(record.id, typedClosing), "Closing balances saved.");
  }

  async function submitDay() {
    if (!typedClosing) {
      return setError("Enter each closing balance as a number, 0 or more.");
    }
    setError(null);
    await run(async () => {
      const failed = await saveClosing(record.id, typedClosing);
      return failed ?? (await submitRecord(record.id));
    }, "Day submitted. Thank you.");
  }

  return (
    <AccountsContext.Provider value={accounts}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{shopName}</p>
            <p className="font-display text-xl font-semibold">{formatDay(record.date)}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              record.status === "submitted"
                ? "bg-primary/10 text-primary"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            {record.status === "submitted" ? "Submitted" : "Not submitted yet"}
          </span>
        </div>

        {record.status === "submitted" && record.submittedAt ? (
          <p className="text-sm text-muted-foreground">
            Submitted {formatDateTime(record.submittedAt)}. It can no longer be changed
            {isAdmin ? " unless you unlock it." : ". Ask the owner if something is wrong."}
          </p>
        ) : null}
        {record.status === "open" && record.unlockedAt ? (
          <p className="text-sm text-muted-foreground">
            The owner unlocked this day on {formatDateTime(record.unlockedAt)} so it can be
            corrected. Changes are logged.
          </p>
        ) : null}

        {full && flags.length > 0 ? (
          <div className="rounded-xl border border-accent bg-accent/30 p-4" role="status">
            <p className="font-medium">Worth a second look</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {flags.map((flag) => (
                <li key={flag}>{flag}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {full ? (
          <Card title="Opening balances" hint="Carried over from the last submitted day.">
            <BalanceRow balances={record.opening} />
          </Card>
        ) : null}

        {full || focus === "stock" ? (
          <Card title="Stock purchases" hint="Everything bought for the shop today.">
            {record.purchases.length === 0 ? (
              <p className="text-muted-foreground">No purchases recorded.</p>
            ) : (
              <ul className="divide-y">
                {record.purchases.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.supplier}</p>
                      <p className="text-sm text-muted-foreground">
                        {p.description} · paid from {ACCOUNT_LABEL[p.paidFrom]}
                      </p>
                      <ReceiptControl
                        record={record}
                        purchase={p}
                        editing={editing}
                        onChanged={() => void refresh()}
                      />
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-medium tabular-nums">{formatKsh(p.amount)}</span>
                      {editing ? (
                        <Confirm
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-11"
                              aria-label={`Remove purchase from ${p.supplier}`}
                            >
                              <Trash2 className="size-5" />
                            </Button>
                          }
                          title="Remove this purchase?"
                          description={`${p.supplier}, ${formatKsh(p.amount)} will be taken off the record.`}
                          confirmLabel="Remove"
                          onConfirm={() =>
                            void run(() => deletePurchase(p.id), "Purchase removed.")
                          }
                        />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <p className="font-medium">
                Total bought:{" "}
                <span className="tabular-nums">{formatKsh(summary.purchasesTotal)}</span>
              </p>
              {editing ? (
                <Button variant="outline" className="h-11" onClick={() => setDialog("purchase")}>
                  Add stock
                </Button>
              ) : null}
            </div>
          </Card>
        ) : null}

        {full ? (
          <Card title="Money moved" hint="Only when money moved between Cash, Float and Till.">
            {record.transfers.length === 0 ? (
              <p className="text-muted-foreground">No money moved.</p>
            ) : (
              <ul className="divide-y">
                {record.transfers.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <p>
                      {ACCOUNT_LABEL[t.from]} to {ACCOUNT_LABEL[t.to]}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-medium tabular-nums">{formatKsh(t.amount)}</span>
                      {editing ? (
                        <Confirm
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-11"
                              aria-label="Remove this transfer"
                            >
                              <Trash2 className="size-5" />
                            </Button>
                          }
                          title="Remove this transfer?"
                          description={`${ACCOUNT_LABEL[t.from]} to ${ACCOUNT_LABEL[t.to]}, ${formatKsh(t.amount)} will be taken off the record.`}
                          confirmLabel="Remove"
                          onConfirm={() =>
                            void run(() => deleteTransfer(t.id), "Transfer removed.")
                          }
                        />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {editing && accounts.length > 1 ? (
              <div className="mt-3 border-t pt-3">
                <Button variant="outline" className="h-11" onClick={() => setDialog("transfer")}>
                  Move money
                </Button>
              </div>
            ) : null}
          </Card>
        ) : null}

        {full || focus === "funds" ? (
          <Card
            title="Sent to the owner"
            hint="Money you handed or sent to the owner. The owner confirms it arrived."
          >
            {record.ownerSends.length === 0 ? (
              <p className="text-muted-foreground">Nothing sent yet.</p>
            ) : (
              <ul className="divide-y">
                {record.ownerSends.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        From {ACCOUNT_LABEL[s.source]}
                        {s.method ? ` · ${s.method}` : ""}
                      </p>
                      <p
                        className={`text-sm ${s.status === "rejected" ? "text-destructive" : "text-muted-foreground"}`}
                      >
                        {SEND_STATUS[s.status]}
                        {s.adminNote ? `: ${s.adminNote}` : ""}
                      </p>
                      {s.note ? <p className="text-sm text-muted-foreground">{s.note}</p> : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-medium tabular-nums">{formatKsh(s.amount)}</span>
                      {editing && s.status === "pending" ? (
                        <Confirm
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-11"
                              aria-label="Remove this transfer to the owner"
                            >
                              <Trash2 className="size-5" />
                            </Button>
                          }
                          title="Remove this?"
                          description={`${formatKsh(s.amount)} will be taken off the list.`}
                          confirmLabel="Remove"
                          onConfirm={() => void run(() => deleteOwnerSend(s.id), "Removed.")}
                        />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <p className="font-medium">
                Sent in total: <span className="tabular-nums">{formatKsh(summary.sentTotal)}</span>
              </p>
              {editing ? (
                <Button variant="outline" className="h-11" onClick={() => setDialog("send")}>
                  Send money to the owner
                </Button>
              ) : null}
            </div>
          </Card>
        ) : null}

        {full ? (
          <Card
            title="Expected before sales"
            hint="Opening, less purchases, plus or minus money moved."
          >
            <BalanceRow balances={summary.expected} />
          </Card>
        ) : null}

        {full ? (
          <Card title="Closing balances" hint="What is actually there at the end of the day.">
            {editing ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  {accounts.map((account) => (
                    <div key={account} className="space-y-1.5">
                      <Label htmlFor={`closing-${account}`}>
                        Closing {ACCOUNT_LABEL[account]} (KSh)
                      </Label>
                      <Input
                        id={`closing-${account}`}
                        inputMode="decimal"
                        className="h-12"
                        value={typed[account]}
                        onChange={(e) => setTyped((t) => ({ ...t, [account]: e.target.value }))}
                      />
                    </div>
                  ))}
                </div>
                <ErrorText>{error}</ErrorText>
              </div>
            ) : record.closing ? (
              <BalanceRow balances={record.closing} />
            ) : (
              <p className="text-muted-foreground">Not entered yet.</p>
            )}
          </Card>
        ) : null}

        {full ? (
          <>
            <Card title="The day in short">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Figure
                  label="Takings for the day"
                  value={summary.impliedTakings}
                  hint="Closing total, less opening total, plus stock bought."
                />
                <Figure label="Stock bought" value={summary.purchasesTotal} />
                <Figure
                  label="Till payments received"
                  value={summary.tillPayments}
                  hint="Paid by customers to the Till."
                />
                <Figure
                  label="Taken in Cash and Float"
                  value={summary.cashFloatTakings}
                  hint="Counted together, so deposits and withdrawals do not change it."
                />
              </dl>
            </Card>

            {editing ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <Confirm
                  trigger={
                    <Button className="h-12 flex-1 text-base" disabled={busy}>
                      Submit day
                    </Button>
                  }
                  title="Submit this day?"
                  description="After you submit, the record can no longer be changed. Only the owner can unlock it."
                  confirmLabel="Submit day"
                  onConfirm={() => void submitDay()}
                />
                <Button
                  variant="outline"
                  className="h-12 flex-1 text-base"
                  disabled={busy}
                  onClick={() => void saveForLater()}
                >
                  Save and finish later
                </Button>
              </div>
            ) : null}

            {isAdmin && record.status === "submitted" ? (
              <Confirm
                trigger={
                  <Button variant="outline" className="h-12" disabled={busy}>
                    Unlock this day to correct it
                  </Button>
                }
                title="Unlock this day?"
                description="The day will be open for changes again until it is submitted. The unlock and every change are logged."
                confirmLabel="Unlock"
                onConfirm={() => void run(() => unlockRecord(record.id), "Day unlocked.")}
              />
            ) : null}
          </>
        ) : null}

        {dialog === "purchase" ? (
          <PurchaseDialog
            record={record}
            camera={!isAdmin}
            onDone={(saved, warning) => {
              setDialog(null);
              if (saved) {
                if (warning) toast.warning(warning);
                else toast.success("Purchase added.");
                void refresh();
              }
            }}
          />
        ) : null}
        {dialog === "send" ? (
          <SendDialog
            record={record}
            onDone={(saved) => {
              setDialog(null);
              if (saved) {
                toast.success("Saved. The owner will confirm it.");
                void refresh();
              }
            }}
          />
        ) : null}

        {dialog === "transfer" ? (
          <TransferDialog
            recordId={record.id}
            onDone={(saved) => {
              setDialog(null);
              if (saved) {
                toast.success("Money moved.");
                void refresh();
              }
            }}
          />
        ) : null}
      </div>
    </AccountsContext.Provider>
  );
}
