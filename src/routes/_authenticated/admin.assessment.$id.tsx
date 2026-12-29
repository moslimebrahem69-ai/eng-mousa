/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-useless-escape */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FormError, SubmitButton } from "@/components/form-state";
import { ArrowRight, Plus, Trash2, Eye, Wand2, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ErrorState, Loading } from "@/components/brand";
import { AdminHeader, Num } from "@/components/admin/kit";
import { counted } from "@/components/data-viz";
import { Card, Field, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { num } from "@/components/data-viz";
import { parseQuestionBlocks } from "@/lib/assessment-import";
import { copyAssessmentPage, copyQuestionEditor, errorDetail, errorMessage } from "@/lib/errors";
import { confirmAction } from "@/components/confirm";

export const Route = createFileRoute("/_authenticated/admin/assessment/$id")({
  head: () => ({ meta: pageMetadata("إعداد الاختبار | Eng Mousa", "تحرير أسئلة الاختبار ومفتاح الإجابة وموعد الإتاحة.", true) }),
  component: AssessmentEditor,
});

const QTYPES: Record<string, string> = {
  mcq: "اختيار من متعدد",
  true_false: "صح وغلط",
  short_answer: "إجابة قصيرة",
  essay: "مقالي (تصحيح يدوي)",
};

function AssessmentEditor() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [fastModeText, setFastModeText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const q = useQuery({
    queryKey: ["admin-asm", id],
    queryFn: async () => {
      const [a, qs] = await Promise.all([
        supabase.from("assessments").select("*").eq("id", id).single(),
        supabase.from("questions").select("*").eq("assessment_id", id).order("sort_order"),
      ]);
      // A failed read used to come back as {a: null}, which left the page on the
      // loading line forever instead of the error state.
      if (a.error) throw a.error;
      if (qs.error) throw qs.error;
      return { a: a.data!, qs: qs.data ?? [] };
    },
  });

  const [s, setS] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailure, setSaveFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);

  useEffect(() => {
    if (q.data) setS(q.data.a);
  }, [q.data]);

  if (q.isError) {
    const gone = (q.error as { code?: string } | null)?.code === "PGRST116";
    return (
      <ErrorState
        title={gone ? "الاختبار مش موجود" : "الاختبار ما اتحملش"}
        hint={
          gone
            ? "ممكن يكون اتحذف أو اللينك قديم. ارجع لصفحة الاختبارات."
            : "اتأكد من الاتصال وجرّب تاني. مفيش حاجة اتغيرت في الاختبار."
        }
        onRetry={() => q.refetch()}
      />
    );
  }
  if (q.isLoading || !q.data || !s) return <Loading />;

  const save = async () => {
    if (saving) return;
    setSaveFailure(null);
    setSaving(true);
    try {
      const { error } = await supabase
        .from("assessments")
        .update({
          title: s.title,
          instructions: s.instructions,
          time_limit_minutes: s.time_limit_minutes || null,
          passing_score: Math.max(0, Math.min(100, Math.round(Number(s.passing_score) || 0))),
          max_attempts: Math.max(1, Math.round(Number(s.max_attempts) || 1)),
          show_results: s.show_results,
          show_explanations: s.show_explanations,
          is_published: s.is_published,
          available_from: s.available_from || null,
          available_until: s.available_until || null,
        })
        .eq("id", id);
      if (error) throw error;
      toast.success("تم حفظ الإعدادات");
      q.refetch();
    } catch (err) {
      setSaveFailure(errorDetail(err, copyAssessmentPage));
    } finally {
      setSaving(false);
    }
  };

  const addQ = async (t: string) => {
    const { error } = await supabase.from("questions").insert({
      assessment_id: id,
      question_type: t,
      question_text: "نص السؤال",
      sort_order: q.data.qs.length + 1,
      options: t === "mcq" ? ["اختيار 1", "اختيار 2", "اختيار 3", "اختيار 4"] : [],
      correct_answer: t === "true_false" ? "صح" : t === "mcq" ? "اختيار 1" : null,
    });
    if (error) toast.error(errorMessage(error, "السؤال ما اتضافش، جرّب تاني."));
    else q.refetch();
  };

  // حذف الاختبار كله. المحاولات بتتحذف معاه بالـ cascade، فبنمنعه لو فيه محاولات طلاب.
  const removeAssessment = async () => {
    const { count, error } = await supabase
      .from("assessment_attempts")
      .select("id", { count: "exact", head: true })
      .eq("assessment_id", id);
    if (error) return toast.error(error.message);
    if ((count ?? 0) > 0) {
      toast.error("فيه محاولات طلاب على الاختبار ده، فمينفعش يتحذف. اقفله بدل ما تحذفه.");
      return;
    }
    if (
      !(await confirmAction("هيتحذف الاختبار بكل أسئلته نهائياً. مفيش رجوع بعد كده.", {
        confirmLabel: "احذف الاختبار",
      }))
    )
      return;
    setDeleting(true);
    const { data: removed, error: delError } = await supabase
      .from("assessments")
      .delete()
      .eq("id", id)
      .select("id");
    setDeleting(false);
    if (delError) return toast.error(delError.message);
    if (!removed || removed.length === 0) {
      toast.error("مقدرتش أحذف الاختبار: صلاحية الحذف لسه مش مفعّلة في قاعدة البيانات.");
      return;
    }
    toast.success("تم حذف الاختبار");
    navigate({ to: "/admin/assessments" });
  };

  const processFastText = async () => {
    if (!fastModeText.trim()) return toast.error("أدخل النص أولاً!");
    setIsProcessing(true);

    try {
      const { questions, skippedWithoutAnswer } = parseQuestionBlocks(
        fastModeText,
        id,
        q.data.qs.length + 1,
      );

      if (questions.length === 0) {
        toast.error("لم يتم استيراد أسئلة. أضف الاختيارات والإجابة الصحيحة المحددة لكل سؤال.");
        setIsProcessing(false);
        return;
      }

      const { error } = await supabase.from("questions").insert(questions);
      if (error) throw error;

      toast.success(
        skippedWithoutAnswer
          ? `تم استيراد ${num(questions.length)} سؤال، وتجاوز ${num(skippedWithoutAnswer)} لغياب إجابة مؤكدة.`
          : `تم استيراد ${num(questions.length)} سؤال بنجاح.`,
      );
      setFastModeText("");
      q.refetch();
    } catch (err: any) {
      toast.error(errorMessage(err, "حصلت مشكلة أثناء المعالجة. جرّب تاني."));
    } finally {
      setIsProcessing(false);
    }
  };

  const total = q.data.qs.reduce((x, y) => x + Number(y.max_marks), 0);
  // حقل datetime-local بيتعامل بالتوقيت المحلي للجهاز، مش UTC.
  const toLocal = (v: string | null) => {
    if (!v) return "";
    const d = new Date(v);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-3">
      <div className="min-w-0">
        <Link
          to="/admin/assessments"
          className="inline-flex min-h-10 items-center gap-1.5 py-2 text-[12px] font-bold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowRight className="size-3.5" /> الاختبارات
        </Link>
        <AdminHeader
          title="إعداد الاختبار"
          sub={counted(q.data.qs.length, { one: "سؤال واحد", two: "سؤالان", few: "أسئلة", many: "سؤال", zero: "مفيش أسئلة" })}
          actions={
            <>
          <Button
            onClick={save}
            disabled={saving}
            aria-busy={saving || undefined}
            className="rounded-xl font-bold bg-primary text-primary-foreground shadow-lift"
          >
            {saving && <RefreshCcw className="mr-2 size-4 animate-spin" />}
            {saving ? "بيتحفظ…" : "حفظ الإعدادات"}
          </Button>
          <Button
            asChild
            variant="outline"
            className="rounded-xl font-bold border-primary text-primary"
          >
            <Link to="/app/assessment/$assessmentId" params={{ assessmentId: id }}>
              <Eye className="mr-2 size-4" /> معاينة كطالب
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="rounded-xl font-bold text-danger-ink"
            disabled={deleting}
            onClick={removeAssessment}
          >
            {deleting ? <RefreshCcw className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
            حذف الاختبار
          </Button>
            </>
          }
        />
      </div>

      {saveFailure && (
        <FormError
          title={saveFailure.title}
          hint={saveFailure.hint}
          code={saveFailure.code}
          onRetry={() => void save()}
        />
      )}

      <Card className="min-w-0 space-y-4 rounded-xl border-border p-4">
        <Field label="عنوان الاختبار">
          <Input
            className="text-lg font-bold"
            value={s.title}
            onChange={(e) => setS({ ...s, title: e.target.value })}
          />
        </Field>
        <Field label="تعليمات للطلاب (اختياري)">
          <Textarea
            rows={3}
            value={s.instructions ?? ""}
            onChange={(e) => setS({ ...s, instructions: e.target.value })}
          />
        </Field>

        <div className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-4">
          <Field label="الوقت (بالدقائق)" hint="اتركه فارغاً ليصبح بدون وقت">
            <Input
              type="number"
              min={1}
              value={s.time_limit_minutes ?? ""}
              onChange={(e) =>
                setS({ ...s, time_limit_minutes: e.target.value ? Number(e.target.value) : null })
              }
            />
          </Field>
          <Field label="درجة النجاح (%)">
            <Input
              type="number"
              min={0}
              max={100}
              value={s.passing_score}
              onChange={(e) => setS({ ...s, passing_score: e.target.value })}
            />
          </Field>
          <Field label="عدد المحاولات">
            <Input
              type="number"
              min={1}
              value={s.max_attempts}
              onChange={(e) => setS({ ...s, max_attempts: e.target.value })}
            />
          </Field>
          <Field label="ظهور النتيجة للطالب">
            <NativeSelect
              value={s.show_results}
              onChange={(e) => setS({ ...s, show_results: e.target.value })}
            >
              <option value="immediate">تلقائي فور الانتهاء</option>
              <option value="after_grading">بعد المراجعة والاعتماد</option>
              <option value="hidden">مخفية (للمدرس فقط)</option>
            </NativeSelect>
          </Field>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 rounded-xl bg-surface-2/60 p-3 md:grid-cols-2">
          <Field label="تاريخ بداية الاختبار (متاح من)">
            <Input
              type="datetime-local"
              value={toLocal(s.available_from)}
              onChange={(e) =>
                setS({
                  ...s,
                  available_from: e.target.value ? new Date(e.target.value).toISOString() : null,
                })
              }
            />
          </Field>
          <Field label="تاريخ نهاية الاختبار (متاح حتى)">
            <Input
              type="datetime-local"
              value={toLocal(s.available_until)}
              onChange={(e) =>
                setS({
                  ...s,
                  available_until: e.target.value ? new Date(e.target.value).toISOString() : null,
                })
              }
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-8 py-2">
          <label className="flex items-center gap-3 font-bold text-foreground cursor-pointer">
            <Switch
              checked={s.show_explanations}
              onCheckedChange={(v) => setS({ ...s, show_explanations: v })}
            />
            إظهار الإجابات الصحيحة للطالب بعد الحل
          </label>
          <label className="flex items-center gap-3 font-bold text-foreground cursor-pointer">
            <Switch
              checked={s.is_published}
              onCheckedChange={(v) => setS({ ...s, is_published: v })}
            />
            نشر الاختبار (مرئي للطلاب)
          </label>
        </div>
      </Card>

      <Card className="rounded-xl border border-border bg-card p-4 shadow-soft">
        <div className="flex items-center gap-3 mb-4">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Wand2 className="size-4.5" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-ink">
              المُعالج السريع للأسئلة (نسخ ولصق من الوورد مباشرة)
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              انسخ الأسئلة من الوورد والصقها هنا، وسيقوم النظام بتوزيعها كإختبار إلكتروني مرتب بدقة.
            </p>
          </div>
        </div>

        <div className="mb-3 rounded-lg border border-dashed border-border bg-transparent p-3 text-[12.5px] leading-relaxed text-muted-foreground">
          <strong className="block text-[11.5px] font-bold text-ink/70">مثال التنسيق المدعوم</strong>
          .1 أي من التقنيات التالية تسمح للأجهزة بالاتصال؟
          <br />
          أ) AI
          <br />
          ب) IoT
          <br />
          الإجابة: ب
        </div>

        <Textarea
          rows={6}
          placeholder="الصق الأسئلة هنا..."
          className="rounded-xl border-border bg-background font-mono text-[14px] leading-relaxed"
          value={fastModeText}
          onChange={(e) => setFastModeText(e.target.value)}
        />

        <div className="mt-4 flex justify-end">
          <Button
            onClick={processFastText}
            disabled={isProcessing}
            className="bg-primary hover:bg-primary/90 rounded-xl font-bold px-8 shadow-lift"
          >
            {isProcessing ? (
              <RefreshCcw className="mr-2 animate-spin" />
            ) : (
              <Wand2 className="mr-2" />
            )}
            تحويل الأسئلة وإضافتها للاختبار
          </Button>
        </div>
      </Card>

      <div className="mb-2 mt-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-bold text-ink">
          الأسئلة الحالية (<Num>{num(q.data.qs.length)}</Num>)
        </h2>
        <div className="grid min-w-0 grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {Object.entries(QTYPES).map(([k, v]) => (
            <Button
              key={k}
              variant="outline"
              size="sm"
              onClick={() => addQ(k)}
              className="h-8 justify-start rounded-lg border-border px-2 text-[11.5px] font-bold"
            >
              <Plus className="size-3.5" /> {v}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {q.data.qs.map((x, i) => (
          <QuestionEditor key={x.id} q={x} n={i + 1} onChange={() => q.refetch()} />
        ))}
      </div>
    </div>
  );
}

function QuestionEditor({ q, n, onChange }: { q: any; n: number; onChange: () => void }) {
  const [x, setX] = useState({ ...q, options: Array.isArray(q.options) ? q.options : [] });
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);
  const save = async () => {
    if (pending) return;
    const opts = x.options.map((o: string) => o.trim()).filter(Boolean);
    if (x.question_type === "mcq" && !opts.includes(x.correct_answer))
      return toast.error("اختار الإجابة الصحيحة من الاختيارات المكتوبة بالأسفل");
    setFailure(null);
    setPending(true);
    try {
      const { error } = await supabase
        .from("questions")
        .update({
          question_text: x.question_text,
          options: opts,
          correct_answer: x.correct_answer || null,
          max_marks: Math.max(0.5, Math.min(100, Number(x.max_marks) || 0.5)),
          explanation: x.explanation || null,
        })
        .eq("id", q.id);
      if (error) throw error;
      toast.success(`تم حفظ تعديلات السؤال`);
      onChange();
    } catch (err) {
      setFailure(errorDetail(err, copyQuestionEditor));
    } finally {
      setPending(false);
    }
  };
  return (
    <Card className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 shadow-soft transition-colors hover:border-primary/30">
      <div className="flex items-start justify-between mb-4">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-2 px-2.5 py-1 text-[12px] font-bold text-ink/75">
          <span className="text-primary">سؤال {num(n)}</span>
          <span className="text-border">·</span>
          <span>{QTYPES[q.question_type]}</span>
        </span>
        <Button
          size="icon"
          variant="ghost"
          className="-mr-1 -mt-1 size-10 rounded-lg text-muted-foreground/70 hover:bg-destructive/10 hover:text-danger-ink"
          onClick={async () => {
            if (await confirmAction("هيتحذف السؤال من الاختبار.", { confirmLabel: "احذف" })) {
              await supabase.from("questions").delete().eq("id", q.id);
              onChange();
            }
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <Textarea
        rows={2}
        className="mb-3 rounded-xl border-border bg-background text-[15px] font-bold leading-relaxed"
        value={x.question_text}
        onChange={(e) => setX({ ...x, question_text: e.target.value })}
        placeholder="اكتب نص السؤال هنا..."
      />

      {x.question_type === "mcq" && (
        <div className="space-y-2.5 rounded-lg border border-border/70 bg-surface-2/40 p-3">
          <p className="text-sm font-bold text-muted-foreground mb-2">
            الاختيارات (علم على الإجابة الصحيحة):
          </p>
          {x.options.map((o: string, k: number) => (
            <div key={k} className="flex items-center gap-3">
              <input
                type="radio"
                name={`c-${q.id}`}
                className="size-5 accent-primary cursor-pointer"
                checked={x.correct_answer === o}
                onChange={() => setX({ ...x, correct_answer: o })}
              />
              <Input
                className={`rounded-xl ${x.correct_answer === o ? "border-primary border-2 bg-primary/5" : "border-border"}`}
                value={o}
                onChange={(e) => {
                  const opts = [...x.options];
                  const was = opts[k];
                  opts[k] = e.target.value;
                  setX({
                    ...x,
                    options: opts,
                    correct_answer: x.correct_answer === was ? e.target.value : x.correct_answer,
                  });
                }}
              />
              <Button
                size="icon"
                variant="ghost"
                className="size-10 shrink-0 rounded-lg text-muted-foreground/50 hover:bg-destructive/10 hover:text-danger-ink"
                onClick={() =>
                  setX({ ...x, options: x.options.filter((_: any, j: number) => j !== k) })
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          <Button
            size="sm"
            variant="secondary"
            className="mt-1 rounded-lg bg-surface-2 font-bold text-ink hover:bg-surface-2/70"
            onClick={() => setX({ ...x, options: [...x.options, ""] })}
          >
            <Plus className="mr-1 size-4" /> إضافة اختيار
          </Button>
        </div>
      )}

      {x.question_type === "true_false" && (
        <NativeSelect
          className="mb-4 rounded-xl font-bold"
          value={x.correct_answer ?? "صح"}
          onChange={(e) => setX({ ...x, correct_answer: e.target.value })}
        >
          <option>صح</option>
          <option>غلط</option>
        </NativeSelect>
      )}

      {x.question_type === "short_answer" && (
        <Field label="الإجابة النموذجية" hint="المنصة هتصحح بناءً على الكلمة دي.">
          <Input
            className="mb-4 rounded-xl font-bold border-primary"
            value={x.correct_answer ?? ""}
            onChange={(e) => setX({ ...x, correct_answer: e.target.value })}
          />
        </Field>
      )}

      <div className="mt-3 grid grid-cols-[92px_1fr] gap-3 rounded-lg border border-border/70 bg-surface-2/40 p-3">
        <Field label="درجة السؤال">
          <Input
            type="number"
            min={0.5}
            max={100}
            step="0.5"
            className="rounded-xl font-bold"
            value={x.max_marks}
            onChange={(e) => setX({ ...x, max_marks: e.target.value })}
          />
        </Field>
        <Field label="شرح الإجابة للطالب (اختياري)">
          <Input
            className="rounded-xl"
            placeholder="يظهر للطالب بعد انتهاء الامتحان..."
            value={x.explanation ?? ""}
            onChange={(e) => setX({ ...x, explanation: e.target.value })}
          />
        </Field>
      </div>

      <div className="mt-4 space-y-2">
        {failure && (
          <FormError title={failure.title} hint={failure.hint} code={failure.code} onRetry={() => void save()} />
        )}
        <div className="flex justify-end">
          <SubmitButton
            type="button"
            onClick={save}
            pending={pending}
            pendingLabel="بيتحفظ…"
            className="h-9 w-auto rounded-xl px-6 text-[13px]"
          >
            حفظ تعديلات السؤال
          </SubmitButton>
        </div>
      </div>
    </Card>
  );
}

