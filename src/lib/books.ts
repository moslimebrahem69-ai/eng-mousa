import { supabase } from "@/integrations/supabase/client";

/**
 * مصدر الملف الوحيد للكتاب هو عمود `file_url`: رابط عام في bucket الـ`pdfs`.
 * كل الصفوف القديمة والجديدة بتتقرا من هنا، ومفيش عمود `file_path` في الجدول أصلاً.
 */
export type BookFileRow = { file_url?: string | null };

const MISSING = "الملف مش مرفوع صح. كلّم المدرس يرفعه تاني.";

/** يفكّ رابط التخزين العام لاسم الـbucket ومسار الملف جواه. */
export function bookStorageRef(url: string): { bucket: string; path: string } | null {
  const match = url.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  if (!match || !match[1] || !match[2]) return null;
  return { bucket: match[1], path: decodeURIComponent(match[2]) };
}

export function bookUrl(book: BookFileRow): string | null {
  const url = (book.file_url ?? "").trim();
  return url || null;
}

/** رابط المعاينة: رابط موقّع لو التخزين رجّعه، وإلا الرابط العام نفسه. */
export async function bookSignedUrl(book: BookFileRow, seconds = 600): Promise<string> {
  const url = bookUrl(book);
  if (!url) throw new Error(MISSING);
  const ref = bookStorageRef(url);
  if (ref) {
    const { data } = await supabase.storage.from(ref.bucket).createSignedUrl(ref.path, seconds);
    if (data?.signedUrl) return data.signedUrl;
  }
  return url;
}

/** يفتح الكتاب في تاب جديدة، معاينة أو تحميل. */
export async function openBook(book: BookFileRow, opts?: { download?: boolean }): Promise<void> {
  const url = bookUrl(book);
  if (!url) throw new Error(MISSING);
  const target = opts?.download ? `${url}${url.includes("?") ? "&" : "?"}download=` : url;
  window.open(target, "_blank", "noopener");
}
