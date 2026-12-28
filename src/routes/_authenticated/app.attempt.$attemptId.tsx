import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Hourglass, PartyPopper, XCircle } from "lucide-react";
import { Empty, ErrorState, Loading } from "@/components/brand";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { percent } from "@/lib/identity";
import { num, pct, pctLabel } from "@/components/data-viz";
import { ProgressRing } from "@/components/data-viz";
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
  const scorePct = percent(t.score, t.max_score);
  const pending = t.grading_status === "needs_review";
  const hidden = a.show_results === "hidden" || (a.show_results === "after_grading" && pending);
  const passed = scorePct >= a.passing_score;

  return (
    <div className="mx-auto max-w-2xl space-y-3.5">
      <Link
        to="/app/assessment/$assessmentId"
        params={{ assessmentId: a.id }}
        className="inline-flex items-center gap-1.5 rounded-lg py-1 text-[13px] font-bold text-primary"
      >
        <ArrowRight className="size-4" /> {a.title}
      </Link>

      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-pop md:p-6">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative flex items-center gap-4">
          {hidden ? (
            <span className="grid size-[92px] shrink-0 place-items-center rounded-full bg-white/10 text-sun">
              <Hourglass className="size-9" />
            </span>
          ) : (
            <ProgressRing
              value={scorePct}
              size={104}
              stroke={9}
              tone="sun"
              track="rgba(255,255,255,0.14)"
              className="shrink-0"
            >
              <span className="text-[21px] font-bold leading-none text-navy-foreground">
                {pctLabel(scorePct)}
              </span>
            </ProgressRing>
          )}
          <div className="min-w-0">
            {hidden ? (
              <>
                <h1 className="text-[20px] font-bold leading-tight text-navy-foreground">
                  تم تسليم إجاباتك
                </h1>
                <p className="mt-1 text-[12.5px] font-semibold text-navy-foreground/70">
                  النتيجة هتظهر بعد ما المدرس يراجعها.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-[20px] font-bold leading-tight text-navy-foreground">
                  {passed ? "ناجح" : "محتاج مراجعة"}
                </h1>
                <p className="mt-1 text-[15px] font-bold text-navy-foreground/90">
                  {num(t.score)} من {num(t.max_score)} درجة
                </p>
                <span
                  className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    passed ? "bg-success/20 text-white" : "bg-white/10 text-white/85"
                  }`}
                >
                  {passed ? <CheckCircle2 className="size-3.5" /> : <Hourglass className="size-3.5" />}
                  {passed ? "عدّيت الاختبار" : "درجة النجاح " + pct(a.passing_score)}
                </span>
              </>
            )}
            {pending && !hidden && (
              <p className="mt-2 text-[11.5px] text-navy-foreground/60">
                فيه أسئلة مقالية لسه بتتصحح، والدرجة ممكن تزيد.
              </p>
            )}
          </div>
        </div>
      </section>

      {!hidden && review.length > 0 && (
        <div className="space-y-2.5">
          {review.map((r: any, i: number) => {
            const ok = r.awarded_marks != null && Number(r.awarded_marks) >= Number(r.max_marks);
            const wait = r.grading_status === "needs_review";
            return (
              <article
                key={r.question_id}
                className="rounded-[20px] border border-border bg-card p-4 shadow-soft"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${
                      wait ? "bg-sky/15 text-sky" : ok ? "bg-success/12 text-success" : "bg-destructive/10 text-destructive"
                    }`}
                  >
                    {wait ? (
                      <Hourglass className="size-4" />
                    ) : ok ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <XCircle className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-muted-foreground">
                      سؤال {num(i + 1)} ·{" "}
                      {wait ? (
                        <>بيتصحح · {num(r.max_marks)} درجة</>
                      ) : (
                        <>
                          {num(r.awarded_marks ?? 0)} من {num(r.max_marks)}
                        </>
                      )}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[14.5px] font-bold leading-relaxed text-navy">
                      {r.question_text}
                    </p>
                    <p className="mt-2 text-[13px]">
                      إجابتك:{" "}
                      <span className="font-bold text-foreground">{r.response || "لم تجب"}</span>
                    </p>
                    {r.correct_answer && !ok && r.correct_answer !== "تصحيح يدوي" && (
                      <p className="mt-1 text-[13px] text-success">
                        الإجابة الصحيحة:{" "}
                        <span className="font-bold">{r.correct_answer}</span>
                      </p>
                    )}
                    {r.explanation && (
                      <p className="mt-2 rounded-xl bg-surface p-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                        {r.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
