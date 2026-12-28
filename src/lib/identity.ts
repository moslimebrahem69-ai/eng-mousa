// Students sign in with a username, never an email. Auth needs an email, so each
// username maps deterministically to an internal address that is never shown.
export const INTERNAL_EMAIL_DOMAIN = "students.engmousa.app";

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "");
}

export function isValidUsername(u: string): boolean {
  return /^[a-z0-9._-]{3,32}$/.test(u);
}

export function usernameToEmail(raw: string): string {
  return `${normalizeUsername(raw)}@${INTERNAL_EMAIL_DOMAIN}`;
}

/**
 * Egyptian mobile numbers reach us in several shapes: local «01500000016»,
 * international «+201500000016», or with spaces and dashes from WhatsApp.
 * Returns the local 11-digit form, or the trimmed input when it is not one.
 */
export function normalizeEgyptPhone(raw: string | null | undefined): string {
  const s = (raw ?? "").replace(/[\s\-()]/g, "").replace(/^00/, "+");
  if (!s) return "";
  if (s.startsWith("+20")) return "0" + s.slice(3);
  if (/^20[0-9]{10}$/.test(s)) return "0" + s.slice(2);
  return s;
}

export function isValidEgyptPhone(v: string): boolean {
  return /^01[0125][0-9]{8}$/.test(v);
}

export function normalizeAccessCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Display name: the student's own name plus the father's name, i.e. the first two
 * parts of the stored full name. "محمد أحمد إبراهيم علي" -> "محمد أحمد".
 * One-part names come back unchanged.
 */
export function shortName(full: string | null | undefined): string {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  return parts.slice(0, 2).join(" ");
}

export function percent(score: number | null | undefined, max: number | null | undefined): number {
  if (!max || score == null) return 0;
  return Math.round((Number(score) / Number(max)) * 100);
}

export const CONTACT = {
  phoneDisplay: "+20 10 67712867",
  tel: "tel:+201067712867",
  whatsapp:
    "https://wa.me/201067712867?text=" +
    encodeURIComponent("السلام عليكم يا بشمهندس موسى، محتاج أستفسر عن منصة Eng Mousa."),
};

