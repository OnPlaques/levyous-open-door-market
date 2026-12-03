import { firstNameOf, greetingForHour, WELCOME_QUOTE } from "@/lib/greeting";

export function Welcome({ fullName }: { fullName: string }) {
  const greeting = greetingForHour(new Date().getHours());

  return (
    <section aria-label="Welcome">
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        {greeting}, {firstNameOf(fullName)}
      </h1>
      <figure className="mt-4 max-w-xl border-l-2 border-primary/40 pl-4">
        <blockquote className="text-base text-foreground/90 sm:text-lg">
          “{WELCOME_QUOTE.text}”
        </blockquote>
        <figcaption className="mt-2 text-sm text-muted-foreground">
          — {WELCOME_QUOTE.author}
        </figcaption>
      </figure>
    </section>
  );
}
