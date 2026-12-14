import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/Page";
import { NotificationsCard } from "@/components/admin/NotificationsCard";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { meQueryOptions, updateOwnName, useMe } from "@/data/session";

export const Route = createFileRoute("/_authenticated/app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const me = useMe();
  const isAdmin = me.role === "admin";

  return (
    <div className="max-w-md">
      <PageHeader title={isAdmin ? "Settings" : "My account"} />

      <section aria-labelledby="account-heading" className="mb-10">
        <h2 id="account-heading" className="mb-3 font-display text-lg font-semibold">
          Account details
        </h2>
        {isAdmin ? <NameForm id={me.id} fullName={me.fullName} /> : null}
        <dl className="mt-4 space-y-3 text-sm">
          {isAdmin ? null : (
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd className="text-base">{me.fullName}</dd>
            </div>
          )}
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="break-all text-base">{me.email}</dd>
          </div>
          {isAdmin ? null : (
            <div>
              <dt className="text-muted-foreground">Shop</dt>
              <dd className="text-base">{me.shopName ?? "Not assigned yet"}</dd>
            </div>
          )}
        </dl>
      </section>

      {isAdmin ? <NotificationsCard /> : null}

      {isAdmin ? (
        <section aria-labelledby="password-heading">
          <h2 id="password-heading" className="mb-3 font-display text-lg font-semibold">
            Change password
          </h2>
          <PasswordForm currentLabel="Current password" />
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          Forgot your password? Ask the owner to reset it.
        </p>
      )}
    </div>
  );
}

function NameForm({ id, fullName }: { id: string; fullName: string }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(fullName);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return void toast.error("Enter your name.");
    setSaving(true);
    const problem = await updateOwnName(id, trimmed);
    setSaving(false);
    if (problem) return void toast.error(problem);
    toast.success("Your name has been saved.");
    await queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="full-name">Full name</Label>
        <Input
          id="full-name"
          className="h-12"
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        className="h-11"
        disabled={saving || name.trim() === fullName}
      >
        {saving ? "Saving…" : "Save name"}
      </Button>
    </form>
  );
}
