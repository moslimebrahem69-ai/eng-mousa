/**
 * Turns anything thrown by a form or a server function into one plain Arabic line.
 * Server validators throw a serialized zod issue array, so a raw `err.message`
 * would print a JSON blob at the user.
 */
export function errorMessage(err: unknown, fallback = "حصلت مشكلة، جرّب تاني بعد شوية."): string {
  const pick = (v: any): string | null => {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (Array.isArray(v)) {
      const messages = v.map((x) => (typeof x === "string" ? x : x?.message)).filter(Boolean);
      return messages.length ? messages.join(" · ") : null;
    }
    if (v && typeof v === "object" && typeof (v as any).message === "string") {
      return (v as any).message.trim() || null;
    }
    return null;
  };

  if (err == null) return fallback;
  if (typeof err === "string") return pick(err) ?? fallback;
  const direct = pick(err);
  if (direct) return direct;
  const nested = pick((err as any)?.message) ?? pick((err as any)?.issues) ?? pick((err as any)?.error);
  if (nested) return nested;
  return fallback;
}
