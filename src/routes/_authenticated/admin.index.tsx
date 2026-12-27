import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ClipboardList, FileText, Users, TrendingUp } from "lucide-react";
import { ErrorState, Loading, PageTitle } from "@/components/brand";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { percent, shortName } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";
import { arPlural, num, pct } from "@/components/data-viz";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: pageMetadata("ملخص الإدارة | Eng Mousa", "أعداد الطلاب والدروس والملفات والاختبارات والتسليمات الفعلية.", true) }),
  component: Overview,
});

function Overview() {
  const q = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const c = (t: any, f?: (x: any) => any) => {
        let qq: any = supabase.from(t).select("*", { count: "exact", head: true });
        if (f) qq = f(qq);
        return qq.then((r: any) => r.count ?? 0);
      };
      const [students, lessons, resources, asm, grades, studentRows, recent] = await Promise.all([
        c("profiles", (x) => x.eq("status", "active").not("grade_id", "is", null)),
        c("lessons", (x) => x.eq("is_published", true)),
        c("learning_resources"),
        c("assessments", (x) => x.eq("is_published", true)),
        supabase.from("grades").select("id, name").order("sort_order"),
        supabase.from("profiles").select("grade_id").not("grade_id", "is", null),
        supabase
          .from("assessment_attempts")
          .select(
            "id, score, max_score, submitted_at, grading_status, profiles(full_name), assessments(title)",
          )
          .eq("status", "submitted")
          .order("submitted_at", { ascending: false })
          .limit(8),
      ]);
      return {
        students,
        lessons,
        resources,
        asm,
        grades: grades.data ?? [],
        studentRows: studentRows.data ?? [],
        recent: recent.data ?? [],
      };
    },
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  const d = q.data;
  const max = Math.max(
    1,
    ...d.grades.map((g) => d.studentRows.filter((s) => s.grade_id === g.id).length),
  );
  const totalStudents = d.studentRows.length;
  return (
    <div className="space-y-4">
      {/* hero */}
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-rise">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative flex items-end justify-between gap-4">
          <div>
            <p className="text-[11.5px] font-semibold text-navy-foreground/60">لوحة المدرس</p>
            <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-navy-foreground">
              نظرة عامة
            </h1>
            <p className="mt-1 text-[12px] font-semibold text-navy-foreground/70">
              {num(d.students)} {arPlural(d.students, { one: "طالب نشط", two: "طالبان نشطان", few: "طلاب نشطين", many: "طالب نشط" })} · {num(d.lessons)} {arPlural(d.lessons, { one: "درس منشور", two: "درسان منشوران", few: "دروس منشورة", many: "درس منشور" })}
            </p>
          </div>
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-sun">
            <TrendingUp className="size-6" />
          </span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { l: "طلاب نشطين", v: d.students, i: Users, tone: "bg-primary-soft text-primary-deep" },
          { l: "دروس منشورة", v: d.lessons, i: BookOpen, tone: "bg-sun/20 text-sun-foreground" },
          { l: "ملفات PDF", v: d.resources, i: FileText, tone: "bg-destructive/10 text-destructive" },
          { l: "اختبارات منشورة", v: d.asm, i: ClipboardList, tone: "bg-surface-2 text-navy" },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-[22px] border border-border bg-card p-4 shadow-soft"
          >
            <span className={`grid size-9 place-items-center rounded-xl ${s.tone}`}>
              <s.i className="size-[18px]" />
            </span>
            <p className="mt-2.5 text-[34px] font-bold leading-none tracking-tight text-navy">
              {num(s.v)}
            </p>
            <p className="mt-1.5 text-[11.5px] font-semibold text-muted-foreground">{s.l}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-[22px] border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 text-[15px] font-bold text-navy">الطلاب حسب الصف</h2>
          {totalStudents === 0 ? (
            <p className="rounded-xl bg-surface p-3 text-center text-[12.5px] font-semibold text-muted-foreground">
              مفيش طلاب مسجلين على صفوف لسه.
            </p>
          ) : (
          <ul className="space-y-3">
            {d.grades.map((g) => {
              const n = d.studentRows.filter((s) => s.grade_id === g.id).length;
              return (
                <li key={g.id}>
                  <div className="mb-1.5 flex justify-between text-[12.5px] font-semibold">
                    <span className="text-foreground">{g.name}</span>
                    <span className="text-muted-foreground">
                      {num(n)} من {num(totalStudents)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(n / max) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          )}
        </section>

        <section className="rounded-[22px] border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-2 text-[15px] font-bold text-navy">أحدث التسليمات</h2>
          {d.recent.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">مفيش تسليمات لسه.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {d.recent.map((r: any) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 text-[12.5px]">
                    <span className="font-bold text-navy">{shortName(r.profiles?.full_name)}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">
                      {r.assessments?.title}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-lg px-2 py-1 text-[11.5px] font-bold ${
                      r.grading_status === "needs_review"
                        ? "bg-sun/20 text-sun-foreground"
                        : "bg-primary-soft text-primary-deep"
                    }`}
                  >
                    {r.grading_status === "needs_review"
                      ? "يحتاج تصحيح"
                      : `${pct(percent(r.score, r.max_score))}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
