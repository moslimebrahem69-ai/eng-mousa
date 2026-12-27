import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Hourglass, PartyPopper, XCircle } from "lucide-react";
import { Empty, ErrorState, Loading } from "@/components/brand";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { percent } from "@/lib/identity";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/app/attempt/$attemptId")({
  head: () => ({ meta: pageMetadata("نتيجة المحاولة | Eng Mousa", "راجع نتيجتك وإجاباتك بعد تسليم الاختبار.", true) }),
  component: AttemptReview,
});

function AttemptReview() {
  const { attemptId } = Route.useParams();
  const q = useQuery({
    queryKey: ["attempt", attemptId],
    queryFn: async () => {
      const [{ data: t }, { data: review }] = await Promise.all([
        supabase
          .from("assessment_attempts")
          .select("*, assessments(id, title, passing_score, show_results)")
          .eq("id", attemptId)
          .maybeSingle(),
        supabase.rpc("get_attempt_review", { _attempt: attemptId }),
      ]);
      return { t, review: review ?? [] };
    },
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  const { t, review } = q.data;
  if (!t) return <Empty title="المحاولة مش موجودة" />;
  const a: any = t.assessments;
  const pct = percent(t.score, t.max_score);
  const pending = t.grading_status === "needs_review";
  const hidden = a.show_results === "hidden" || (a.show_results === "after_grading" && pending);
  const passed = pct >= a.passing_score;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to="/app/assessment/$assessmentId"
        params={{ assessmentId: a.id }}
        className="inline-flex items-center gap-1 text-sm font-bold text-primary"
      >
        <ArrowRight className="size-4" /> {a.title}
      </Link>
      <Card className="text-center animate-pop">
        {hidden ? (
          <>
            <Hourglass className="mx-auto size-12 text-sky" />
            <h1 className="mt-3 text-2xl font-black text-navy">تم تسليم إجاباتك</h1>
            <p className="mt-1 text-muted-foreground">النتيجة هتظهر بعد ما المدرس يراجعها.</p>
          </>
        ) : (
          <>
            {passed ? (
              <PartyPopper className="mx-auto size-12 text-sun" />
            ) : (
              <CheckCircle2 className="mx-auto size-12 text-primary" />
            )}
            <p className="mt-3 text-5xl font-black text-navy">{pct}%</p>
            <p className="mt-1 font-bold text-muted-foreground">
              {t.score} من {t.max_score}
            </p>
            <p
              className={cn(
                "mt-3 inline-flex rounded-full px-4 py-1 font-bold",
                passed ? "bg-success/15 text-success" : "bg-warning/20 text-navy",
              )}
            >
              {passed ? "ناجح — برافو عليك! 🎉" : "محتاج مراجعة شوية، وإنت قدها 💪"}
            </p>
            {pending && (
              <p className="mt-3 text-sm text-muted-foreground">
                في أسئلة مقالية لسه في انتظار التصحيح، والدرجة ممكن تزيد.
              </p>
            )}
          </>
        )}
      </Card>
      {!hidden && review.length > 0 && (
        <div className="space-y-3">
          {review.map((r: any, i: number) => {
            const ok = r.awarded_marks != null && Number(r.awarded_marks) >= Number(r.max_marks);
            const wait = r.grading_status === "needs_review";
            return (
              <Card key={r.question_id}>
                <div className="flex items-start gap-3">
                  {wait ? (
                    <Hourglass className="mt-1 size-5 shrink-0 text-sky" />
                  ) : ok ? (
                    <CheckCircle2 className="mt-1 size-5 shrink-0 text-success" />
                  ) : (
                    <XCircle className="mt-1 size-5 shrink-0 text-destructive" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-muted-foreground">
                      سؤال {i + 1} · {r.awarded_marks ?? "—"} / {r.max_marks}
                    </p>
                    <p className="mt-1 whitespace-pre-line font-bold text-navy">
                      {r.question_text}
                    </p>
                    <p className="mt-2 text-sm">
                      إجابتك: <span className="font-bold">{r.response || "لم تجب"}</span>
                    </p>
                    {r.correct_answer && !ok && (
                      <p className="mt-1 text-sm text-success">
                        الإجابة الصحيحة: <span className="font-bold">{r.correct_answer}</span>
                      </p>
                    )}
                    {r.explanation && (
                      <p className="mt-2 rounded-xl bg-surface p-3 text-sm text-muted-foreground">
                        {r.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

