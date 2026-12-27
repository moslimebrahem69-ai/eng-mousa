import { supabase } from "@/integrations/supabase/client";
import { openStoredFile } from "@/lib/open-file";

/**
 * A book row can carry its file two ways:
 *  - `file_url`: a full public link (the legacy books live in the public `pdfs`
 *    bucket), or an object path for books uploaded from the app.
 *  - `file_path`: an object path in the private `resources` bucket, which the app
 *    signs on demand.
 * Both are read here so an old row never breaks and a new one never needs a re-upload.
 */
export type BookFileRow = { file_url?: string | null; file_path?: string | null };

const MISSING = "الملف مش مرفوع صح. كلّم المدرس يرفعه تاني.";

export function bookLink(book: BookFileRow): string | null {
  const raw = (book.file_url ?? "").trim();
  return /^https?:\/\//i.test(raw) ? raw : null;
}

export function bookObjectPath(book: BookFileRow): string | null {
  const path = (book.file_path ?? "").trim();
  if (path) return path;
  const raw = (book.file_url ?? "").trim();
  return raw && !/^https?:\/\//i.test(raw) ? raw : null;
}

/** URL the in-app preview can show: the stored public link, or a fresh signed one. */
export async function bookSignedUrl(book: BookFileRow, seconds = 600): Promise<string> {
  const link = bookLink(book);
  if (link) return link;
  const path = bookObjectPath(book);
  if (!path) throw new Error(MISSING);
  const { data, error } = await supabase.storage.from("resources").createSignedUrl(path, seconds);
  if (error || !data?.signedUrl) throw new Error("الملف مش متاح دلوقتي. كلّم المدرس.");
  return data.signedUrl;
}

/** Opens a book in a new tab, inline or as a download. */
export async function openBook(book: BookFileRow, opts?: { download?: boolean }): Promise<void> {
  const link = bookLink(book);
  const path = bookObjectPath(book);
  if (!link && !path) throw new Error(MISSING);
  if (link) {
    const target = opts?.download ? `${link}${link.includes("?") ? "&" : "?"}download=` : link;
    window.open(target, "_blank", "noopener");
    return;
  }
  await openStoredFile(path as string, {
    ...(opts?.download === undefined ? {} : { download: opts.download }),
    seconds: 600,
  });
}
