/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpenCheck,
  CalendarDays,
  Megaphone,
  Trophy,
  BookOpen,
  FileText,
  Download,
  Award,
  Lock,
} from "lucide-react";
import { Empty, ErrorState, Loading } from "@/components/brand";
import { CountUp, ProgressRing, counted, fmtDate, pctLabel, toArabicDigits } from "@/components/data-viz";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { percent } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";
import { toast } from "sonner";
import { openBook } from "@/lib/books";
import { arabicText } from "@/lib/text";
import { errorMessage } from "@/lib/errors";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({
    meta: pageMetadata(
      "الرئيسية التعليمية | Eng Mousa",
      "لوحة الطالب والدروس والملفات والإعلانات والإنجازات.",
      true,
    ),
  }),
  component: Dashboard,
});

function SectionTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <h2 className="mb-2.5 mt-6 flex items-center gap-2 text-[15px] font-bold text-ink">
      {icon}
      {children}
    </h2>
  );
}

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
        supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(5),
        supabase
          .from("assessment_attempts")
          .select(
            "id, score, max_score, status, grading_status, started_at, submitted_at, assessments(title, passing_score)",
          )
          .eq("student_id", me!.id)
          .order("started_at", { ascending: false })
          .limit(5),
        supabase
          .from("student_progress")
          .select("lesson_id, status, last_activity_at, lessons(id, title)")
          .eq("student_id", me!.id)
          .order("last_activity_at", { ascending: false }),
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

  const studentBooks = books.filter((b: any) => {
    if (!me.gradeName) return false;
    return b.grade?.trim() === me.gradeName.trim();
  });

  const completed = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lesson_id));
  const lastLesson = progress.find((p) => p.status !== "completed") ?? progress[0];
  const submitted = attempts.filter((a) => a.status === "submitted");
  const totalLessons = terms.reduce(
    (n: number, t: any) => n + t.units.reduce((m: number, u: any) => m + u.lessons.length, 0),
    0,
  );
  const doneCount = completed.size;
  const overall = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;
  const avg = submitted.length
    ? Math.round(
        submitted.reduce((n: number, a: any) => n + percent(a.score, a.max_score), 0) / submitted.length,
      )
    : 0;

  const badges = [
    { label: "أول درس", on: doneCount >= 1 },
    { label: "أول اختبار", on: submitted.length >= 1 },
    { label: "تقدّم ممتاز", on: doneCount >= 5 },
    { label: "مراجعة ٩٠٪", on: submitted.some((a: any) => percent(a.score, a.max_score) >= 90) },
  ];

  const [topAnn, ...restAnn] = ann;

  if (!me.grade_id) {
    return (
      <div className="pb-2">
        <header className="animate-fade lg:hidden">
          <p className="text-[13px] text-muted-foreground">أهلاً بيك</p>
          <h1 className="mt-0.5 text-[22px] font-bold leading-tight tracking-tight text-ink md:text-[26px]">
            {me.full_name}
          </h1>
        </header>
        <section className="mt-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-[16px] font-bold text-ink">حسابك لسه مش مرتبط بصف</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            كلّم م. موسى وهو هيحدد صفك، وبعدها هتلاقي منهجك ودروسك ونتايجك هنا.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="pb-2">
      {/* greeting */}
      <header className="animate-fade lg:hidden">
        <p className="text-[13px] text-muted-foreground">أهلاً بيك</p>
        <h1 className="mt-0.5 text-[22px] font-bold leading-tight tracking-tight text-ink md:text-[26px]">
          {me.full_name}
        </h1>
        <span className="chip mt-2 border border-primary/15 bg-primary-soft text-[11px] font-bold text-primary-deep">
          {me.gradeName ? `${me.gradeName} · الترم الحالي` : "الترم الحالي"}
        </span>
      </header>

      {/* hero: progress ring, or a clear empty state when the grade has no content yet */}
      {totalLessons === 0 ? (
        <section className="mt-4 rounded-[26px] border border-border bg-card p-5 shadow-soft animate-rise">
          <h2 className="text-[16px] font-bold text-ink">المنهج لسه ما اتنشرش لصفك</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            المدرس لسه بيجهّز وحدات ودروس {me.gradeName ?? "صفك"}. أول ما تتنشر هتلاقيها هنا،
            وهنبلّغك بالإعلانات.
          </p>
        </section>
      ) : (
      <section className="relative mt-4 overflow-hidden rounded-[26px] bg-navy p-5 text-navy-foreground shadow-card animate-rise md:p-7">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.07]" aria-hidden />
        <div className="pointer-events-none absolute -left-10 -top-10 size-52 rounded-full bg-primary/25 blur-3xl" aria-hidden />
        <div className="relative flex items-center gap-4 md:gap-7">
          <ProgressRing
            value={overall}
            size={104}
            stroke={9}
            tone="sun"
            track="rgba(255,255,255,0.14)"
            className="shrink-0 md:hidden"
          >
            <span className="text-[22px] font-bold leading-none">
              <CountUp to={overall} suffix="٪" />
            </span>
          </ProgressRing>
          <ProgressRing
            value={overall}
            size={132}
            stroke={10}
            tone="sun"
            track="rgba(255,255,255,0.14)"
            className="hidden shrink-0 md:grid"
          >
            <span className="text-[28px] font-bold leading-none">
              <CountUp to={overall} suffix="٪" />
            </span>
          </ProgressRing>

          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-navy-foreground/60">تقدّمك في المنهج</p>
            <p className="mt-1 text-[17px] font-bold leading-snug md:text-xl">
              {doneCount === 0
                ? `لسه ما بدأتش · ${counted(totalLessons, { one: "درس", two: "درسين", few: "دروس", many: "درس" })}`
                : `خلّصت ${toArabicDigits(doneCount)} من ${toArabicDigits(totalLessons)} دروس`}
            </p>
            {lastLesson?.lessons && (
              <Link
                to="/app/lesson/$lessonId"
                params={{ lessonId: lastLesson.lesson_id }}
                className="press mt-3 flex max-w-full items-center gap-2 rounded-xl bg-sun px-3 py-2.5 text-sun-foreground"
              >
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold opacity-70">كمّل من آخر درس</span>
                  <span className="block line-clamp-2 text-[12.5px] font-bold leading-snug">
                    {(lastLesson.lessons as any).title}
                  </span>
                </span>
                <ArrowLeft className="ms-auto size-3.5 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </section>
      )}

      {/* stat tiles */}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="flex items-baseline gap-1.5 text-[34px] font-bold leading-none tracking-tight text-ink md:text-[40px]">
            <CountUp to={submitted?.length ?? 0} />
            {/* A lone ٠ is a dot; the unit makes the count read as a number. */}
            <span className="text-[13px] font-semibold text-muted-foreground">
              {counted(submitted?.length ?? 0, { one: "اختبار", two: "اختبار", few: "اختبارات", many: "اختبار", zero: "اختبار" })}
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] font-semibold text-muted-foreground">اختبارات اتعملت</p>
        </div>
        <div className="rounded-xl border border-primary/15 bg-primary-soft p-3.5">
          <div className="flex items-baseline gap-1.5 text-[34px] font-bold leading-none tracking-tight text-primary-deep md:text-[40px]">
            <CountUp to={avg} />
            <span className="text-[15px] font-semibold text-primary-deep/70">٪</span>
          </div>
          <p className="mt-1.5 text-[11.5px] font-semibold text-primary-deep/70">متوسط الدرجات</p>
        </div>
      </div>

      {/* announcements: newest first, rest compact */}
      {topAnn && (
        <>
          <SectionTitle icon={<Megaphone className="size-4 text-sun" />}>إعلانات</SectionTitle>
          <article className="rounded-2xl border border-border bg-card p-4 shadow-soft border-s-[3px] border-s-sun">
            <p className="text-[13.5px] font-bold text-ink">{topAnn.title}</p>
            <p className="mt-1 line-clamp-3 whitespace-pre-line text-[12.5px] leading-relaxed text-muted-foreground">
              {topAnn.body}
            </p>
          </article>
          {restAnn.length > 0 && (
            <ul className="stagger mt-2 overflow-hidden rounded-2xl border border-border bg-card">
              {restAnn.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start gap-2 border-b border-border/60 px-4 py-3 last:border-b-0"
                >
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-ink">{a.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-[11.5px] text-muted-foreground">{a.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* curriculum */}
      <SectionTitle icon={<CalendarDays className="size-4 text-primary" />}>المنهج والدروس</SectionTitle>
      {terms.length === 0 ? (
        <Empty title="مفيش ترمات متاحة لصفك لسه" hint="أول ما المدرس ينشر المحتوى هيظهر هنا." />
      ) : (
        <div className="stagger space-y-2">
          {terms.map((t: any) => {
            const lessonIds: string[] = t.units.flatMap((u: any) => u.lessons.map((l: any) => l.id));
            const done = lessonIds.filter((id) => completed.has(id)).length;
            const pct = lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0;
            return (
              <Link
                key={t.id}
                to="/app/term/$termId"
                params={{ termId: t.id }}
                className="press flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-soft transition-colors hover:border-primary/30"
              >
                <ProgressRing value={pct} size={48} stroke={5}>
                  <span className="text-[11px] font-bold text-ink">{pctLabel(pct)}</span>
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-ink">{t.name}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {toArabicDigits(t.units.length)} وحدة · {toArabicDigits(lessonIds.length)} درس
                  </p>
                </div>
                <ArrowLeft className="size-4 text-primary" />
              </Link>
            );
          })}
        </div>
      )}

      {/* books */}
      {studentBooks.length > 0 && (
        <>
          <SectionTitle icon={<BookOpen className="size-4 text-primary" />}>مذكرات وكتب الشرح</SectionTitle>
          <div className="grid grid-cols-2 gap-2.5">
            {studentBooks.slice(0, 2).map((b: any) => (
              <button
                type="button"
                key={b.id}
                onClick={async () => {
                  try {
                    await openBook(b, { download: true });
                  } catch (err) {
                    toast.error(errorMessage(err, "تعذر فتح الملف. جرّب تاني."));
                  }
                }}
                className="press flex flex-col gap-2 rounded-2xl border border-border bg-card p-3.5 text-start shadow-soft"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-destructive/8 text-danger-ink">
                  <FileText className="size-4" />
                </span>
                <span className="line-clamp-2 text-[12.5px] font-bold leading-snug text-ink">{arabicText(b.title)}</span>
                <span className="mt-auto flex items-center gap-1 text-[11px] font-bold text-primary">
                  <Download className="size-3.5" /> تحميل
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* results */}
      <SectionTitle icon={<BookOpenCheck className="size-4 text-primary" />}>آخر نتايجك</SectionTitle>
      {attempts.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-4 text-[13px] text-muted-foreground">
          لسه ما دخلتش أي اختبار.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-border bg-card">
          {attempts.map((a: any) => {
            const p = percent(a.score, a.max_score);
            const label =
              a.status === "in_progress"
                ? "جاري"
                : a.grading_status === "needs_review"
                  ? "في انتظار التصحيح"
                  : pctLabel(p);
            return (
              <li
                key={a.id}
                className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3 last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold text-ink">
                    {arabicText(a.assessments?.title) || "اختبار"}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {fmtDate(a.submitted_at || a.started_at)}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11.5px] font-bold ${
                    a.status === "in_progress" || a.grading_status === "needs_review"
                      ? "bg-muted text-muted-foreground"
                      : p >= 50
                        ? "bg-primary-soft text-primary-deep"
                        : "bg-destructive/10 text-danger-ink"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {/* badges */}
      <SectionTitle icon={<Trophy className="size-4 text-sun" />}>إنجازاتك</SectionTitle>
      <div className="flex flex-wrap gap-2">
        {badges.map((b) => (
          <span
            key={b.label}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11.5px] font-bold ${
              b.on ? "bg-sun text-sun-foreground" : "bg-surface-2 text-muted-foreground"
            }`}
          >
            {b.on ? <Award className="size-3.5" /> : <Lock className="size-3.5" />} {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
