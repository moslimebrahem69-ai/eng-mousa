/**
 * Turns anything thrown by a form or a server function into one plain Arabic line.
 * Server validators throw a serialized zod issue array, so a raw `err.message`
 * would print a JSON blob at the user.
 */
export function errorMessage(err: unknown, fallback = "حصلت مشكلة، جرّب تاني بعد شوية."): string {
  const pick = (v: any): string | null => {
    if (typeof v === "string" && v.trim()) {
      const raw = v.trim();
      // Server functions serialise zod issues into the message string.
      if (raw.startsWith("[") || raw.startsWith("{")) {
        try {
          const parsed = JSON.parse(raw);
          const fromJson = pick(parsed);
          if (fromJson) return fromJson;
        } catch {
          /* not JSON, fall through */
        }
      }
      return raw;
    }
    if (Array.isArray(v)) {
      const messages = v.map((x) => (typeof x === "string" ? x : x?.message)).filter(Boolean);
      return messages.length ? messages.join(" · ") : null;
    }
    if (v && typeof v === "object" && typeof (v as any).message === "string") {
      return (v as any).message.trim() || null;
    }
    return null;
  };

  const arabic = (m: string | null) => (m && /[\u0600-\u06FF]/.test(m) ? m : null);

  if (err == null) return fallback;
  if (typeof err === "string") return arabic(pick(err)) ?? fallback;
  const direct = pick(err);
  if (arabic(direct)) return direct as string;
  const nested = pick((err as any)?.message) ?? pick((err as any)?.issues) ?? pick((err as any)?.error);
  if (arabic(nested)) return nested as string;
  return fallback;
}
