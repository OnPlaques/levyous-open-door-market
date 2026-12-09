import { firstNameOf, greetingForHour, WELCOME_QUOTE } from "@/lib/greeting";

export function Welcome({ fullName }: { fullName: string }) {
  const greeting = greetingForHour(new Date().getHours());

  return (
    <section aria-label="Welcome">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
        {greeting}, {firstNameOf(fullName)}
      </h1>
      <figure className="mt-5 max-w-xl rounded-2xl border-l-4 border-accent bg-secondary/60 px-5 py-4">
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
