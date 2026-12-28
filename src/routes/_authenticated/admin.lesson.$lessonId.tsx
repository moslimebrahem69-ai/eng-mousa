import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Eye, FileText, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { ErrorState, Loading } from "@/components/brand";
import { AdminHeader } from "@/components/admin/kit";
import { arabicText } from "@/lib/text";
import { Card, Field, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { openStoredFile } from "@/lib/open-file";
import { errorMessage } from "@/lib/errors";
import { confirmAction } from "@/components/confirm";

export const Route = createFileRoute("/_authenticated/admin/lesson/$lessonId")({
  head: () => ({ meta: pageMetadata("إدارة الدرس وملفاته | Eng Mousa", "تحرير تفاصيل الدرس وإدارة ملفات PDF الخاصة به.", true) }),
  component: LessonEditor,
});

const MAX = 25 * 1024 * 1024;

interface LearningResource {
  id: string;
  title: string;
  file_path: string;
  file_size: number;
  is_published: boolean;
  allow_download: boolean;
}

function LessonEditor() {
  const { lessonId } = Route.useParams();
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ["admin-lesson", lessonId],
    queryFn: async () => {
      const [{ data: l }, { data: r }] = await Promise.all([
        supabase
          .from("lessons")
          .select("*, units(title, academic_terms(name, grades(name)))")
          .eq("id", lessonId)
          .single(),
        supabase
          .from("learning_resources")
          .select("*")
          .eq("lesson_id", lessonId)
          .order("created_at"),
      ]);
      return { l: l!, r: (r ?? []) as LearningResource[] };
    },
  });
  const [f, setF] = useState({ title: "", description: "", objectives: "", is_published: false });
  useEffect(() => {
    if (q.data)
      setF({
        title: q.data.l.title,
        description: q.data.l.description ?? "",
        objectives: q.data.l.objectives ?? "",
        is_published: q.data.l.is_published,
      });
  }, [q.data]);

  const [upTitle, setUpTitle] = useState("");
  const [resourceType, setResourceType] = useState("مذكرة الشرح");
  const [progress, setProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replacing, setReplacing] = useState<LearningResource | null>(null);

  if (q.isError) return (
    <ErrorState
      title="الدرس مش موجود"
      hint="ممكن يكون اتحذف أو اللينك قديم. ارجع للمحتوى والدروس."
      onRetry={() => q.refetch()}
    />
  );
  if (q.isLoading || !q.data) return <Loading />;

  const unit = q.data.l.units as Record<string, unknown> | null;
  const academicTerms = unit?.["academic_terms"] as Record<string, unknown> | null;
  const grades = academicTerms?.["grades"] as Record<string, unknown> | null;

  const save = async () => {
    const { error } = await supabase.from("lessons").update(f).eq("id", lessonId);
    if (error) toast.error(error.message);
    else {
      toast.success("تم الحفظ بنجاح");
      q.refetch();
    }
  };

  const validate = (file: File) => {
    if (file.type !== "application/pdf") {
      toast.error("الملف يجب أن يكون بصيغة PDF فقط");
      return false;
    }
    if (file.size > MAX) {
      toast.error("حجم الملف أكبر من 25 ميجابايت");
      return false;
    }
    return true;
  };

  const upload = async (file: File, path: string, upsert = false) => {
    setProgress(10);
    const t = setInterval(() => setProgress((p) => (p && p < 90 ? p + 8 : p)), 300);
    const { error } = await supabase.storage
      .from("resources")
      .upload(path, file, { contentType: "application/pdf", upsert });
    clearInterval(t);
    setProgress(null);
    if (error) throw error;
  };

  const onUpload = async (file: File) => {
    if (!validate(file)) return;
    const path = `${lessonId}/${crypto.randomUUID()}.pdf`;
    try {
      await upload(file, path);
      const finalTitle = upTitle.trim()
        ? `${resourceType}: ${upTitle.trim()}`
        : `${resourceType} - ${file.name.replace(/\.pdf$/i, "")}`;

      const { error } = await supabase.from("learning_resources").insert({
        lesson_id: lessonId,
        title: finalTitle,
        file_path: path,
        mime_type: file.type,
        file_size: file.size,
        is_published: true,
        allow_download: true,
      });
      if (error) {
        await supabase.storage.from("resources").remove([path]);
        throw error;
      }
      toast.success("تم رفع ملف الـ PDF بنجاح 🚀");
      setUpTitle("");
      setResourceType("مذكرة الشرح");
      q.refetch();
    } catch (e: unknown) {
      const err = e as Error;
      toast.error(errorMessage(err, "فشل رفع الملف. جرّب تاني."));
    }
  };

  const onReplace = async (file: File) => {
    if (!replacing || !validate(file)) return;
    try {
      await upload(file, replacing.file_path, true);
      await supabase
        .from("learning_resources")
        .update({ file_size: file.size })
        .eq("id", replacing.id);
      toast.success("تم استبدال الملف بنجاح");
      q.refetch();
    } catch (e: unknown) {
      const err = e as Error;
      toast.error(errorMessage(err, "فشل استبدال الملف. جرّب تاني."));
    }
    setReplacing(null);
  };

  const preview = async (path: string) => {
    try {
      await openStoredFile(path, { seconds: 300 });
    } catch {
      toast.error("الملف غير موجود في التخزين");
    }
  };

  return (
    <div className="min-w-0 max-w-3xl space-y-2.5">
      <Link
        to="/admin/curriculum"
        className="inline-flex min-h-10 items-center gap-1 py-2 text-[12.5px] font-bold text-primary"
      >
        <ArrowRight className="size-4" /> المحتوى والدروس
      </Link>
      <AdminHeader
        title="تعديل الدرس"
        sub={[grades?.["name"], academicTerms?.["name"], arabicText(String(unit?.["title"] ?? ""))].filter(Boolean).join(" · ")}
        actions={
          <Button asChild size="sm" variant="outline" className="h-9 rounded-lg text-[12px] font-bold">
            <Link to="/app/lesson/$lessonId" params={{ lessonId }}>
              <Eye className="size-4" /> معاينة كطالب
            </Link>
          </Button>
        }
      />
      <Card className="min-w-0 space-y-4 rounded-xl p-4">
        <Field label="عنوان الدرس">
          <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </Field>
        <Field label="الوصف المختصر">
          <Textarea
            rows={4}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
        </Field>
        <Field label="أهداف الدرس">
          <Textarea
            rows={3}
            value={f.objectives}
            onChange={(e) => setF({ ...f, objectives: e.target.value })}
          />
        </Field>
        <label className="flex items-center gap-3 font-bold">
          نشر الدرس للطلاب{" "}
          <Switch
            checked={f.is_published}
            onCheckedChange={(v) => setF({ ...f, is_published: v })}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button onClick={save}>حفظ التعديلات</Button>
          <Button
            variant="ghost"
            className="text-danger-ink"
            onClick={async () => {
              if (!(await confirmAction("هيتحذف الدرس وكل ملفاته نهائياً.", { confirmLabel: "احذف" }))) return;
              if (q.data.r.length)
                await supabase.storage.from("resources").remove(q.data.r.map((r) => r.file_path));
              await supabase.from("lessons").delete().eq("id", lessonId);
              navigate({ to: "/admin/curriculum" });
            }}
          >
            <Trash2 /> حذف الدرس
          </Button>
        </div>
      </Card>

      <h2 className="mb-3 mt-8 text-xl font-black text-ink">إدارة ملفات الكتب ومذكرات الـ PDF</h2>
      <Card className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="نوع الملف التعليمي">
            <NativeSelect value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
              <option value="كتاب الوزارة">كتاب الوزارة</option>
              <option value="مذكرة الشرح">مذكرة الشرح</option>
              <option value="ملخص الدرس">ملخص الدرس</option>
              <option value="بنك الاسئله والتدريبات">❓ بنك الأسئلة والتدريبات</option>
              <option value="امتحانات واختبارات سابقة">امتحانات واختبارات سابقة</option>
              <option value="مراجعة نهائية">مراجعة نهائية</option>
            </NativeSelect>
          </Field>
          <Field label="عنوان فرعي للملف (اختياري)">
            <Input
              value={upTitle}
              onChange={(e) => setUpTitle(e.target.value)}
              placeholder="مثال: الجزء الأول / الفصل الثاني"
            />
          </Field>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onUpload(file);
          }}
        />
        <input
          ref={replaceRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onReplace(file);
          }}
        />
        <Button
          className="w-full sm:w-auto mt-2"
          onClick={() => fileRef.current?.click()}
          disabled={progress !== null}
        >
          {progress !== null ? <Loader2 className="animate-spin" /> : <Upload />} رفع ملف PDF (من
          اللاب أو الموبايل)
        </Button>
        <p className="text-xs text-muted-foreground">
          صيغة PDF فقط، وبحد أقصى 25 ميجابايت للملف الواحد.
        </p>
        {progress !== null && <Progress value={progress} />}
      </Card>

      <ul className="mt-4 space-y-2">
        {q.data.r.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft"
          >
            <FileText className="text-danger-ink size-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink">{r.title}</p>
              <p className="text-xs text-muted-foreground">
                {(r.file_size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-xs font-bold">
              منشور{" "}
              <Switch
                checked={r.is_published}
                onCheckedChange={async (v) => {
                  await supabase
                    .from("learning_resources")
                    .update({ is_published: v })
                    .eq("id", r.id);
                  q.refetch();
                }}
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs font-bold">
              تحميل{" "}
              <Switch
                checked={r.allow_download}
                onCheckedChange={async (v) => {
                  await supabase
                    .from("learning_resources")
                    .update({ allow_download: v })
                    .eq("id", r.id);
                  q.refetch();
                }}
              />
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => preview(r.file_path)}
              title="معاينة PDF مباشرة"
            >
              <Eye className="size-4" /> معاينة
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReplacing(r);
                replaceRef.current?.click();
              }}
            >
              <RefreshCw className="size-4" /> استبدال
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                if (!(await confirmAction("هيتحذف الملف نهائياً.", { confirmLabel: "احذف" }))) return;
                await supabase.storage.from("resources").remove([r.file_path]);
                await supabase.from("learning_resources").delete().eq("id", r.id);
                q.refetch();
              }}
            >
              <Trash2 className="text-danger-ink size-4" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

