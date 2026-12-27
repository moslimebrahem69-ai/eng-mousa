/** Small display normaliser for stored Arabic strings that were typed without hamza. */
export function arabicText(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(/الاول(?!\p{L})/gu, "الأول")
    .replace(/الاولى(?!\p{L})/gu, "الأولى")
    .replace(/الثانى(?!\p{L})/gu, "الثاني")
    .replace(/الاخير(?!\p{L})/gu, "الأخير")
    .replace(/اعدادى(?!\p{L})/gu, "إعدادي");
}
