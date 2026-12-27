import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ClipboardList, FileText, Users } from "lucide-react";
import { ErrorState, Loading, PageTitle } from "@/components/brand";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { percent, shortName } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";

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
  return (
    <div>
      <PageTitle title="نظرة عامة" sub="ملخص سريع لحالة المنصة." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "طلاب نشطين", v: d.students, i: Users },
          { l: "دروس منشورة", v: d.lessons, i: BookOpen },
          { l: "ملفات PDF", v: d.resources, i: FileText },
          { l: "اختبارات منشورة", v: d.asm, i: ClipboardList },
        ].map((s) => (
          <Card key={s.l}>
            <s.i className="size-6 text-primary" />
            <p className="mt-3 text-3xl font-black text-navy">{s.v}</p>
            <p className="text-sm font-bold text-muted-foreground">{s.l}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-black text-navy">الطلاب حسب الصف</h2>
          <ul className="space-y-3">
            {d.grades.map((g) => {
              const n = d.studentRows.filter((s) => s.grade_id === g.id).length;
              return (
                <li key={g.id}>
                  <div className="mb-1 flex justify-between text-sm font-semibold">
                    <span>{g.name}</span>
                    <span>{n}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(n / max) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-black text-navy">أحدث التسليمات</h2>
          {d.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">مفيش تسليمات لسه.</p>
          ) : (
            <ul className="divide-y">
              {d.recent.map((r: any) => (
                <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    <span className="font-bold">{shortName(r.profiles?.full_name)}</span> ·{" "}
                    {r.assessments?.title}
                  </span>
                  <span className="font-black text-primary">
                    {r.grading_status === "needs_review"
                      ? "يحتاج تصحيح"
                      : `${percent(r.score, r.max_score)}%`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

