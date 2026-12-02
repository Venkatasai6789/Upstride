const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * Parses an ISO date ("YYYY-MM-DD") or ISO datetime safely into a local Date
 * without UTC-midnight off-by-one-day drift.
 */
export function parseSafeDate(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [year, month, day] = iso.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(iso);
}

/**
 * Formats an ISO date/datetime in the portal's single consistent date format:
 * e.g., "01 Dec 2026".
 */
export function formatDate(iso: string): string {
  const date = parseSafeDate(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/** Short date for compact chart ticks and badges: e.g., "01 Dec". */
export function formatShortDate(iso: string): string {
  const date = parseSafeDate(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTHS_SHORT[date.getMonth()];
  return `${day} ${month}`;
}

/** Weekday + short date: e.g., "Tue, 01 Dec". */
export function formatDayDate(iso: string): string {
  const date = parseSafeDate(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const weekday = DAYS_SHORT[date.getDay()];
  return `${weekday}, ${formatShortDate(iso)}`;
}

/** Converts 24h "HH:mm" string to consistent 12-hour format: e.g., "6:30 PM". */
export function formatTime12h(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const rawHours = Number(match[1]);
  const minutes = match[2];
  const meridiem = rawHours >= 12 ? "PM" : "AM";
  const hours12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
  return `${hours12}:${minutes} ${meridiem}`;
}

/** Formats an ISO datetime into "01 Dec 2026, 6:30 PM". */
export function formatDateTime(iso: string): string {
  const date = parseSafeDate(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const meridiem = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${formatDate(iso)}, ${hours12}:${minutes} ${meridiem}`;
}

/** Formats session time window: e.g., "6:30 PM – 8:00 PM". */
export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}

/** Formats duration in minutes: e.g., 90 -> "1h 30m", 60 -> "1h", 120 -> "2h". */
export function formatDuration(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return "Duration TBD";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/** Formats a percentage safely — returns fallback when null (never fabricates 0%). */
export function formatPercent(
  value: number | null,
  decimals = 0,
  fallback = "—"
): string {
  if (value === null || Number.isNaN(value)) return fallback;
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  return `${decimals > 0 ? rounded.toFixed(decimals) : Math.round(rounded)}%`;
}

/**
 * Formats Performance Growth strictly in percentage points ("+6 pp", "-2.5 pp"),
 * never disguised as a 0–100 score.
 */
export function formatPercentagePoints(
  value: number | null,
  decimals = 0,
  fallback = "—"
): string {
  if (value === null || Number.isNaN(value)) return fallback;
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const prefix = rounded > 0 ? "+" : "";
  const formatted =
    decimals > 0 ? rounded.toFixed(decimals) : String(Math.round(rounded));
  return `${prefix}${formatted} pp`;
}

/** Deterministic relative label compared against dataset.asOfDate. */
export function formatRelativeTimestamp(
  iso: string,
  referenceIso: string
): string {
  const target = parseSafeDate(iso).getTime();
  const ref = parseSafeDate(referenceIso).getTime();
  if (Number.isNaN(target) || Number.isNaN(ref)) return formatDate(iso);

  const diffMinutes = Math.round((ref - target) / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(iso);
}

/** Masks a student's private registered mobile number until explicitly revealed. */
export function maskMobileNumber(mobile: string): string {
  const trimmed = mobile.trim();
  if (trimmed.length <= 4) return "••••";
  const visibleTail = trimmed.slice(-4);
  const countryMatch = /^(\+\d{1,3})\s*/.exec(trimmed);
  if (countryMatch) {
    return `${countryMatch[1]} ••••• •${visibleTail}`;
  }
  return `•••••• ${visibleTail}`;
}

/** Formats an ordinal rank label: 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 4 -> "4th", 11 -> "11th". */
export function formatOrdinal(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (abs % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Extracts day-of-month ("01") and uppercase 3-letter month ("DEC") for timeline date tiles. */
export function formatDateTileParts(iso: string): { day: string; month: string } {
  const date = parseSafeDate(iso);
  if (Number.isNaN(date.getTime())) return { day: "—", month: "—" };
  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: MONTHS_SHORT[date.getMonth()].toUpperCase(),
  };
}

/** Deterministic greeting based on dataset.asOfDate local hour. */
export function formatGreeting(asOfIso: string, fullName: string): string {
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;
  const date = parseSafeDate(asOfIso);
  const hour = Number.isNaN(date.getTime()) ? 12 : date.getHours();
  if (hour < 12) return `Good morning, ${firstName}`;
  if (hour < 17) return `Good afternoon, ${firstName}`;
  return `Good evening, ${firstName}`;
}
