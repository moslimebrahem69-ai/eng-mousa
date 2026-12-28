import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Clock, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Empty, ErrorState, Loading } from "@/components/brand";
import { Card, errMsg } from "@/components/forms";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";
import { digits2, num, toArabicDigits } from "@/components/data-viz";
import { arabicText } from "@/lib/text";

/** حروف الاختيارات، عشان الطالب يشاور على الإجابة بحرف. */
const OPTION_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];

export const Route = createFileRoute("/_authenticated/app/assessment/$assessmentId")({
  head: () => ({ meta: pageMetadata("اختبار تفاعلي | Eng Mousa", "حل اختبارك واحفظ إجاباتك ونتيجتك على منصة م. موسى بخيت.", true) }),
  component: AssessmentPage,
});

type Q = {
  id: string;
  question_type: string;
  question_text: string;
  options: any;
  max_marks: number;
};

function AssessmentPage() {
  const { assessmentId } = Route.useParams();
  const { data: me } = useMe();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const info = useQuery({
    queryKey: ["asm", assessmentId],
    enabled: !!me,
    queryFn: async () => {
      const [{ data: a }, { data: qs }, { data: atts }] = await Promise.all([
        supabase.from("assessments").select("*").eq("id", assessmentId).maybeSingle(),
        supabase.rpc("get_assessment_questions", { _assessment: assessmentId }),
        supabase
          .from("assessment_attempts")
          .select("id, status, started_at")
          .eq("assessment_id", assessmentId)
          .eq("student_id", me!.id)
          .order("started_at", { ascending: false }),
      ]);
      return { a, qs: (qs ?? []) as Q[], atts: atts ?? [] };
    },
  });

  if (info.isError) return <ErrorState onRetry={() => info.refetch()} />;
  if (info.isLoading || !info.data) return <Loading />;
  const { a, qs, atts } = info.data;
  if (!a) return <Empty title="الاختبار مش متاح" hint="ممكن يكون لسه ما اتنشرش أو مش تبع صفك." />;
  const total = qs.reduce((s, q) => s + Number(q.max_marks), 0);
  const inProgress = atts.find((t) => t.status === "in_progress");
  const left = a.max_attempts - atts.length;
  const done = atts.filter((t) => t.status !== "in_progress");

  const start = async () => {
    setStarting(true);
    const { data, error } = await supabase.rpc("start_attempt", { _assessment: assessmentId });
    setStarting(false);
    if (error) return toast.error(errMsg(error));
    setAttemptId(data as string);
  };

  if (attemptId) {
    return (
      <Runner
        attemptId={attemptId}
        questions={qs}
        timeLimit={a.time_limit_minutes}
        title={arabicText(a.title)}
        onDone={() => {
          qc.invalidateQueries();
          navigate({ to: "/app/attempt/$attemptId", params: { attemptId } });
        }}
      />
    );
  }

  const stats: [string, string | number][] = [
    ["الأسئلة", num(qs.length)],
    ["الدرجة الكلية", num(total)],
    ["الوقت", a.time_limit_minutes ? `${num(a.time_limit_minutes)} دقيقة` : "مفتوح"],
    ["المحاولات المتبقية", num(Math.max(left, 0) + (inProgress ? 1 : 0))],
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-3.5">
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 rounded-lg py-1 text-[13px] font-bold text-primary"
      >
        <ArrowRight className="size-4" /> الرئيسية
      </Link>

      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-rise md:p-7">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative">
          <span className="chip border border-white/15 bg-white/10 text-[10.5px] font-bold text-white/80">
            اختبار
          </span>
          <h1 className="mt-3 text-[24px] font-bold leading-tight text-navy-foreground md:text-[30px]">
            {arabicText(a.title)}
          </h1>
          {a.instructions && (
            <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-navy-foreground/70">
              {a.instructions}
            </p>
          )}
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11.5px] font-bold text-navy-foreground/80">
            درجة النجاح {num(a.passing_score)}٪
          </p>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-[18px] border border-border bg-card p-3 text-center shadow-soft">
            <dd className="text-[19px] font-bold leading-none text-ink">{v}</dd>
            <dt className="mt-1.5 text-[10.5px] font-semibold text-muted-foreground">{k}</dt>
          </div>
        ))}
      </dl>

      {qs.length === 0 ? (
        <p className="rounded-[18px] border border-border bg-surface p-4 text-center text-[13.5px] font-semibold text-muted-foreground">
          الاختبار لسه مفيهوش أسئلة.
        </p>
      ) : inProgress ? (
        <Button size="lg" className="h-13 w-full rounded-xl text-[15px]" onClick={start} disabled={starting}>
          كمّل المحاولة <ArrowLeft />
        </Button>
      ) : left > 0 ? (
        <Button
          size="lg"
          variant="hero"
          className="h-13 w-full rounded-xl text-[15px]"
          onClick={start}
          disabled={starting}
        >
          {starting && <Loader2 className="animate-spin" />} ابدأ الاختبار
        </Button>
      ) : (
        <p className="rounded-[18px] bg-warning/15 p-4 text-center text-[13.5px] font-bold text-ink">
          خلّصت كل المحاولات المسموحة.
        </p>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="mb-2 text-[15px] font-bold text-ink">محاولاتك السابقة</h2>
          <ul className="divide-y divide-border/70 overflow-hidden rounded-[20px] border border-border bg-card shadow-soft">
            {done.map((t, i) => (
              <li key={t.id}>
                <Link
                  to="/app/attempt/$attemptId"
                  params={{ attemptId: t.id }}
                  className="press flex min-h-12 items-center justify-between px-4 py-3 text-[13.5px] font-semibold"
                >
                  <span>محاولة {toArabicDigits(done.length - i)}</span>
                  <ArrowLeft className="size-4 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Runner({
  attemptId,
  questions,
  timeLimit,
  title,
  onDone,
}: {
  attemptId: string;
  questions: Q[];
  timeLimit: number | null;
  title: string;
  onDone: () => void;
}) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [askSubmit, setAskSubmit] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const pending = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    (async () => {
      const [{ data: t }, { data: saved }] = await Promise.all([
        supabase.from("assessment_attempts").select("started_at").eq("id", attemptId).single(),
        supabase
          .from("attempt_answers")
          .select("question_id, response")
          .eq("attempt_id", attemptId),
      ]);
      if (saved)
        setAnswers(Object.fromEntries(saved.map((s) => [s.question_id, s.response ?? ""])));
      if (t && timeLimit) setDeadline(new Date(t.started_at).getTime() + timeLimit * 60000);
    })();
  }, [attemptId, timeLimit]);

  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const save = async (qid: string, v: string) => {
    const { error } = await supabase.rpc("save_answer", {
      _attempt: attemptId,
      _question: qid,
      _response: v,
    });
    if (error) toast.error("تعذر حفظ الإجابة، تأكد من الإنترنت");
  };

  const remaining = deadline ? Math.max(0, Math.floor((deadline - now) / 1000)) : null;

  const submit = async (auto = false) => {
    if (submitting) return;
    setSubmitting(true);
    const flush = Object.keys(pending.current);
    flush.forEach((k) => clearTimeout(pending.current[k]));
    pending.current = {};
    await Promise.all(flush.map((qid) => save(qid, answersRef.current[qid] ?? "")));
    const { error } = await supabase.rpc("submit_attempt", { _attempt: attemptId });
    if (error) {
      setSubmitting(false);
      return toast.error(errMsg(error));
    }
    toast.success(auto ? "خلص الوقت وتم تسليم إجاباتك" : "تم تسليم الاختبار ✅");
    onDone();
  };

  useEffect(() => {
    if (remaining === 0) submit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  const setAnswer = (qid: string, v: string, debounce = false) => {
    setAnswers((a) => ({ ...a, [qid]: v }));
    clearTimeout(pending.current[qid]);
    if (debounce) {
      pending.current[qid] = setTimeout(() => {
        delete pending.current[qid];
        save(qid, v);
      }, 800);
    } else {
      delete pending.current[qid];
      save(qid, v);
    }
  };

  const q = questions[i]!;
  const opts: string[] =
    q.question_type === "true_false" ? ["صح", "غلط"] : Array.isArray(q.options) ? q.options : [];
  const answered = questions.filter((x) => (answers[x.id] ?? "").trim() !== "").length;

  return (
    <div className="mx-auto max-w-2xl pb-3">
      {/* رأس ثابت: العنوان، العدّاد، والتقدّم — بيفضل قدامه وهو بينزل في السؤال */}
      <div className="sticky top-[56px] z-20 -mx-4 border-b border-border bg-background/95 px-4 pb-2 pt-2 backdrop-blur lg:top-[64px]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-bold text-ink">{title}</p>
            <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
              جاوبت {num(answered)} من {num(questions.length)}
            </p>
          </div>
          {remaining != null && (
            <span
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13px] font-bold tabular-nums transition-colors",
                remaining < 60 ? "bg-destructive/15 text-danger-ink" : "bg-accent text-primary",
              )}
            >
              <Clock className="size-4" /> {digits2(remaining / 60)}:{digits2(remaining % 60)}
            </span>
          )}
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${questions.length ? (answered / questions.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* شريط الأسئلة: اللي جاوبته ملوّن، واللي إنت فيه متحدد */}
      <div className="scrollbar-none mt-2.5 flex gap-1.5 overflow-x-auto pb-1" aria-label="الأسئلة">
        {questions.map((x, k) => {
          const done = (answers[x.id] ?? "").trim() !== "";
          return (
            <button
              key={x.id}
              onClick={() => setI(k)}
              aria-label={`سؤال ${k + 1}${done ? " مجاوب" : ""}`}
              aria-current={k === i ? "true" : undefined}
              className={cn(
                "size-9 shrink-0 rounded-lg text-[12.5px] font-bold transition-colors",
                k === i
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : done
                    ? "bg-success/15 text-success"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {num(k + 1)}
            </button>
          );
        })}
      </div>

      <section key={q.id} className="mt-2 rounded-2xl border border-border bg-card p-4 shadow-soft animate-rise sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-primary-soft px-2 py-1 text-[11px] font-bold text-primary-deep">
            سؤال {num(i + 1)} من {num(questions.length)}
          </span>
          <span className="text-[11px] font-bold text-muted-foreground">{num(q.max_marks)} درجة</span>
        </div>
        <h2 className="mt-3 whitespace-pre-line break-words text-[18px] font-bold leading-[1.9] text-ink sm:text-[20px]">
          {q.question_text}
        </h2>
        <div className="mt-4 space-y-2">
          {opts.length > 0 ? (
            opts.map((o, oi) => {
              const sel = answers[q.id] === o;
              return (
                <button
                  key={o}
                  onClick={() => setAnswer(q.id, o)}
                  aria-pressed={sel}
                  className={cn(
                    "press flex min-h-[56px] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors",
                    sel
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg text-[12.5px] font-bold transition-colors",
                      sel ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {OPTION_LETTERS[oi] ?? num(oi + 1)}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 whitespace-normal break-words text-[15px] leading-relaxed",
                      sel ? "font-bold text-primary-deep" : "font-semibold text-ink",
                    )}
                  >
                    {o}
                  </span>
                </button>
              );
            })
          ) : q.question_type === "essay" ? (
            <Textarea
              rows={8}
              className="rounded-xl text-[15px] leading-[1.9]"
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswer(q.id, e.target.value, true)}
              placeholder="اكتب إجابتك هنا..."
            />
          ) : (
            <Input
              className="h-12 rounded-xl text-base"
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswer(q.id, e.target.value, true)}
              placeholder="اكتب إجابتك"
            />
          )}
        </div>
      </section>

      {/* شريط سفلي ثابت: التنقل والتسليم في متناول الإبهام */}
      <div className="sticky bottom-[calc(4.25rem_+_env(safe-area-inset-bottom))] z-30 -mx-4 mt-3 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur lg:bottom-0">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button
            variant="outline"
            className="h-11 rounded-xl px-3 text-[13px] font-bold"
            disabled={i === 0}
            onClick={() => setI(i - 1)}
          >
            <ArrowRight className="size-4" /> السابق
          </Button>
          {i < questions.length - 1 ? (
            <Button className="h-11 flex-1 rounded-xl text-[14px] font-bold" onClick={() => setI(i + 1)}>
              التالي <ArrowLeft className="size-4" />
            </Button>
          ) : (
            <Button
              variant="hero"
              className="h-11 flex-1 rounded-xl text-[14px] font-bold"
              disabled={submitting}
              onClick={() => setAskSubmit(true)}
            >
              {submitting ? <Loader2 className="animate-spin" /> : <Send />} تسليم الاختبار
            </Button>
          )}
        </div>
      </div>
      <Dialog open={askSubmit} onOpenChange={setAskSubmit}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-right text-[15px] font-extrabold">
              {answered < questions.length
                ? `جاوبت ${num(answered)} من ${num(questions.length)}`
                : "متأكد إنك عايز تسلّم؟"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-right text-[12.5px] leading-relaxed text-muted-foreground">
            {answered < questions.length
              ? "الأسئلة اللي فاضية هتتحسب غلط. تقدر ترجع تحلها الأول."
              : "بعد التسليم مش هتقدر تعدّل إجاباتك."}
          </p>
          <div className="mt-1 flex gap-2">
            <Button
              variant="hero"
              className="h-11 flex-1 rounded-xl text-[14px] font-bold"
              disabled={submitting}
              onClick={() => {
                setAskSubmit(false);
                void submit();
              }}
            >
              {submitting ? <Loader2 className="animate-spin" /> : <Send />} سلّم الاختبار
            </Button>
            <Button variant="outline" className="h-11 rounded-xl px-4 text-[13px] font-bold" onClick={() => setAskSubmit(false)}>
              رجوع
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

