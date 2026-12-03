import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasSession, signIn } from "@/data/session";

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
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="font-display text-xl font-semibold">Levyous Food Store</p>
        <h1 className="mt-6 font-display text-2xl font-semibold tracking-tight">Staff sign in</h1>
        <p className="mt-1 text-muted-foreground">For the owner and shop workers.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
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
              autoComplete="current-password"
              className="h-12"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          Forgot your password? Ask the owner to reset it.
        </p>
        <Link to="/" className="mt-2 inline-block text-sm font-medium text-primary underline">
          Back to the shop website
        </Link>
      </div>
    </main>
  );
}
