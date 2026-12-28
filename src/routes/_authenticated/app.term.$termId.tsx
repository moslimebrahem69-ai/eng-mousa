import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { ProgressRing, pct, toArabicDigits } from "@/components/data-viz";
import { arabicText } from "@/lib/text";
import { Empty, ErrorState, Loading, PageTitle } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { AsmLink } from "@/components/asm-link";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/app/term/$termId")({
  head: () => ({ meta: pageMetadata("محتوى الترم | Eng Mousa", "الوحدات والدروس والاختبارات المنشورة للترم الدراسي.", true) }),
  component: TermPage,
});

function TermPage() {
  const { termId } = Route.useParams();
  const { data: me } = useMe();
  const q = useQuery({
    queryKey: ["term", termId],
    queryFn: async () => {
      const [t, units, asm, prog] = await Promise.all([
        supabase.from("academic_terms").select("name, grades(name)").eq("id", termId).maybeSingle(),
        supabase
          .from("units")
          .select("id, title, description, lessons(id, title, sort_order)")
          .eq("term_id", termId)
          .order("sort_order"),
        supabase
          .from("assessments")
          .select("id, title, assessment_type, unit_id, term_id")
          .or(`term_id.eq.${termId}`),
        supabase.from("student_progress").select("lesson_id, status").eq("student_id", me!.id),
      ]);
      return { term: t.data, units: units.data ?? [], asm: asm.data ?? [], prog: prog.data ?? [] };
    },
    enabled: !!me,
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  const { term, units, asm, prog } = q.data;
  const done = new Set(prog.filter((p) => p.status === "completed").map((p) => p.lesson_id));
  const allLessons = units.flatMap((u: any) => u.lessons ?? []);
  const totalLessons = allLessons.length;
  const doneCount = allLessons.filter((l: any) => done.has(l.id)).length;
  const overall = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;

  return (
    <div className="space-y-4">
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 rounded-lg py-1 text-[13px] font-bold text-primary"
      >
        <ArrowRight className="size-4" /> الرئيسية
      </Link>

      {/* term hero */}
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-rise">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative flex items-center gap-4">
          <ProgressRing value={overall} size={104} stroke={9} track="rgba(255,255,255,0.14)">
            <span className="text-[19px] font-bold text-navy-foreground">
              {overall === 0 ? "—" : pct(overall)}
            </span>
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-navy-foreground/60">
              {(term as any)?.grades?.name}
            </p>
            <h1 className="mt-0.5 text-[22px] font-bold leading-tight text-navy-foreground">
              {arabicText(term?.name) || "الترم"}
            </h1>
            <p className="mt-1 text-[12px] font-semibold text-navy-foreground/70">
              {totalLessons === 0
                ? "المحتوى لسه ما اتنشرش للترم ده"
                : doneCount === 0
                  ? `لسه ما بدأتش · ${toArabicDigits(totalLessons)} درس · ${toArabicDigits(units.length)} وحدات`
                  : `خلّصت ${toArabicDigits(doneCount)} من ${toArabicDigits(totalLessons)} درس · ${toArabicDigits(units.length)} وحدات`}
            </p>
          </div>
        </div>
      </section>

      {asm.filter((a) => !a.unit_id).length > 0 && (
        <div className="space-y-2">
          <h2 className="text-[15px] font-bold text-navy">اختبارات الترم</h2>
          {asm
            .filter((a) => !a.unit_id)
            .map((a) => (
              <AsmLink key={a.id} id={a.id} title={a.title} />
            ))}
        </div>
      )}

      {units.length === 0 ? (
        <Empty title="المحتوى لسه ما اتنشرش" hint="المدرس هيضيف الوحدات والدروس قريب." />
      ) : (
        <div className="stagger space-y-3">
          {units.map((u: any, i: number) => {
            const lessons = [...u.lessons].sort((a: any, b: any) => a.sort_order - b.sort_order);
            const uDone = lessons.filter((l: any) => done.has(l.id)).length;
            return (
              <section
                key={u.id}
                className="overflow-hidden rounded-[22px] border border-border bg-card shadow-soft animate-rise"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex items-start gap-3 border-b border-border/70 px-4 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-[13px] font-bold text-primary-deep">
                    {toArabicDigits(i + 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15px] font-bold leading-snug text-navy">{arabicText(u.title)}</h2>
                    {u.description && (
                      <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                        {u.description}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 self-center text-[11px] font-bold text-muted-foreground">
                    <span className="whitespace-nowrap">{uDone === 0 ? "—" : toArabicDigits(uDone)} من {toArabicDigits(lessons.length)}</span>
                  </span>
                </div>

                <ul className="divide-y divide-border/60">
                  {lessons.map((l: any) => (
                    <li key={l.id}>
                      <Link
                        to="/app/lesson/$lessonId"
                        params={{ lessonId: l.id }}
                        className="press flex min-h-12 items-center gap-3 px-4 py-3 transition-colors active:bg-surface"
                      >
                        {done.has(l.id) ? (
                          <CheckCircle2 className="size-[18px] shrink-0 text-success" />
                        ) : (
                          <PlayCircle className="size-[18px] shrink-0 text-primary/70" />
                        )}
                        <span className="flex-1 text-[13.5px] font-semibold text-foreground">
                          {arabicText(l.title)}
                        </span>
                        <ArrowLeft className="size-4 shrink-0 text-muted-foreground/60" />
                      </Link>
                    </li>
                  ))}
                  {lessons.length === 0 && (
                    <li className="px-4 py-3 text-[12.5px] text-muted-foreground">
                      مفيش دروس منشورة في الوحدة دي لسه.
                    </li>
                  )}
                </ul>

                {asm.filter((a) => a.unit_id === u.id).length > 0 && (
                  <div className="space-y-2 border-t border-border/70 bg-surface/50 p-3">
                    {asm
                      .filter((a) => a.unit_id === u.id)
                      .map((a) => (
                        <AsmLink key={a.id} id={a.id} title={a.title} />
                      ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
