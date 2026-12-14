import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasSession, signIn } from "@/data/session";
import { signUpStaff } from "@/data/staff-signup.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Staff sign in | Levyous Food Store" },
      { name: "description", content: "Sign in for the owner and workers of Levyous Food Store." },
      { property: "og:title", content: "Staff sign in | Levyous Food Store" },
      {
        property: "og:description",
        content: "Sign in for the owner and workers of Levyous Food Store.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [fullName, setFullName] = useState("");
  const [confirm, setConfirm] = useState("");
  const [website, setWebsite] = useState("");
  const signUp = useServerFn(signUpStaff);

  // Someone already signed in goes straight to the app.
  useEffect(() => {
    let cancelled = false;
    void hasSession().then((signedIn) => {
      if (signedIn && !cancelled) navigate({ to: "/app", replace: true });
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (fullName.trim().length < 2) return setError("Enter your full names.");
    if (!email.trim()) return setError("Enter your email.");
    if (password.length < 8) return setError("The password must have at least 8 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    setError(null);
    setBusy(true);
    try {
      const result = await signUp({ data: { fullName, email, password, confirm, website } });
      if (!result.ok) {
        setBusy(false);
        return setError(result.error);
      }
    } catch {
      setBusy(false);
      return setError("Could not reach the server. Check your connection and try again.");
    }
    const problem = await signIn(email, password);
    setBusy(false);
    if (problem) return setError(problem);
    navigate({ to: "/app", replace: true });
  }

  function switchMode(next: boolean) {
    setCreating(next);
    setError(null);
    setPassword("");
    setConfirm("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setError(null);
    setBusy(true);
    const problem = await signIn(email, password);
    setBusy(false);
    if (problem) return setError(problem);
    navigate({ to: "/app", replace: true });
  }

  return (
    <main className="grid min-h-svh bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_26rem_at_90%_0%,rgba(74,169,223,.22),transparent_60%),radial-gradient(34rem_24rem_at_0%_100%,rgba(201,107,53,.3),transparent_60%)]"
        />
        <Link to="/" className="relative flex items-center gap-3">
          <img src="/levyous-mark.png" alt="" className="size-12 rounded-xl bg-white/95 p-1" />
          <span className="font-display text-xl font-semibold">Levyous Food Store</span>
        </Link>
        <div className="relative max-w-md">
          <h2 className="font-display text-5xl font-extrabold leading-[1.02] tracking-tight">
            Run the shop, <span className="italic text-secondary">simply.</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-primary-foreground/80">
            Daily records, workers and the catalogue, all in one small app for the owner and the
            team.
          </p>
        </div>
        <p className="relative text-sm text-primary-foreground/60">Murram, Solai</p>
      </aside>

      <div className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 flex items-center gap-3 lg:hidden">
            <img src="/levyous-mark.png" alt="" className="size-11" />
            <span className="font-display text-lg font-semibold text-primary">
              Levyous Food Store
            </span>
          </Link>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-primary">
            {creating ? "Create staff account" : "Staff sign in"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {creating
              ? "The owner approves your account before you can use it."
              : "For the owner and shop workers."}
          </p>

          <form onSubmit={creating ? onCreate : onSubmit} className="mt-8 space-y-5" noValidate>
            {creating ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="full-name">Full names</Label>
                  <Input
                    id="full-name"
                    autoComplete="name"
                    className="h-12"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
              </>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                className="h-12"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={creating ? "new-password" : "current-password"}
                className="h-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {creating ? (
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Repeat password</Label>
                <Input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  className="h-12"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            ) : null}
            {error ? (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
              >
                {error}
              </p>
            ) : null}
            <Button type="submit" className="h-12 w-full rounded-full text-base" disabled={busy}>
              {creating
                ? busy
                  ? "Creating…"
                  : "Create account"
                : busy
                  ? "Signing in…"
                  : "Sign in"}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => switchMode(!creating)}
            className="mt-6 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {creating ? "I already have an account" : "New worker? Create a staff account"}
          </button>
          <p className="mt-4 text-sm text-muted-foreground">
            Forgot your password? Ask the owner to reset it.
          </p>
          <Link
            to="/"
            className="mt-2 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Back to the shop website
          </Link>
        </div>
      </div>
    </main>
  );
}
