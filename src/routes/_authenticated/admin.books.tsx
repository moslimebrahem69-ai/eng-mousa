/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, type CSSProperties } from "react";
import { toast } from "sonner";
import { FormError, SubmitButton } from "@/components/form-state";
import {
  Book as BookIcon,
  FileText,
  Trash2,
  UploadCloud,
  ExternalLink,
  Eye,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminHeader, EmptyRow, IconAction, Panel } from "@/components/admin/kit";
import { counted } from "@/components/data-viz";
import { Input } from "@/components/ui/input";
import { ErrorState, Loading } from "@/components/brand";
import { Field, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { bookSignedUrl, bookStorageRef, openBook } from "@/lib/books";
import { copyBookForm, errorDetail, errorMessage } from "@/lib/errors";
import { arabicText } from "@/lib/text";
import { confirmAction } from "@/components/confirm";

export const Route = createFileRoute("/_authenticated/admin/books")({
  head: () => ({
    meta: pageMetadata(
      "إدارة الكتب والملفات | Eng Mousa",
      "ارفع ملفات PDF الخاصة بالصفوف والترمين واعرضها بأمان من مساحة المدرس.",
      true,
    ),
  }),
  component: AdminBooks,
});

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const GRADES = [
  "الصف الرابع الابتدائي",
  "الصف الخامس الابتدائي",
  "الصف السادس الابتدائي",
  "الصف الأول الإعدادي",
  "الصف الثاني الإعدادي",
  "الصف الثالث الإعدادي",
];

const TERMS = ["الترم الأول", "الترم الثاني"];

type BookRecord = {
  id: string;
  title: string;
  subtitle: string | null;
  grade: string;
  term: string;
  file_url: string;
  created_at: string;
};

function AdminBooks() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [grade, setGrade] = useState(GRADES[0]);
  const [term, setTerm] = useState(TERMS[0]);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [failure, setFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);
  const [composing, setComposing] = useState(false);
  const [search, setSearch] = useState("");
  const [termFilter, setTermFilter] = useState("");

  // حالة نافذة المعاينة الداخلية (Modal)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>("");

  const { data: books, isLoading, isError, refetch } = useQuery({
    queryKey: ["books"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("books")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as BookRecord[];
    },
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !file || !grade || !term) {
      toast.error("يرجى إكمال جميع الحقول وإرفاق ملف PDF");
      return;
    }

    if (file.type !== "application/pdf") {
      toast.error("يرجى رفع ملف بصيغة PDF فقط");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("حجم الملف أكبر من 25 ميجابايت");
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `books/${fileName}`;

      // bucket الـpdfs هو اللي فيه كتب المنصة فعلاً وهو عام، فبنرفع عليه وبنخزّن رابطه.
      const { error: uploadError } = await supabase.storage
        .from("pdfs")
        .upload(filePath, file, { contentType: "application/pdf", upsert: false });

      if (uploadError) throw uploadError;

      const { data: pub } = supabase.storage.from("pdfs").getPublicUrl(filePath);
      const { error: dbError } = await supabase.from("books").insert({
        title,
        subtitle,
        grade,
        term,
        file_url: pub.publicUrl,
      });

      if (dbError) {
        await supabase.storage.from("pdfs").remove([filePath]);
        throw dbError;
      }

      toast.success("تم رفع الملف بنجاح!");
      setComposing(false);

      setTitle("");
      setSubtitle("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      queryClient.invalidateQueries({ queryKey: ["books"] });
    } catch (error) {
      setFailure(errorDetail(error, copyBookForm));
    } finally {
      setIsUploading(false);
    }
  };

  const visible = (books ?? []).filter((b) => {
    const needle = search.trim();
    const matchText =
      !needle ||
      b.title.includes(needle) ||
      (b.subtitle ?? "").includes(needle) ||
      b.grade.includes(needle);
    const matchTerm = !termFilter || b.term === termFilter;
    return matchText && matchTerm;
  });

  const deleteMutation = useMutation({
    mutationFn: async (book: BookRecord) => {
      const ref = bookStorageRef(book.file_url);
      if (ref) {
        const { error: fileError } = await supabase.storage.from(ref.bucket).remove([ref.path]);
        if (fileError) throw fileError;
      }
      const { error } = await supabase.from("books").delete().eq("id", book.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حذف الملف بنجاح");
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
    onError: (err) => toast.error(errMsg(err)),
  });

  return (
    <div className="space-y-2.5">
      <AdminHeader
        title="الكتب والمذكرات"
        sub={counted(books?.length ?? 0, { one: "ملف واحد", two: "ملفان", few: "ملفات", many: "ملف" })}
        actions={
          <Button size="sm" className="h-9 rounded-lg text-[12px] font-bold" onClick={() => setComposing(true)}>
            <UploadCloud className="size-4" /> إضافة ملف
          </Button>
        }
      />

        {isError ? (
          <Panel>
            <ErrorState
              title="الملفات ما اتحملتش"
              hint="اتأكد من الاتصال وجرّب تاني. مفيش حاجة اتغيرت في ملفاتك."
              onRetry={() => void refetch()}
            />
          </Panel>
        ) : isLoading ? (
          <Loading />
        ) : books?.length === 0 ? (
          <Panel>
            <EmptyRow
              title="مفيش ملفات لسه"
              hint="ارفع أول مذكرة أو كتاب من زر «إضافة ملف»."
              icon={<BookIcon className="size-4" />}
            />
          </Panel>
        ) : (
          <Panel
            title="الملفات"
            action={
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute right-2.5 top-2 size-3.5 text-muted-foreground" />
                  <Input
                    className="h-8 w-[46vw] max-w-52 rounded-lg bg-background pr-8 text-[12px]"
                    placeholder="ابحث باسم الملف"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <NativeSelect
                  className="h-8 w-auto rounded-lg bg-background text-[12px] font-semibold"
                  value={termFilter}
                  onChange={(e) => setTermFilter(e.target.value)}
                >
                  <option value="">كل الترمات</option>
                  {TERMS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </NativeSelect>
              </div>
            }
          >
            {visible.length === 0 ? (
              <EmptyRow
                title="مفيش ملفات بالفلتر ده"
                hint="جرّب اسم تاني أو اختار «كل الترمات»."
                icon={<BookIcon className="size-4" />}
              />
            ) : (
            <ul>
              {visible.map((book, i: number) => (
                <li
                  key={book.id}
                  className="row-enter border-b border-border/60 last:border-0"
                  style={{ "--i": Math.min(i, 13) } as CSSProperties}
                >
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-ink">{arabicText(book.title)}</p>
                      {book.subtitle && arabicText(book.subtitle).trim() !== arabicText(book.term).trim() && (
                        <p className="truncate text-[11px] text-muted-foreground">{arabicText(book.subtitle)}</p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-bold text-ink">{book.grade}</span>
                        <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-bold text-ink">{arabicText(book.term)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <IconAction
                        label={`معاينة ${arabicText(book.title)}`}
                        onClick={async () => {
                          try {
                            setPreviewUrl(await bookSignedUrl(book));
                            setPreviewTitle(book.title);
                          } catch (err) {
                            toast.error(errorMessage(err, "الملف غير موجود في التخزين"));
                          }
                        }}
                      >
                        <Eye className="size-4" />
                      </IconAction>
                      <IconAction
                        label={`فتح ${arabicText(book.title)} في تاب جديدة`}
                        onClick={async () => {
                          try {
                            await openBook(book);
                          } catch (err) {
                            toast.error(errorMessage(err, "تعذر فتح الملف. جرّب تاني."));
                          }
                        }}
                      >
                        <ExternalLink className="size-4" />
                      </IconAction>
                      <IconAction
                        label={`حذف ${arabicText(book.title)}`}
                        tone="danger"
                        disabled={deleteMutation.isPending}
                        onClick={async () => {
                          if (await confirmAction("هيتحذف الملف نهائياً.", { confirmLabel: "احذف" }))
                            deleteMutation.mutate(book);
                        }}
                      >
                        <Trash2 className="size-4" />
                      </IconAction>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            )}
          </Panel>
        )}

      {/* نافذة رفع ملف جديد */}
      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent dir="rtl" className="rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-bold text-ink">إضافة ملف جديد</DialogTitle>
          </DialogHeader>
          <form className="mt-2 space-y-3" onSubmit={handleUpload}>
          <Field label="عنوان الملف">
            <Input
              required
              placeholder="مثال: مذكرة الشرح (الجزء الأول)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>

          <Field label="عنوان فرعي (اختياري)">
            <Input
              placeholder="مثال: الباب الأول - الذكاء الاصطناعي"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="الصف الدراسي">
              <NativeSelect value={grade} onChange={(e) => setGrade(e.target.value)}>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            <Field label="الترم">
              <NativeSelect value={term} onChange={(e) => setTerm(e.target.value)}>
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <Field label="ملف الـ PDF">
            <Input
              type="file"
              accept=".pdf"
              required
              ref={fileInputRef}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="cursor-pointer file:cursor-pointer file:bg-primary file:text-primary-foreground file:border-0 file:px-4 file:py-1.5 file:rounded-md file:mr-4 file:font-bold hover:file:bg-primary/90"
            />
          </Field>

          {failure && (
            <FormError title={failure.title} hint={failure.hint} code={failure.code} onRetry={() => setFailure(null)} />
          )}
          <SubmitButton
            pending={isUploading}
            pendingLabel="بنرفع الملف… استنى شوية"
            className="mt-1 h-11 rounded-lg"
          >
            <UploadCloud className="size-5" /> رفع وحفظ الملف
          </SubmitButton>
          </form>
        </DialogContent>
      </Dialog>

      {/* نافذة معاينة الـ PDF المنبثقة داخل المنصة (Modal) */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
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
                  className="rounded-xl hover:bg-destructive/10 hover:text-danger-ink"
                  onClick={() => setPreviewUrl(null)}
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

