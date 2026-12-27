/** Small display normaliser for stored Arabic strings that were typed without hamza. */
export function arabicText(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(/الاول\b/g, "الأول")
    .replace(/الاولى\b/g, "الأولى")
    .replace(/الثانى\b/g, "الثاني")
    .replace(/الاخير\b/g, "الأخير")
    .replace(/اعدادى\b/g, "إعدادي");
}
