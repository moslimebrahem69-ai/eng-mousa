import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, ClipboardList, FileText, Megaphone, Users } from "lucide-react";
import { ErrorState, Loading } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { AdminHeader, EmptyRow, Num, Panel, Row, Stat } from "@/components/admin/kit";
import { supabase } from "@/integrations/supabase/client";
import { percent, shortName } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";
import { counted, fmtDate, num, pct, pctLabel } from "@/components/data-viz";
import { arabicText } from "@/lib/text";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: pageMetadata("نظرة عامة | Eng Mousa", "أعداد الطلاب والدروس والملفات والاختبارات وأحدث التسليمات.", true) }),
  component: Overview,
});

type OverviewData = {
  students: number;
  lessons: number;
  resources: number;
  asm: number;
  grades: { id: number; name: string }[];
  studentRows: { grade_id: number | null }[];
  recent: any[];
  review: any[];
  anns: { id: string; title: string; body: string | null; created_at: string }[];
};

function Overview() {
  const q = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async (): Promise<OverviewData> => {
      const c = (t: any, f?: (x: any) => any) => {
        let qq: any = supabase.from(t).select("*", { count: "exact", head: true });
        if (f) qq = f(qq);
        return qq.then((r: any) => r.count ?? 0);
      };
      const [students, lessons, resources, asm, grades, studentRows, recent, review, anns] = await Promise.all([
        c("profiles", (x) => x.eq("status", "active").not("grade_id", "is", null)),
        c("lessons", (x) => x.eq("is_published", true)),
        c("books"),
        c("assessments", (x) => x.eq("is_published", true)),
        supabase.from("grades").select("id, name").order("sort_order"),
        supabase.from("profiles").select("grade_id").not("grade_id", "is", null),
        supabase
          .from("assessment_attempts")
          .select("id, status, score, max_score, submitted_at, grading_status, profiles(full_name), assessments(title)")
          .eq("status", "submitted")
          .order("submitted_at", { ascending: false })
          .limit(6),
        supabase
          .from("assessment_attempts")
          .select("id, submitted_at, profiles(full_name), assessments(title)")
          .eq("grading_status", "needs_review")
          .order("submitted_at", { ascending: false })
          .limit(4),
        supabase
          .from("announcements")
          .select("id, title, body, created_at")
          .order("created_at", { ascending: false })
          .limit(3),
      ]);
      return {
        students,
        lessons,
        resources,
        asm,
        grades: grades.data ?? [],
        studentRows: studentRows.data ?? [],
        recent: recent.data ?? [],
        review: review.data ?? [],
        anns: anns.data ?? [],
      };
    },
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  return <OverviewView data={q.data} />;
}

export function OverviewView({ data: d }: { data: OverviewData }) {
  const totalStudents = d.studentRows.length;
  const max = Math.max(1, ...d.grades.map((g) => d.studentRows.filter((s) => s.grade_id === g.id).length));

  return (
    <div className="space-y-2.5">
      <AdminHeader
        title="نظرة عامة"
        sub={`${counted(d.students, { one: "طالب نشط واحد", two: "طالبان نشطان", few: "طلاب نشطين", many: "طالب نشط", zero: "مفيش طلاب نشطين" })} · ${counted(d.lessons, { one: "درس منشور واحد", two: "درسان منشوران", few: "دروس منشورة", many: "درس منشور", zero: "مفيش دروس منشورة" })}`}
        actions={
          <Button asChild size="sm" variant="outline" className="h-9 rounded-lg text-[12px] font-bold">
            <Link to="/admin/students">
              <Users className="size-4" /> الطلاب
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="طلاب نشطين" value={d.students} icon={<Users className="size-4" />} />
        <Stat label="دروس منشورة" value={d.lessons} icon={<BookOpen className="size-4" />} tone="bg-sun/25 text-sun-ink" />
        <Stat label="كتب ومذكرات" value={d.resources} icon={<FileText className="size-4" />} tone="bg-destructive/10 text-danger-ink" />
        <Stat label="اختبارات منشورة" value={d.asm} icon={<ClipboardList className="size-4" />} tone="bg-surface-2 text-ink" />
      </div>

      <div className="grid gap-2.5 lg:grid-cols-2">
        <Panel title="الطلاب حسب الصف">
          {totalStudents === 0 ? (
            <EmptyRow title="مفيش طلاب على صفوف لسه" hint="أول ما تضيف طالب بصف، هتلاقي التوزيع هنا." icon={<Users className="size-4" />} />
          ) : (
            <ul>
              {d.grades.map((g) => {
                const n = d.studentRows.filter((s) => s.grade_id === g.id).length;
                return (
                  <li key={g.id} className="border-b border-border/60 px-3.5 py-2.5 last:border-0">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="truncate text-[12.5px] font-bold text-ink">{g.name}</span>
                      <span className="shrink-0 text-[11.5px] font-semibold text-muted-foreground">
                        <Num>{n === 0 ? "—" : num(n)}</Num> من <Num>{num(totalStudents)}</Num>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${(n / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="أحدث التسليمات" action={<span className="text-[11px] font-semibold text-muted-foreground">آخر ٦</span>}>
          {d.recent.length === 0 ? (
            <EmptyRow
              title="مفيش تسليمات لسه"
              hint="لما طالب يسلّم اختبار، هيظهر هنا بنتيجته أو بحالة «يحتاج تصحيح»."
              icon={<ClipboardList className="size-4" />}
            />
          ) : (
            <ul>
              {d.recent.map((r) => (
                <Row key={r.id}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-ink">{r.profiles?.full_name || "—"}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{r.assessments?.title}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-1 text-[11px] font-bold ${
                      r.grading_status === "needs_review" ? "bg-sun/25 text-sun-ink" : "bg-primary-soft text-primary-deep"
                    }`}
                  >
                    {r.status !== "submitted"
                      ? "لم يُسلَّم"
                      : r.grading_status === "needs_review"
                        ? "يحتاج تصحيح"
                        : <Num>{pctLabel(percent(r.score, r.max_score))}</Num>}
                  </span>
                </Row>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-2.5 lg:grid-cols-2">
        <Panel title="محتاجين تصحيح" action={<span className="text-[11px] font-semibold text-muted-foreground"><Num>{num(d.review.length)}</Num></span>}>
          {d.review.length === 0 ? (
            <EmptyRow title="مفيش حاجة محتاجة تصحيح" hint="الأسئلة المقالية والإجابات القصيرة بتظهر هنا لما تحتاج مراجعة." icon={<CheckCircle2 className="size-4" />} />
          ) : (
            <ul>
              {d.review.map((r) => (
                <Row key={r.id}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-ink">{r.profiles?.full_name || "—"}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{r.assessments?.title}</span>
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold text-muted-foreground">
                    <Num>{fmtDate(r.submitted_at)}</Num>
                  </span>
                </Row>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="آخر الإعلانات" action={<Link to="/admin/announcements" className="-my-1 inline-flex min-h-9 items-center px-1.5 text-[11px] font-bold text-primary">الكل</Link>}>
          {d.anns.length === 0 ? (
            <EmptyRow title="مفيش إعلانات" hint="اكتب أول إعلان للطلاب من صفحة الإعلانات." icon={<Megaphone className="size-4" />} />
          ) : (
            <ul>
              {d.anns.map((a) => (
                <Row key={a.id}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-ink">{arabicText(a.title)}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{arabicText(a.body)}</span>
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold text-muted-foreground">
                    <Num>{fmtDate(a.created_at)}</Num>
                  </span>
                </Row>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
