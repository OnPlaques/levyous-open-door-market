import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { LoadError, OwnerOnly, PageHeader } from "@/components/admin/Page";
import { MIN_PASSWORD_LENGTH } from "@/components/admin/PasswordForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ACCOUNTS, ACCOUNT_LABEL, type Account } from "@/lib/daily-record";
import { shopsQueryOptions, type Shop } from "@/data/shops";
import {
  pendingStaffQueryOptions,
  workersQueryOptions,
  type PendingStaff,
  type Worker,
} from "@/data/workers";
import {
  createWorker,
  resetWorkerPassword,
  approveStaff,
  rejectStaff,
  setWorkerActive,
  updateWorker,
  type ActionResult,
} from "@/data/workers.functions";

export const Route = createFileRoute("/_authenticated/app/workers")({
  component: () => (
    <OwnerOnly>
      <WorkersPage />
    </OwnerOnly>
  ),
});

type Open =
  | { kind: "add" }
  | { kind: "edit"; worker: Worker }
  | { kind: "reset"; worker: Worker }
  | { kind: "disable"; worker: Worker }
  | null;

function makeTempPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => letters[b % letters.length]).join("");
}

function WorkersPage() {
  const queryClient = useQueryClient();
  const shops = useQuery(shopsQueryOptions);
  const workers = useQuery(workersQueryOptions);
  const waiting = useQuery(pendingStaffQueryOptions);
  const setActive = useServerFn(setWorkerActive);
  const [open, setOpen] = useState<Open>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const branches = (shops.data ?? []).filter((s) => s.kind === "branch");
  const shopName = (id: string | null) =>
    (shops.data ?? []).find((s) => s.id === id)?.name ?? "No shop";
  const refresh = () => queryClient.invalidateQueries({ queryKey: workersQueryOptions.queryKey });
  const refreshWaiting = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: pendingStaffQueryOptions.queryKey }),
      queryClient.invalidateQueries({ queryKey: workersQueryOptions.queryKey }),
    ]);

  async function changeActive(worker: Worker, active: boolean) {
    setBusyId(worker.id);
    const result = await run(() => setActive({ data: { workerId: worker.id, active } }));
    setBusyId(null);
    if (!result.ok) return void toast.error(result.error);
    toast.success(
      active ? `${worker.fullName} can sign in again.` : `${worker.fullName} is turned off.`,
    );
    await refresh();
  }

  return (
    <>
      <PageHeader
        title="Workers"
        description="People who record the daily entries for a branch shop."
        action={
          <Button className="h-12 px-6" onClick={() => setOpen({ kind: "add" })}>
            Add worker
          </Button>
        }
      />

      {waiting.data && waiting.data.length > 0 ? (
        <section aria-labelledby="waiting-heading" className="mb-8">
          <h2 id="waiting-heading" className="mb-3 font-display text-lg font-semibold">
            Waiting for your approval ({waiting.data.length})
          </h2>
          <ul className="space-y-4">
            {waiting.data.map((person) => (
              <PendingCard
                key={person.id}
                person={person}
                branches={branches}
                onDone={refreshWaiting}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {workers.isError ? (
        <LoadError onRetry={() => void workers.refetch()} />
      ) : workers.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : workers.data.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">
          No workers yet. Tap “Add worker” to create the first one.
        </p>
      ) : (
        <ul className="space-y-4">
          {workers.data.map((worker) => (
            <li key={worker.id} className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-semibold">{worker.fullName}</h2>
                {worker.active ? null : <Badge variant="secondary">Turned off</Badge>}
                {worker.active && worker.mustChangePassword ? (
                  <Badge variant="outline">Has a temporary password</Badge>
                ) : null}
              </div>
              <p className="break-all text-sm text-muted-foreground">{worker.email}</p>
              <p className="text-sm text-muted-foreground">{shopName(worker.shopId)}</p>
              <p className="text-sm text-muted-foreground">
                Records: {worker.tracks.map((a) => ACCOUNT_LABEL[a]).join(", ")}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => setOpen({ kind: "edit", worker })}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => setOpen({ kind: "reset", worker })}
                >
                  Reset password
                </Button>
                {worker.active ? (
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={busyId === worker.id}
                    onClick={() => setOpen({ kind: "disable", worker })}
                  >
                    Turn off
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={busyId === worker.id}
                    onClick={() => void changeActive(worker, true)}
                  >
                    Turn on again
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {open?.kind === "add" ? (
        <AddWorkerDialog branches={branches} onClose={() => setOpen(null)} onSaved={refresh} />
      ) : null}
      {open?.kind === "edit" ? (
        <EditWorkerDialog
          worker={open.worker}
          branches={branches}
          onClose={() => setOpen(null)}
          onSaved={refresh}
        />
      ) : null}
      {open?.kind === "reset" ? (
        <ResetPasswordDialog worker={open.worker} onClose={() => setOpen(null)} onSaved={refresh} />
      ) : null}

      <AlertDialog
        open={open?.kind === "disable"}
        onOpenChange={(isOpen) => (isOpen ? null : setOpen(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Turn off {open?.kind === "disable" ? open.worker.fullName : "this worker"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              They will not be able to sign in. Their past records stay, and you can turn them on
              again at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11"
              onClick={() => {
                if (open?.kind === "disable") void changeActive(open.worker, false);
              }}
            >
              Turn off
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Runs a server action and turns a dropped connection into a plain message. */
async function run(action: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await action();
  } catch {
    return { ok: false, error: "Something went wrong. Check your connection and try again." };
  }
}

function FormError({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-sm font-medium text-destructive">
      {error}
    </p>
  ) : null;
}

function PendingCard({
  person,
  branches,
  onDone,
}: {
  person: PendingStaff;
  branches: Shop[];
  onDone: () => Promise<unknown>;
}) {
  const approve = useServerFn(approveStaff);
  const reject = useServerFn(rejectStaff);
  const [shopId, setShopId] = useState("");
  const [tracks, setTracks] = useState<Account[]>([...ACCOUNTS]);
  const [busy, setBusy] = useState(false);
  const [askReject, setAskReject] = useState(false);

  async function decide(kind: "approve" | "reject") {
    if (kind === "approve" && !shopId) return void toast.error("Choose a shop first.");
    setBusy(true);
    const result = await run(() =>
      kind === "approve"
        ? approve({ data: { userId: person.id, shopId, tracks } })
        : reject({ data: { userId: person.id } }),
    );
    setBusy(false);
    if (!result.ok) return void toast.error(result.error);
    toast.success(kind === "approve" ? `${person.fullName} approved.` : "Sign-up removed.");
    await onDone();
  }

  return (
    <li className="rounded-xl border border-secondary/60 bg-card p-5">
      <h3 className="font-display text-lg font-semibold">{person.fullName}</h3>
      <p className="break-all text-sm text-muted-foreground">{person.email}</p>
      <div className="mt-4 space-y-1.5">
        <Label htmlFor={`shop-${person.id}`}>Put in shop</Label>
        <Select value={shopId} onValueChange={setShopId}>
          <SelectTrigger id={`shop-${person.id}`} className="h-12 w-full">
            <SelectValue placeholder="Choose a branch shop" />
          </SelectTrigger>
          <SelectContent>
            {branches.map((shop) => (
              <SelectItem key={shop.id} value={shop.id} className="h-11">
                {shop.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="mt-4">
        <TracksField value={tracks} onChange={setTracks} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button className="h-11" disabled={busy} onClick={() => void decide("approve")}>
          Approve
        </Button>
        <Button
          variant="outline"
          className="h-11"
          disabled={busy}
          onClick={() => setAskReject(true)}
        >
          Reject
        </Button>
      </div>
      <AlertDialog open={askReject} onOpenChange={setAskReject}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject {person.fullName}?</AlertDialogTitle>
            <AlertDialogDescription>
              The account is deleted. They can sign up again if it was a mistake.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="h-11" onClick={() => void decide("reject")}>
              Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

function ShopSelect({
  branches,
  value,
  onChange,
}: {
  branches: Shop[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="worker-shop">Shop</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="worker-shop" className="h-12 w-full">
          <SelectValue placeholder="Choose a branch shop" />
        </SelectTrigger>
        <SelectContent>
          {branches.map((shop) => (
            <SelectItem key={shop.id} value={shop.id} className="h-11">
              {shop.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Which balances the worker records every day. */
function TracksField({
  value,
  onChange,
}: {
  value: Account[];
  onChange: (next: Account[]) => void;
}) {
  function toggle(account: Account) {
    const has = value.includes(account);
    if (has && value.length === 1) return; // at least one
    onChange(ACCOUNTS.filter((a) => (a === account ? !has : value.includes(a))));
  }
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Worker records every day</legend>
      <div className="flex flex-wrap gap-2">
        {ACCOUNTS.map((account) => (
          <label
            key={account}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-full border bg-card px-4 text-base has-[:checked]:border-primary has-[:checked]:bg-primary/10"
          >
            <input
              type="checkbox"
              className="size-4 accent-[#42166d]"
              checked={value.includes(account)}
              onChange={() => toggle(account)}
            />
            {ACCOUNT_LABEL[account]}
          </label>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Untick what this worker does not have, for example Float if there is no M-Pesa agent
        account.
      </p>
    </fieldset>
  );
}

function TempPasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="worker-temp">Temporary password</Label>
      <div className="flex gap-2">
        <Input
          id="worker-temp"
          className="h-12 font-mono"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          className="h-12 shrink-0"
          onClick={() => onChange(makeTempPassword())}
        >
          Make one
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        At least {MIN_PASSWORD_LENGTH} characters. Write it down and give it to the worker. They can
        use it to sign in. Only you can change it later.
      </p>
    </div>
  );
}

function AddWorkerDialog({
  branches,
  onClose,
  onSaved,
}: {
  branches: Shop[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const create = useServerFn(createWorker);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [tempPassword, setTempPassword] = useState("");
  const [shopId, setShopId] = useState("");
  const [tracks, setTracks] = useState<Account[]>([...ACCOUNTS]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!fullName.trim()) return setError("Enter the worker's full name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a correct email address.");
    if (tempPassword.length < MIN_PASSWORD_LENGTH) {
      return setError(`The temporary password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (!shopId) return setError("Choose the worker's shop.");
    setError(null);
    setSaving(true);
    const result = await run(() =>
      create({
        data: { fullName: fullName.trim(), email: email.trim(), tempPassword, shopId, tracks },
      }),
    );
    setSaving(false);
    if (!result.ok) return setError(result.error);
    toast.success(`${fullName.trim()} has been added.`);
    await onSaved();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add worker</DialogTitle>
          <DialogDescription>The worker signs in with this email and password.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="worker-name">Full name</Label>
            <Input
              id="worker-name"
              className="h-12"
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="worker-email">Email</Label>
            <Input
              id="worker-email"
              type="email"
              inputMode="email"
              autoComplete="off"
              className="h-12"
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <TempPasswordField value={tempPassword} onChange={setTempPassword} />
          <ShopSelect branches={branches} value={shopId} onChange={setShopId} />
          <TracksField value={tracks} onChange={setTracks} />
          <FormError error={error} />
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Adding…" : "Add worker"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditWorkerDialog({
  worker,
  branches,
  onClose,
  onSaved,
}: {
  worker: Worker;
  branches: Shop[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const update = useServerFn(updateWorker);
  const [fullName, setFullName] = useState(worker.fullName);
  const [shopId, setShopId] = useState(worker.shopId ?? "");
  const [tracks, setTracks] = useState<Account[]>(worker.tracks);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!fullName.trim()) return setError("Enter the worker's full name.");
    if (!shopId) return setError("Choose the worker's shop.");
    setError(null);
    setSaving(true);
    const result = await run(() =>
      update({ data: { workerId: worker.id, fullName: fullName.trim(), shopId, tracks } }),
    );
    setSaving(false);
    if (!result.ok) return setError(result.error);
    toast.success("Worker saved.");
    await onSaved();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit worker</DialogTitle>
          <DialogDescription className="break-all">{worker.email}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="worker-name">Full name</Label>
            <Input
              id="worker-name"
              className="h-12"
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <ShopSelect branches={branches} value={shopId} onChange={setShopId} />
          <TracksField value={tracks} onChange={setTracks} />
          <FormError error={error} />
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : "Save worker"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({
  worker,
  onClose,
  onSaved,
}: {
  worker: Worker;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const reset = useServerFn(resetWorkerPassword);
  const [tempPassword, setTempPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (tempPassword.length < MIN_PASSWORD_LENGTH) {
      return setError(`The temporary password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    setError(null);
    setSaving(true);
    const result = await run(() => reset({ data: { workerId: worker.id, tempPassword } }));
    setSaving(false);
    if (!result.ok) return setError(result.error);
    toast.success(`New temporary password set for ${worker.fullName}.`);
    await onSaved();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset password for {worker.fullName}</DialogTitle>
          <DialogDescription>Their old password stops working straight away.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <TempPasswordField value={tempPassword} onChange={setTempPassword} />
          <FormError error={error} />
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : "Reset password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
