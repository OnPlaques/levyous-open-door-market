// The welcome message is fixed in the app on purpose: there is no setting,
// form or database table that can change it.
export const WELCOME_QUOTE = {
  text: "Quality means doing it right when no one is looking.",
  author: "Henry Ford, Founder of Ford Motor Company",
} as const;

/** Greeting for the hour on the person's own clock (0–23). */
export function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}
