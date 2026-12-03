export type DayName =
  "Sunday" | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday";

export type StoreDay = {
  readonly day: DayName;
  readonly short: string;
  readonly open: string;
  readonly close: string;
};

export type StoreStatus = { isOpen: true; label: string } | { isOpen: false; label: string };

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Nairobi",
  weekday: "long",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Nairobi",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

export function formatTime(time: string) {
  const [rawHours, minutes] = time.split(":").map(Number);
  const hours = rawHours ?? 0;
  const suffix = hours >= 12 ? "pm" : "am";
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${String(minutes ?? 0).padStart(2, "0")}${suffix}`;
}

export function getNairobiDayAndMinutes(date: Date) {
  const day = dayFormatter.format(date) as DayName;
  const parts = timeFormatter.formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return { day, minutes: hour * 60 + minute };
}

export function getStoreStatus(date: Date, schedule: readonly StoreDay[]): StoreStatus {
  const { day, minutes } = getNairobiDayAndMinutes(date);
  const todayIndex = schedule.findIndex((entry) => entry.day === day);
  const today = schedule[todayIndex];

  if (today) {
    const opens = toMinutes(today.open);
    const closes = toMinutes(today.close);
    if (minutes >= opens && minutes < closes) {
      return { isOpen: true, label: `Open now · until ${formatTime(today.close)}` };
    }
    if (minutes < opens) {
      return { isOpen: false, label: `Closed · opens today at ${formatTime(today.open)}` };
    }
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const next = schedule[(todayIndex + offset + schedule.length) % schedule.length];
    if (next) {
      const when = offset === 1 ? "tomorrow" : next.day;
      return { isOpen: false, label: `Closed · opens ${when} at ${formatTime(next.open)}` };
    }
  }

  return { isOpen: false, label: "Opening hours unavailable" };
}

/** Groups consecutive days that share the same hours, e.g. "Monday – Sunday". */
export function getHoursSummary(schedule: readonly StoreDay[]) {
  const groups: { first: StoreDay; last: StoreDay }[] = [];
  for (const entry of schedule) {
    const current = groups[groups.length - 1];
    if (current && current.last.open === entry.open && current.last.close === entry.close) {
      current.last = entry;
    } else {
      groups.push({ first: entry, last: entry });
    }
  }
  return groups.map(({ first, last }) => ({
    days: first.day === last.day ? first.day : `${first.day} – ${last.day}`,
    time: `${formatTime(first.open)} – ${formatTime(first.close)}`,
  }));
}
