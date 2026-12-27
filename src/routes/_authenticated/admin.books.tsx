/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { PageTitle, Loading, Empty } from "@/components/brand";
import { Card, Field, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { bookSignedUrl, bookStorageRef, openBook } from "@/lib/books";
import { errorMessage } from "@/lib/errors";
import { arabicText } from "@/lib/text";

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

  // حالة نافذة المعاينة الداخلية (Modal)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>("");

  const { data: books, isLoading } = useQuery({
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

      setTitle("");
      setSubtitle("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      queryClient.invalidateQueries({ queryKey: ["books"] });
    } catch (error) {
      console.error(error);
      toast.error(errMsg(error) || "حدث خطأ أثناء الرفع");
    } finally {
      setIsUploading(false);
    }
  };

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
    <div className="grid gap-6 lg:grid-cols-[1fr_400px] relative">
      {/* القسم الأول: عرض الكتب والمذكرات */}
      <div>
        <PageTitle
          title="الكتب والمذكرات"
          sub="إدارة جميع ملفات الـ PDF ومذكرات الشرح لجميع الصفوف."
        />

        {isLoading ? (
          <Loading />
        ) : books?.length === 0 ? (
          <Empty
            title="مفيش ملفات لسه"
            hint="استخدم الفورمة لرفع أول مذكرة أو كتاب."
            icon={<BookIcon className="size-8" />}
          />
        ) : (
          <div className="space-y-4">
            {books?.map((book) => (
              <Card
                key={book.id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 gap-4 hover:shadow-lift transition-all"
              >
                <div className="flex items-start gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <FileText className="size-6" />
                  </span>
                  <div>
                    <h3 className="font-bold text-lg text-foreground">{arabicText(book.title)}</h3>
                    {book.subtitle && (
                      <p className="text-sm text-muted-foreground">{arabicText(book.subtitle)}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-foreground">
                        {book.grade}
                      </span>
                      <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-foreground">
                        {book.term}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex w-full sm:w-auto items-center gap-2">
                  {/* زر معاينة داخل المنصة */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 sm:flex-none"
                    onClick={async () => {
                      try {
                        setPreviewUrl(await bookSignedUrl(book));
                        setPreviewTitle(book.title);
                      } catch (err) {
                        toast.error(errorMessage(err, "الملف غير موجود في التخزين"));
                      }
                    }}
                  >
                    <Eye className="mr-1.5 size-4" /> معاينة
                  </Button>

                  {/* زر الفتح في تاب جديدة */}
                  <Button
                    variant="ghost"
                    size="icon"
                    title="فتح في تاب جديدة"
                    onClick={async () => {
                      try {
                        await openBook(book);
                      } catch (err) {
                        toast.error(errorMessage(err, "تعذر فتح الملف. جرّب تاني."));
                      }
                    }}
                  >
                    <ExternalLink className="size-4" />
                  </Button>

                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => {
                      if (window.confirm("هل أنت متأكد من حذف هذا الملف؟")) {
                        deleteMutation.mutate(book);
                      }
                    }}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* القسم الثاني: فورمة رفع الكتب */}
      <Card className="h-fit p-6 sticky top-24 border-border shadow-soft">
        <div className="mb-6">
          <h2 className="text-xl font-black text-foreground">إضافة ملف جديد</h2>
          <p className="text-sm text-muted-foreground mt-1">ارفع مذكرة، كتاب، أو ملخص بصيغة PDF</p>
        </div>

        <form className="space-y-4" onSubmit={handleUpload}>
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

          <Button type="submit" className="w-full mt-4 font-bold" disabled={isUploading}>
            {isUploading ? (
              <>جاري الرفع... الرجاء الانتظار</>
            ) : (
              <>
                <UploadCloud className="mr-2 size-5" /> رفع وحفظ الملف
              </>
            )}
          </Button>
        </form>
      </Card>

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
                  className="rounded-xl hover:bg-destructive/10 hover:text-destructive"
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

