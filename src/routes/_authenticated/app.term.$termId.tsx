import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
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
  return (
    <div>
      <Link
        to="/app"
        className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-primary"
      >
        <ArrowRight className="size-4" /> الرئيسية
      </Link>
      <PageTitle title={term?.name ?? "الترم"} sub={(term as any)?.grades?.name} />
      {asm.filter((a) => !a.unit_id).length > 0 && (
        <div className="mb-5 space-y-2">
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
        <div className="space-y-4">
          {units.map((u: any, i: number) => (
            <section
              key={u.id}
              className="rounded-3xl border bg-card p-5 shadow-soft animate-rise"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <h2 className="text-lg font-black text-navy">{u.title}</h2>
              {u.description && (
                <p className="mt-1 text-sm text-muted-foreground">{u.description}</p>
              )}
              <ul className="mt-4 space-y-2">
                {[...u.lessons]
                  .sort((a: any, b: any) => a.sort_order - b.sort_order)
                  .map((l: any) => (
                    <li key={l.id}>
                      <Link
                        to="/app/lesson/$lessonId"
                        params={{ lessonId: l.id }}
                        className="flex min-h-12 items-center gap-3 rounded-2xl bg-surface px-4 py-3 font-semibold transition hover:bg-accent"
                      >
                        {done.has(l.id) ? (
                          <CheckCircle2 className="size-5 text-success" />
                        ) : (
                          <PlayCircle className="size-5 text-primary" />
                        )}
                        <span className="flex-1">{l.title}</span>
                      </Link>
                    </li>
                  ))}
                {u.lessons.length === 0 && (
                  <li className="text-sm text-muted-foreground">
                    مفيش دروس منشورة في الوحدة دي لسه.
                  </li>
                )}
              </ul>
              {asm
                .filter((a) => a.unit_id === u.id)
                .map((a) => (
                  <div key={a.id} className="mt-3">
                    <AsmLink id={a.id} title={a.title} />
                  </div>
                ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

