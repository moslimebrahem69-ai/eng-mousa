/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  CalendarDays,
  Megaphone,
  Trophy,
  Library,
  FileText,
  Download,
} from "lucide-react";
import { Empty, ErrorState, Loading } from "@/components/brand";
import { Card } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { percent } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";
import { toast } from "sonner";
import { openStoredFile } from "@/lib/open-file";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({ meta: pageMetadata("الرئيسية التعليمية | Eng Mousa", "لوحة الطالب والدروس والملفات والإعلانات والإنجازات.", true) }),
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMe();

  const q = useQuery({
    queryKey: ["student-dash", me?.id, me?.gradeName],
    enabled: !!me,
    queryFn: async () => {
      const [terms, ann, attempts, progress, books] = await Promise.all([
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
        // جلب كل الكتب عشان نفلترها بذكاء حسب اسم الصف مطابقاً للوحة الأدمن
        (supabase as any).from("books").select("*").order("created_at", { ascending: false }),
      ]);

      return {
        terms: terms.data ?? [],
        ann: ann.data ?? [],
        attempts: attempts.data ?? [],
        progress: progress.data ?? [],
        books: books.data ?? [],
      };
    },
  });

  if (!me) return <Loading />;
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;

  const { terms, ann, attempts, progress, books } = q.data;

  // فلترة ذكية مطابقة 100% لمدخلات صفحة الأدمن (grade)
  const studentBooks = books.filter((b: any) => {
    if (!me.gradeName) return false;
    // مقارنة مرنة تتجاهل المسافات الزائدة
    return b.grade?.trim() === me.gradeName.trim();
  });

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
      {/* بانر الترحيب */}
      <section className="relative overflow-hidden rounded-xl bg-navy p-5 text-navy-foreground animate-rise md:p-8">
        <div className="absolute inset-0 dot-grid opacity-20" />
        <div className="relative">
          <p className="text-navy-foreground/80 font-medium">أهلاً يا بطل 👋</p>
          <h1 className="mt-1 text-xl font-black md:text-3xl">{me.full_name}</h1>
          <p className="mt-2 inline-flex rounded-full border border-sidebar-border bg-sidebar-accent px-3 py-1 text-sm font-bold">
            {me.gradeName ?? "لم يتم تحديد الصف"} · كمبيوتر وتكنولوجيا المعلومات
          </p>

          {lastLesson?.lessons && (
            <Link
              to="/app/lesson/$lessonId"
              params={{ lessonId: lastLesson.lesson_id }}
              className="press mt-5 flex max-w-lg items-center justify-between rounded-lg border border-sidebar-border bg-sidebar-accent p-4 text-navy-foreground transition-colors hover:bg-sidebar-accent/80"
            >
              <span>
                <span className="mb-1 block text-xs font-bold text-navy-foreground/70">
                  كمّل من آخر درس وقفت عنده
                </span>
                <span className="font-black text-lg">{(lastLesson.lessons as any).title}</span>
              </span>
              <ArrowLeft className="text-navy-foreground" />
            </Link>
          )}
        </div>
      </section>

      {/* الإعلانات */}
      {ann.length > 0 && (
        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-navy">
            <Megaphone className="size-6 text-sun" /> الإعلانات
          </h2>
          <ul className="space-y-3">
            {ann.map((a) => (
              <li key={a.id} className="rounded-2xl bg-surface p-4">
                <p className="font-bold text-navy text-lg">{a.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{a.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* الكتب والمذكرات الخاصة بصف الطالب فقط */}
      {studentBooks.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-navy">
            <Library className="size-6 text-primary" /> مذكرات وكتب الشرح
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {studentBooks.map((b: any) => (
              <button
                type="button"
                key={b.id}
                onClick={async () => {
                  try {
                    await openStoredFile(b.file_path, { download: true, seconds: 600 });
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "تعذر فتح الملف");
                  }
                }}
                className="group press flex flex-col justify-between rounded-3xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift md:p-5"
              >
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground md:size-14">
                      <FileText className="size-5 md:size-7" />
                    </div>
                    <div className="min-w-0">
                      <span className="inline-block rounded-md bg-accent px-2 py-0.5 text-[10px] font-semibold text-foreground mb-1">
                        {b.term}
                      </span>
                      <h3 className="font-black text-navy line-clamp-2 leading-tight text-sm md:text-base">
                        {b.title}
                      </h3>
                    </div>
                  </div>
                  {b.subtitle && (
                    <p className="text-xs font-medium text-muted-foreground line-clamp-2 mt-1">
                      {b.subtitle}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary/5 py-2.5 text-xs font-bold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground md:text-sm">
                  <Download className="size-4" /> تحميل
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* المنهج والدروس */}
      <section>
        <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-navy">
          <CalendarDays className="size-6 text-primary" /> المنهج والدروس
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
                  className="group press rounded-3xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black text-navy">{t.name}</span>
                    <ArrowLeft className="text-primary transition group-hover:-translate-x-1" />
                  </div>
                  <p className="mt-1 text-sm font-medium text-muted-foreground">
                    {t.units.length} وحدة · {lessonIds.length} درس
                  </p>
                  <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand-gradient transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs font-bold text-muted-foreground flex justify-between">
                    <span>
                      خلصت {done} من {lessonIds.length}
                    </span>
                    <span>{pct}%</span>
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* النتائج والإنجازات */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-navy">
            <BookOpenCheck className="size-6 text-primary" /> آخر نتايجك
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-muted-foreground">لسه ما دخلتش أي اختبار.</p>
          ) : (
            <ul className="divide-y divide-border/50">
              {attempts.map((a: any) => (
                <li key={a.id} className="flex items-center justify-between py-3">
                  <span className="font-bold text-navy">{a.assessments?.title}</span>
                  <span className="text-sm font-black text-primary bg-primary/10 px-3 py-1 rounded-lg">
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
          <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-navy">
            <Trophy className="size-6 text-sun" /> إنجازاتك
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {badges.map((b) => (
              <div
                key={b.label}
                className={`flex items-center gap-2 rounded-2xl p-4 text-sm font-bold transition-all ${
                  b.on
                    ? "bg-sun/10 text-navy border border-sun/20"
                    : "bg-muted text-muted-foreground opacity-60"
                }`}
              >
                <Award className={`size-6 ${b.on ? "text-sun" : ""}`} /> {b.label}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

