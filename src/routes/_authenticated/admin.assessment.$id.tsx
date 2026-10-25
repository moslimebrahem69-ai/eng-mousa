import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Plus, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loading, PageTitle } from "@/components/brand";
import { Card, Field, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/assessment/$id")({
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
  const q = useQuery({
    queryKey: ["admin-asm", id],
    queryFn: async () => {
      const [a, qs] = await Promise.all([
        supabase.from("assessments").select("*").eq("id", id).single(),
        supabase.from("questions").select("*").eq("assessment_id", id).order("sort_order"),
      ]);
      return { a: a.data!, qs: qs.data ?? [] };
    },
  });
  const [s, setS] = useState<any>(null);
  useEffect(() => {
    if (q.data) setS(q.data.a);
  }, [q.data]);
  if (q.isLoading || !q.data || !s) return <Loading />;

  const save = async () => {
    const { error } = await supabase
      .from("assessments")
      .update({
        title: s.title,
        instructions: s.instructions,
        time_limit_minutes: s.time_limit_minutes || null,
        passing_score: Number(s.passing_score),
        max_attempts: Number(s.max_attempts),
        show_results: s.show_results,
        show_explanations: s.show_explanations,
        is_published: s.is_published,
        available_from: s.available_from || null,
        available_until: s.available_until || null,
      })
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("تم الحفظ");
      q.refetch();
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
    if (error) toast.error(error.message);
    else q.refetch();
  };
  const total = q.data.qs.reduce((x, y) => x + Number(y.max_marks), 0);
  const toLocal = (v: string | null) => (v ? new Date(v).toISOString().slice(0, 16) : "");

  return (
    <div className="max-w-3xl">
      <Link
        to="/admin/assessments"
        className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-primary"
      >
        <ArrowRight className="size-4" /> الاختبارات
      </Link>
      <PageTitle
        title="إعداد الاختبار"
        sub={`${q.data.qs.length} سؤال · ${total} درجة`}
        action={
          <Button asChild variant="outline">
            <Link to="/app/assessment/$assessmentId" params={{ assessmentId: id }}>
              <Eye /> معاينة
            </Link>
          </Button>
        }
      />
      <Card className="space-y-4">
        <Field label="العنوان">
          <Input value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        </Field>
        <Field label="التعليمات">
          <Textarea
            rows={3}
            value={s.instructions ?? ""}
            onChange={(e) => setS({ ...s, instructions: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="الوقت (دقائق)" hint="فاضي = مفتوح">
            <Input
              type="number"
              min={1}
              value={s.time_limit_minutes ?? ""}
              onChange={(e) =>
                setS({ ...s, time_limit_minutes: e.target.value ? Number(e.target.value) : null })
              }
            />
          </Field>
          <Field label="درجة النجاح %">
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
          <Field label="متاح من">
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
          <Field label="متاح حتى">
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
          <Field label="ظهور النتيجة">
            <NativeSelect
              value={s.show_results}
              onChange={(e) => setS({ ...s, show_results: e.target.value })}
            >
              <option value="immediate">فوراً</option>
              <option value="after_grading">بعد التصحيح</option>
              <option value="hidden">مخفية</option>
            </NativeSelect>
          </Field>
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 font-bold">
            إظهار الإجابات الصحيحة{" "}
            <Switch
              checked={s.show_explanations}
              onCheckedChange={(v) => setS({ ...s, show_explanations: v })}
            />
          </label>
          <label className="flex items-center gap-2 font-bold">
            منشور{" "}
            <Switch
              checked={s.is_published}
              onCheckedChange={(v) => setS({ ...s, is_published: v })}
            />
          </label>
        </div>
        <div className="flex gap-2">
          <Button onClick={save}>حفظ الإعدادات</Button>
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={async () => {
              if (confirm("حذف الاختبار وكل محاولاته؟")) {
                await supabase.from("assessments").delete().eq("id", id);
                navigate({ to: "/admin/assessments" });
              }
            }}
          >
            <Trash2 /> حذف
          </Button>
        </div>
      </Card>

      <h2 className="mb-3 mt-8 text-xl font-black text-navy">الأسئلة</h2>
      <div className="space-y-3">
        {q.data.qs.map((x, i) => (
          <QuestionEditor key={x.id} q={x} n={i + 1} onChange={() => q.refetch()} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {Object.entries(QTYPES).map(([k, v]) => (
          <Button key={k} variant="secondary" onClick={() => addQ(k)}>
            <Plus /> {v}
          </Button>
        ))}
      </div>
    </div>
  );
}

function QuestionEditor({ q, n, onChange }: { q: any; n: number; onChange: () => void }) {
  const [x, setX] = useState({ ...q, options: Array.isArray(q.options) ? q.options : [] });
  const save = async () => {
    const opts = x.options.map((o: string) => o.trim()).filter(Boolean);
    if (x.question_type === "mcq" && !opts.includes(x.correct_answer))
      return toast.error("اختار الإجابة الصحيحة من الاختيارات");
    const { error } = await supabase
      .from("questions")
      .update({
        question_text: x.question_text,
        options: opts,
        correct_answer: x.correct_answer || null,
        max_marks: Number(x.max_marks),
        explanation: x.explanation || null,
      })
      .eq("id", q.id);
    if (error) toast.error(error.message);
    else {
      toast.success(`تم حفظ سؤال ${n}`);
      onChange();
    }
  };
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-black text-primary">
          سؤال {n} · {QTYPES[q.question_type]}
        </span>
        <Button
          size="icon"
          variant="ghost"
          aria-label="حذف السؤال"
          onClick={async () => {
            await supabase.from("questions").delete().eq("id", q.id);
            onChange();
          }}
        >
          <Trash2 className="text-destructive" />
        </Button>
      </div>
      <Textarea
        rows={2}
        value={x.question_text}
        onChange={(e) => setX({ ...x, question_text: e.target.value })}
        aria-label="نص السؤال"
      />
      {x.question_type === "mcq" && (
        <div className="space-y-2">
          {x.options.map((o: string, k: number) => (
            <div key={k} className="flex items-center gap-2">
              <input
                type="radio"
                name={`c-${q.id}`}
                className="size-5 accent-primary"
                checked={x.correct_answer === o}
                onChange={() => setX({ ...x, correct_answer: o })}
                aria-label="الإجابة الصحيحة"
              />
              <Input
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
                onClick={() =>
                  setX({ ...x, options: x.options.filter((_: any, j: number) => j !== k) })
                }
                aria-label="حذف الاختيار"
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setX({ ...x, options: [...x.options, ""] })}
          >
            <Plus /> اختيار
          </Button>
        </div>
      )}
      {x.question_type === "true_false" && (
        <NativeSelect
          value={x.correct_answer ?? "صح"}
          onChange={(e) => setX({ ...x, correct_answer: e.target.value })}
        >
          <option>صح</option>
          <option>غلط</option>
        </NativeSelect>
      )}
      {x.question_type === "short_answer" && (
        <Field
          label="الإجابة النموذجية"
          hint="بتتصحح تلقائياً لو الإجابة مطابقة. سيبها فاضية للتصحيح اليدوي."
        >
          <Input
            value={x.correct_answer ?? ""}
            onChange={(e) => setX({ ...x, correct_answer: e.target.value })}
          />
        </Field>
      )}
      <div className="grid grid-cols-[120px_1fr] gap-3">
        <Field label="الدرجة">
          <Input
            type="number"
            min={0}
            step="0.5"
            value={x.max_marks}
            onChange={(e) => setX({ ...x, max_marks: e.target.value })}
          />
        </Field>
        <Field label="شرح بعد الإجابة (اختياري)">
          <Input
            value={x.explanation ?? ""}
            onChange={(e) => setX({ ...x, explanation: e.target.value })}
          />
        </Field>
      </div>
      <Button size="sm" onClick={save}>
        حفظ السؤال
      </Button>
    </Card>
  );
}
