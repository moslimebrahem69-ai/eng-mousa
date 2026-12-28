import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookCheck, ClipboardCheck, Percent } from "lucide-react";
import { Empty, ErrorState, Loading } from "@/components/brand";
import { fmtDate, num, pct, pctLabel } from "@/components/data-viz";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { percent } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/app/results")({
  head: () => ({ meta: pageMetadata("نتائج الطالب | Eng Mousa", "درجات الاختبارات المكتملة ومؤشرات التقدم الدراسي.", true) }),
  component: Results,
});

const STATUS: Record<string, string> = {
  in_progress: "جاري",
  submitted: "تم التسليم",
  expired: "انتهى الوقت",
};

function Results() {
  const { data: me } = useMe();
  const q = useQuery({
    queryKey: ["my-results", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const [att, prog] = await Promise.all([
        supabase
          .from("assessment_attempts")
          .select("*, assessments(title, passing_score)")
          .eq("student_id", me!.id)
          .order("started_at", { ascending: false }),
        supabase.from("student_progress").select("status").eq("student_id", me!.id),
      ]);
      return { att: att.data ?? [], prog: prog.data ?? [] };
    },
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  const { att, prog } = q.data;
  const graded = att.filter(
    (a) => a.status !== "in_progress" && a.grading_status !== "needs_review",
  );
  const avg = graded.length
    ? Math.round(graded.reduce((s, a) => s + percent(a.score, a.max_score), 0) / graded.length)
    : 0;
  return (
    <div>
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-rise">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative">
          <h1 className="text-[22px] font-bold leading-tight text-navy-foreground">
            نتايجي ومستوايا
          </h1>
          <p className="mt-1 text-[12.5px] font-semibold text-navy-foreground/70">
            كل محاولاتك ودرجاتك في مكان واحد.
          </p>
        </div>
      </section>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          {
            l: "دروس خلصتها",
            v: prog.filter((p) => p.status === "completed").length || "—",
            i: BookCheck,
          },
          {
            l: "اختبارات",
            v: att.filter((a) => a.status !== "in_progress").length || "—",
            i: ClipboardCheck,
          },
          { l: "متوسط درجاتك", v: graded.length ? pctLabel(avg) : "—", i: Percent },
        ].map((s) => (
          <Card key={s.l} className="p-4 text-center">
            <s.i className="mx-auto size-6 text-primary" />
            <p className="mt-2 text-[30px] font-bold leading-none text-navy">
              {typeof s.v === "number" ? num(s.v) : s.v}
            </p>
            <p className="text-xs font-bold text-muted-foreground">{s.l}</p>
          </Card>
        ))}
      </div>
      {att.length === 0 ? (
        <Empty title="لسه مفيش نتايج" hint="ادخل أي اختبار ونتيجتك هتظهر هنا." />
      ) : (
        <ul className="stagger space-y-2">
          {att.map((a: any) => (
            <li key={a.id}>
              {a.status === "in_progress" ? (
                <Link
                  to="/app/assessment/$assessmentId"
                  params={{ assessmentId: a.assessment_id }}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft"
                >
                  <Row a={a} />
                </Link>
              ) : (
                <Link
                  to="/app/attempt/$attemptId"
                  params={{ attemptId: a.id }}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft"
                >
                  <Row a={a} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Row({ a }: { a: any }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-navy">{a.assessments?.title}</p>
        <p className="text-xs text-muted-foreground">
          {STATUS[a.status]}
          {fmtDate(a.started_at ?? a.submitted_at) ? ` · ${fmtDate(a.started_at ?? a.submitted_at)}` : ""}
        </p>
      </div>
      <span className="font-black text-primary">
        {a.status === "in_progress"
          ? ""
          : a.grading_status === "needs_review"
            ? "قيد التصحيح"
            : pctLabel(percent(a.score, a.max_score))}
      </span>
      <ArrowLeft className="size-4 text-muted-foreground" />
    </>
  );
}

