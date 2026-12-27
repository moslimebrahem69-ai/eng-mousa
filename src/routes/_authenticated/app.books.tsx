/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { BookOpen, FileText, Download, Eye, ExternalLink, X } from "lucide-react";
import { toArabicDigits } from "@/components/data-viz";
import { ErrorState, Loading, Empty } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { toast } from "sonner";
import { openStoredFile } from "@/lib/open-file";
import { errorMessage } from "@/lib/errors";
import { arabicText } from "@/lib/text";

export const Route = createFileRoute("/_authenticated/app/books")({
  head: () => ({ meta: pageMetadata("الكتب والمذكرات | Eng Mousa", "ملفات PDF المخصصة لصفك الدراسي مع معاينة آمنة.", true) }),
  component: StudentBooksPage,
});

function StudentBooksPage() {
  const { data: me } = useMe();

  // حالات نافذة المعاينة الداخلية (Modal)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>("");

  // اقفل المعاينة بزر Esc، واقفل تمرير الخلفية وهي مفتوحة
  useEffect(() => {
    if (!previewUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewUrl(null);
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [previewUrl]);

  const q = useQuery({
    queryKey: ["student-books-page", me?.gradeName],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("books")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  if (!me) return <Loading />;
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading) return <Loading />;

  const books = q.data || [];
  const studentBooks = books.filter((b: any) => {
    if (!me.gradeName) return false;
    return b.grade?.trim() === me.gradeName.trim();
  });

  return (
    <div className="space-y-6 relative">
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-rise">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative">
          <h1 className="text-[22px] font-bold leading-tight text-navy-foreground">
            مذكرات وكتب الشرح
          </h1>
          <p className="mt-1 text-[12.5px] font-semibold text-navy-foreground/70">
            {me.gradeName ? `كتب وملفات PDF ل${me.gradeName.replace(/^ال/, "ل")}` : "كتب وملفات PDF لصفك"}
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11.5px] font-bold text-navy-foreground/80">
            <BookOpen className="size-3.5" /> {toArabicDigits(studentBooks.length)} ملف
          </span>
        </div>
      </section>

      {studentBooks.length === 0 ? (
        <Empty
          title="مفيش كتب متاحة لصفك لسه"
          hint="أول ما يتم نشر الكتب الخاصة بصفك ستظهر هنا فوراً."
          icon={<BookOpen className="size-8" />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {studentBooks.map((b: any) => (
            <div
              key={b.id}
              className="group flex flex-col justify-between rounded-[22px] border border-border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <FileText className="size-7" />
                  </div>
                  <div>
                    <span className="inline-block rounded-md bg-accent px-2 py-0.5 text-[10px] font-semibold text-foreground mb-1">
                      {arabicText(b.term)}
                    </span>
                    <h3 className="font-black text-foreground line-clamp-2 leading-tight text-base">
                      {b.title}
                    </h3>
                  </div>
                </div>
                {b.subtitle && (
                  <p className="text-xs font-medium text-muted-foreground line-clamp-2 mt-1">
                    {b.subtitle}
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-xl font-bold"
                  onClick={async () => {
                    if (!b.file_path) {
                      toast.error("الملف مش مرفوع صح. كلّم المدرس يرفعه تاني.");
                      return;
                    }
                    try {
                      const { data, error } = await supabase.storage
                        .from("resources")
                        .createSignedUrl(b.file_path, 600);
                      if (error || !data?.signedUrl) {
                        toast.error("الملف مش متاح دلوقتي. كلّم المدرس.");
                        return;
                      }
                      setPreviewUrl(data.signedUrl);
                      setPreviewTitle(b.title);
                    } catch {
                      toast.error("الملف مش متاح دلوقتي. كلّم المدرس.");
                    }
                  }}
                >
                  <Eye className="mr-1.5 size-4 text-primary" /> معاينة
                </Button>
                <Button
                  size="sm"
                  className="flex-1 rounded-xl font-bold"
                  onClick={async () => {
                    if (!b.file_path) {
                      toast.error("الملف مش مرفوع صح. كلّم المدرس يرفعه تاني.");
                      return;
                    }
                    try {
                      await openStoredFile(b.file_path, { download: true, seconds: 600 });
                    } catch (err) {
                      toast.error(errorMessage(err, "تعذر تحميل الملف. جرّب تاني."));
                    }
                  }}
                >
                  <Download className="mr-1.5 size-4" /> تحميل
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* نافذة معاينة الـ PDF المنبثقة داخل المنصة (Modal) بدون الخروج لتاب جديدة */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={previewTitle}
        >
          <div className="bg-card w-full max-w-5xl h-[85vh] rounded-3xl flex flex-col shadow-2xl border border-border overflow-hidden animate-rise">
            <div className="flex items-center justify-between px-6 py-4 bg-muted/40 border-b border-border">
              <div className="flex items-center gap-3">
                <span className="p-2 bg-primary/10 text-primary rounded-xl">
                  <FileText className="size-5" />
                </span>
                <h3 className="font-bold text-lg text-foreground">{previewTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm" className="rounded-xl font-bold">
                  <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1.5 size-4" /> فتح في نافذة خارجية
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-xl hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setPreviewUrl(null)}
                  aria-label="إغلاق المعاينة"
                >
                  <X className="size-5" />
                </Button>
              </div>
            </div>

            <div className="flex-1 w-full bg-muted/20 relative">
              <iframe
                src={`${previewUrl}#toolbar=0`}
                title={previewTitle}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

