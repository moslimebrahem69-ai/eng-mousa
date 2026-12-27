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
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";
import { toArabicDigits } from "@/components/data-viz";
import { arabicText } from "@/lib/text";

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
    ["الأسئلة", toArabicDigits(qs.length)],
    ["الدرجة الكلية", toArabicDigits(total)],
    ["الوقت", a.time_limit_minutes ? `${toArabicDigits(a.time_limit_minutes)} دقيقة` : "مفتوح"],
    ["المحاولات المتبقية", toArabicDigits(Math.max(left, 0) + (inProgress ? 1 : 0))],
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
            درجة النجاح {toArabicDigits(a.passing_score)}٪
          </p>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-[18px] border border-border bg-card p-3 text-center shadow-soft">
            <dd className="text-[19px] font-bold leading-none text-navy">{v}</dd>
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
        <p className="rounded-[18px] bg-warning/15 p-4 text-center text-[13.5px] font-bold text-navy">
          خلّصت كل المحاولات المسموحة.
        </p>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="mb-2 text-[15px] font-bold text-navy">محاولاتك السابقة</h2>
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
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="sticky top-[60px] z-20 -mx-1 flex items-center justify-between gap-3 rounded-[18px] border border-border bg-card/95 p-2.5 shadow-soft backdrop-blur lg:top-[70px]">
        <span className="truncate text-[13px] font-bold text-navy">{title}</span>
        {remaining != null && (
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-3 py-1 font-black tabular-nums",
              remaining < 60 ? "bg-destructive/15 text-destructive" : "bg-accent text-primary",
            )}
            dir="ltr"
          >
            <Clock className="size-4" /> {String(Math.floor(remaining / 60)).padStart(2, "0")}:
            {String(remaining % 60).padStart(2, "0")}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="الأسئلة">
        {questions.map((x, k) => (
          <button
            key={x.id}
            onClick={() => setI(k)}
            aria-label={`سؤال ${k + 1}`}
            className={cn(
              "size-10 rounded-xl text-sm font-black transition",
              k === i
                ? "bg-primary text-primary-foreground"
                : (answers[x.id] ?? "")
                  ? "bg-success/20 text-success"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {toArabicDigits(k + 1)}
          </button>
        ))}
      </div>
      <section key={q.id} className="rounded-[24px] border border-border bg-card p-5 shadow-soft animate-rise">
        <p className="text-[11.5px] font-bold text-primary-deep">
          سؤال {toArabicDigits(i + 1)} من {toArabicDigits(questions.length)} ·{" "}
          {toArabicDigits(q.max_marks)} درجة
        </p>
        <h2 className="mt-2 whitespace-pre-line text-[19px] font-bold leading-relaxed text-navy md:text-xl">
          {q.question_text}
        </h2>
        <div className="mt-5 space-y-2.5">
          {opts.length > 0 ? (
            opts.map((o) => {
              const sel = answers[q.id] === o;
              return (
                <button
                  key={o}
                  onClick={() => setAnswer(q.id, o)}
                  aria-pressed={sel}
                  className={cn(
                    "press flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-right text-[15px] font-semibold transition",
                    sel
                      ? "border-primary bg-primary-soft text-primary-deep animate-pop"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <span
                    className={cn(
                      "size-5 shrink-0 rounded-full border-2",
                      sel ? "border-primary bg-primary" : "border-input",
                    )}
                  />
                  {o}
                </button>
              );
            })
          ) : q.question_type === "essay" ? (
            <Textarea
              rows={6}
              className="rounded-2xl text-base"
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswer(q.id, e.target.value, true)}
              placeholder="اكتب إجابتك هنا..."
            />
          ) : (
            <Input
              className="h-12 rounded-2xl text-base"
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswer(q.id, e.target.value, true)}
              placeholder="اكتب إجابتك"
            />
          )}
        </div>
      </section>

      <div className="flex items-center justify-between gap-3 pb-2">
        <Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>
          <ArrowRight /> السابق
        </Button>
        {i < questions.length - 1 ? (
          <Button onClick={() => setI(i + 1)}>
            التالي <ArrowLeft />
          </Button>
        ) : (
          <Button
            variant="hero"
            disabled={submitting}
            onClick={() => {
              const msg =
                answered < questions.length
                  ? `جاوبت ${toArabicDigits(answered)} من ${toArabicDigits(questions.length)}. متأكد إنك عايز تسلّم؟`
                  : "متأكد إنك عايز تسلّم الاختبار؟";
              if (confirm(msg)) submit();
            }}
          >
            {submitting ? <Loader2 className="animate-spin" /> : <Send />} تسليم
          </Button>
        )}
      </div>
    </div>
  );
}

