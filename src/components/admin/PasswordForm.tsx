import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeOwnPassword, meQueryOptions } from "@/data/session";

export const MIN_PASSWORD_LENGTH = 8;

/** Used for the forced first change and for the normal "Change password" screen. */
export function PasswordForm({ currentLabel }: { currentLabel: string }) {
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!current) return setError(`Enter your ${currentLabel.toLowerCase()}.`);
    if (next.length < MIN_PASSWORD_LENGTH) {
      return setError(`The new password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (next !== confirm) return setError("The two new passwords do not match.");
    if (next === current) return setError("The new password must be different from the old one.");

    setError(null);
    setSaving(true);
    const problem = await changeOwnPassword(current, next);
    setSaving(false);
    if (problem) return setError(problem);

    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success("Your password has been changed.");
    await queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="pw-current">{currentLabel}</Label>
        <Input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          className="h-12"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pw-new">New password</Label>
        <Input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          className="h-12"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <p className="text-sm text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pw-confirm">Type the new password again</Label>
        <Input
          id="pw-confirm"
          type="password"
          autoComplete="new-password"
          className="h-12"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="h-12 w-full sm:w-auto sm:px-8" disabled={saving}>
        {saving ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
