import { supabase } from "@/integrations/supabase/client";

/**
 * يفتح ملف من الـbucket الخاص "resources" في تاب جديدة.
 * التاب بتتفتح قبل أي await لأن المتصفحات على الموبايل بتمنع window.open
 * لو اتنادى بعد عملية غير متزامنة (زي جلب الـsigned URL).
 */
export async function openStoredFile(
  path: string,
  opts?: { download?: boolean; seconds?: number },
): Promise<void> {
  const tab = typeof window === "undefined" ? null : window.open("about:blank", "_blank");
  if (tab) {
    try {
      tab.opener = null;
    } catch {
      /* بعض المتصفحات بتمنع تغيير opener، مش مشكلة */
    }
  }
  const { data, error } = await supabase.storage
    .from("resources")
    .createSignedUrl(path, opts?.seconds ?? 600, opts?.download ? { download: true } : undefined);
  if (error || !data?.signedUrl) {
    tab?.close();
    throw new Error("الملف مش متاح حالياً. بلّغ المدرس.");
  }
  if (tab) tab.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
}
