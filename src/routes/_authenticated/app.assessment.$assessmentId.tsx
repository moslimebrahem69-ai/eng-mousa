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
        title={a.title}
        onDone={() => {
          qc.invalidateQueries();
          navigate({ to: "/app/attempt/$attemptId", params: { attemptId } });
        }}
      />
    );
  }

  const stats: [string, string | number][] = [
    ["عدد الأسئلة", qs.length],
    ["الدرجة الكلية", total],
    ["الوقت", a.time_limit_minutes ? `${a.time_limit_minutes} دقيقة` : "مفتوح"],
    ["المحاولات المتبقية", Math.max(left, 0) + (inProgress ? 1 : 0)],
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card className="animate-rise">
        <p className="text-sm font-bold text-primary">اختبار</p>
        <h1 className="mt-1 text-2xl font-black text-navy">{a.title}</h1>
        {a.instructions && (
          <p className="mt-3 whitespace-pre-line text-muted-foreground">{a.instructions}</p>
        )}
        <dl className="mt-5 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-surface p-3">
              <dt className="text-xs font-bold text-muted-foreground">{k}</dt>
              <dd className="mt-1 text-lg font-black text-navy">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">درجة النجاح: {a.passing_score}%</p>
        {qs.length === 0 ? (
          <p className="mt-5 rounded-xl bg-muted p-3 text-center text-sm font-semibold">
            الاختبار لسه مفيهوش أسئلة.
          </p>
        ) : inProgress ? (
          <Button size="lg" className="mt-5 w-full" onClick={start} disabled={starting}>
            كمّل المحاولة <ArrowLeft />
          </Button>
        ) : left > 0 ? (
          <Button
            size="lg"
            variant="hero"
            className="mt-5 w-full"
            onClick={start}
            disabled={starting}
          >
            {starting && <Loader2 className="animate-spin" />} ابدأ الاختبار
          </Button>
        ) : (
          <p className="mt-5 rounded-xl bg-warning/15 p-3 text-center font-bold text-navy">
            خلّصت كل المحاولات المسموحة.
          </p>
        )}
      </Card>
      {done.length > 0 && (
        <Card>
          <h2 className="mb-2 font-black text-navy">محاولاتك السابقة</h2>
          <ul className="divide-y">
            {done.map((t, i) => (
              <li key={t.id}>
                <Link
                  to="/app/attempt/$attemptId"
                  params={{ attemptId: t.id }}
                  className="flex min-h-12 items-center justify-between py-2 font-semibold"
                >
                  <span>محاولة {done.length - i}</span>
                  <ArrowLeft className="size-4 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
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
      <div className="sticky top-16 z-10 flex items-center justify-between rounded-2xl border bg-card/95 p-3 shadow-soft backdrop-blur">
        <span className="truncate font-bold text-navy">{title}</span>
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
            {k + 1}
          </button>
        ))}
      </div>
      <Card key={q.id} className="animate-rise">
        <p className="text-sm font-bold text-muted-foreground">
          سؤال {i + 1} من {questions.length} · {q.max_marks} درجة
        </p>
        <h2 className="mt-2 whitespace-pre-line text-xl font-bold leading-relaxed text-navy">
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
                    "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-right text-base font-semibold transition",
                    sel
                      ? "border-primary bg-primary/10 text-primary animate-pop"
                      : "border-border bg-card hover:border-sky",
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
      </Card>
      <div className="flex items-center justify-between gap-3">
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
                  ? `جاوبت ${answered} من ${questions.length}. متأكد إنك عايز تسلّم؟`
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

