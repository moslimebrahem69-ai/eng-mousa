import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Award, BookOpenCheck, CalendarDays, Megaphone, Trophy } from "lucide-react";
import { Empty, Loading } from "@/components/brand";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { percent } from "@/lib/identity";

export const Route = createFileRoute("/_authenticated/app/")({ component: Dashboard });

function Dashboard() {
  const { data: me } = useMe();
  const q = useQuery({
    queryKey: ["student-dash", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const [terms, ann, attempts, progress] = await Promise.all([
        supabase
          .from("academic_terms")
          .select("id, name, term_number, units(id, lessons(id))")
          .eq("grade_id", me!.grade_id ?? -1)
          .order("sort_order"),
        supabase
          .from("announcements")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("assessment_attempts")
          .select(
            "id, score, max_score, status, grading_status, submitted_at, assessments(title, passing_score)",
          )
          .eq("student_id", me!.id)
          .order("started_at", { ascending: false })
          .limit(5),
        supabase
          .from("student_progress")
          .select("lesson_id, status, last_activity_at, lessons(id, title)")
          .eq("student_id", me!.id)
          .order("last_activity_at", { ascending: false }),
      ]);
      return {
        terms: terms.data ?? [],
        ann: ann.data ?? [],
        attempts: attempts.data ?? [],
        progress: progress.data ?? [],
      };
    },
  });
  if (!me) return null;
  if (q.isLoading || !q.data) return <Loading />;
  const { terms, ann, attempts, progress } = q.data;
  const completed = new Set(
    progress.filter((p) => p.status === "completed").map((p) => p.lesson_id),
  );
  const lastLesson = progress.find((p) => p.status !== "completed") ?? progress[0];
  const submitted = attempts.filter((a) => a.status === "submitted");
  const badges = [
    { label: "أول درس", on: completed.size >= 1 },
    { label: "أول اختبار", on: submitted.length >= 1 },
    { label: "تقدّم ممتاز", on: completed.size >= 5 },
    { label: "متميز في المراجعة", on: submitted.some((a) => percent(a.score, a.max_score) >= 90) },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-hero p-6 text-navy-foreground animate-rise md:p-8">
        <div className="absolute inset-0 dot-grid opacity-20" />
        <div className="relative">
          <p className="text-navy-foreground/75">أهلاً يا بطل 👋</p>
          <h1 className="mt-1 text-2xl font-black md:text-3xl">{me.full_name}</h1>
          <p className="mt-2 inline-flex rounded-full bg-navy-foreground/10 px-3 py-1 text-sm font-bold">
            {me.gradeName ?? "لم يتم تحديد الصف"} · كمبيوتر وتكنولوجيا المعلومات
          </p>
          {lastLesson?.lessons && (
            <Link
              to="/app/lesson/$lessonId"
              params={{ lessonId: lastLesson.lesson_id }}
              className="mt-5 flex items-center justify-between rounded-2xl bg-card p-4 text-foreground shadow-lift"
            >
              <span>
                <span className="block text-xs font-bold text-muted-foreground">
                  كمّل من آخر درس
                </span>
                <span className="font-black text-navy">{(lastLesson.lessons as any).title}</span>
              </span>
              <ArrowLeft className="text-primary" />
            </Link>
          )}
        </div>
      </section>

      {ann.length > 0 && (
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-black text-navy">
            <Megaphone className="size-5 text-sun" /> إعلانات
          </h2>
          <ul className="space-y-3">
            {ann.map((a) => (
              <li key={a.id} className="rounded-2xl bg-surface p-4">
                <p className="font-bold text-navy">{a.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{a.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-black text-navy">
          <CalendarDays className="size-5 text-primary" /> اختار الترم
        </h2>
        {terms.length === 0 ? (
          <Empty title="مفيش ترمات متاحة لصفك لسه" hint="أول ما المدرس ينشر المحتوى هيظهر هنا." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {terms.map((t: any) => {
              const lessonIds: string[] = t.units.flatMap((u: any) =>
                u.lessons.map((l: any) => l.id),
              );
              const done = lessonIds.filter((id) => completed.has(id)).length;
              const pct = lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0;
              return (
                <Link
                  key={t.id}
                  to="/app/term/$termId"
                  params={{ termId: t.id }}
                  className="group rounded-3xl border bg-card p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black text-navy">{t.name}</span>
                    <ArrowLeft className="text-primary transition group-hover:-translate-x-1" />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t.units.length} وحدة · {lessonIds.length} درس
                  </p>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand-gradient transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-muted-foreground">
                    خلصت {done} من {lessonIds.length} ({pct}%)
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-black text-navy">
            <BookOpenCheck className="size-5 text-primary" /> آخر نتايجك
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-muted-foreground">لسه ما دخلتش أي اختبار.</p>
          ) : (
            <ul className="divide-y">
              {attempts.map((a: any) => (
                <li key={a.id} className="flex items-center justify-between py-2.5">
                  <span className="font-semibold">{a.assessments?.title}</span>
                  <span className="text-sm font-black text-primary">
                    {a.status === "in_progress"
                      ? "جاري"
                      : a.grading_status === "needs_review"
                        ? "في انتظار التصحيح"
                        : `${percent(a.score, a.max_score)}%`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-black text-navy">
            <Trophy className="size-5 text-sun" /> إنجازاتك
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {badges.map((b) => (
              <div
                key={b.label}
                className={`flex items-center gap-2 rounded-2xl p-3 text-sm font-bold ${b.on ? "bg-sun/20 text-navy" : "bg-muted text-muted-foreground opacity-60"}`}
              >
                <Award className="size-5" /> {b.label}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
