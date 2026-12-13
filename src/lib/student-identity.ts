/** The signed-in student's own identity, from their Google account (via the server session). */
export interface StudentIdentity {
  reg: string;
  name: string | null;
  email: string | null;
  picture: string | null;
}

/**
 * A readable name from the Google display name: drops the register number some college accounts carry in the
 * name ("9924051005 - RISHITHA T"), and turns an ALL-CAPS name into Title Case. Falls back to the register
 * number when Google gave no name.
 */
export function displayName(name: string | null, reg: string): string {
  const cleaned = (name ?? "")
    .replace(new RegExp(reg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), " ")
    .replace(/\b\d{6,}\b/g, " ")
    .replace(/^[\s\-–—|,.:]+|[\s\-–—|,.:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return reg;
  const shouting = cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned);
  if (!shouting) return cleaned;
  // Title Case each word, but keep codes with digits (batch tags like "2024-CSE") as they are.
  return cleaned
    .split(" ")
    .map((w) => (/\d/.test(w) ? w : w.toLowerCase().replace(/(^|[.'-])(\p{L})/gu, (_, p, c: string) => p + c.toUpperCase())))
    .join(" ");
}

/** "Rishitha Tedlapalli" → "RT"; a single word → its first two letters; a register number → its last two digits. */
export function initialsOf(fullName: string): string {
  // Name words only: skip codes with digits such as "2024-CSE".
  const words = fullName.split(/\s+/).filter((w) => /\p{L}/u.test(w) && !/\d/.test(w));
  if (words.length === 0) return fullName.slice(-2);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** "Rishitha Tedlapalli" → "Rishitha T." */
export function shortNameOf(fullName: string): string {
  const words = fullName.split(/\s+/).filter((w) => /\p{L}/u.test(w) && !/\d/.test(w));
  return words.length > 1 ? `${words[0]} ${words[words.length - 1][0].toUpperCase()}.` : (words[0] ?? fullName);
}
