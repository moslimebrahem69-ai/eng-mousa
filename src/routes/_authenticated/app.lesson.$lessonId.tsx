import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Target,
} from "lucide-react";
import { num, toArabicDigits } from "@/components/data-viz";
import { arabicText } from "@/lib/text";
import { LessonBody } from "@/components/lesson-body";
import { Button } from "@/components/ui/button";
import { Empty, Loading } from "@/components/brand";
import { Card, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { AsmLink } from "@/components/asm-link";
import { pageMetadata } from "@/lib/seo";
import { openStoredFile } from "@/lib/open-file";

export const Route = createFileRoute("/_authenticated/app/lesson/$lessonId")({
  head: () => ({ meta: pageMetadata("درس الكمبيوتر | Eng Mousa", "شرح الدرس وملفاته واختباراته على منصة م. موسى بخيت.", true) }),
  component: LessonPage,
});

function LessonPage() {
  const { lessonId } = Route.useParams();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["lesson", lessonId],
    queryFn: async () => {
      const { data: lesson } = await supabase
        .from("lessons")
        .select("*, units(id, title, term_id, academic_terms(name, grades(name)))")
        .eq("id", lessonId)
        .maybeSingle();
      if (!lesson) return null;
      const [res, siblings, asm, prog] = await Promise.all([
        supabase
          .from("learning_resources")
          .select("*")
          .eq("lesson_id", lessonId)
          .order("created_at"),
        supabase
          .from("lessons")
          .select("id, title, sort_order")
          .eq("unit_id", lesson.unit_id)
          .order("sort_order"),
        supabase.from("assessments").select("id, title").eq("lesson_id", lessonId),
        supabase
          .from("student_progress")
          .select("status")
          .eq("lesson_id", lessonId)
          .eq("student_id", me!.id)
          .maybeSingle(),
      ]);
      return {
        lesson,
        res: res.data ?? [],
        siblings: siblings.data ?? [],
        asm: asm.data ?? [],
        status: prog.data?.status,
      };
    },
    enabled: !!me,
  });

  // record "in progress" on open
  useEffect(() => {
    if (!me || me.isStaff || !q.data?.lesson || q.data.status) return;
    supabase
      .from("student_progress")
      .upsert(
        {
          student_id: me.id,
          lesson_id: lessonId,
          status: "in_progress",
          last_activity_at: new Date().toISOString(),
        },
        { onConflict: "student_id,lesson_id", ignoreDuplicates: true },
      )
      .then(({ error }) => {
        if (error) toast.error("تعذر تسجيل فتح الدرس. اعمل تحديث للصفحة وجرب تاني.");
      });
  }, [me, q.data, lessonId]);

  const complete = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("student_progress").upsert(
        {
          student_id: me!.id,
          lesson_id: lessonId,
          status: "completed",
          completed_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString(),
        },
        { onConflict: "student_id,lesson_id" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("برافو! خلصت الدرس.");
      qc.invalidateQueries({ queryKey: ["lesson", lessonId] });
      qc.invalidateQueries({ queryKey: ["student-dash"] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const openFile = async (path: string, download: boolean) => {
    try {
      await openStoredFile(path, { download, seconds: 600 });
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  if (q.isLoading) return <Loading />;
  if (!q.data) return <Empty title="الدرس مش متاح" hint="ممكن يكون لسه ما اتنشرش أو مش تبع صفك." />;
  const { lesson, res, siblings, asm, status } = q.data;
  const unit: any = lesson.units;
  const idx = siblings.findIndex((s) => s.id === lessonId);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const position = idx >= 0 ? idx + 1 : 1;

  return (
    <div className="space-y-4">
      <Link
        to="/app/term/$termId"
        params={{ termId: unit.term_id }}
        className="inline-flex items-center gap-1.5 rounded-lg py-1 text-[13px] font-bold text-primary"
      >
        <ArrowRight className="size-4" /> {arabicText(unit.title)}
      </Link>

      {/* lesson hero */}
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float md:p-7 animate-rise">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="chip border border-white/15 bg-white/10 text-[10.5px] font-bold text-white/80">
              {unit.academic_terms?.grades?.name}
            </span>
            <span className="chip border border-white/15 bg-white/10 text-[10.5px] font-bold text-white/80">
              {arabicText(unit.academic_terms?.name)}
            </span>
          </div>
          <h1 className="mt-3 text-[24px] font-bold leading-tight text-navy-foreground md:text-[32px]">
            {arabicText(lesson.title)}
          </h1>

          <div className="mt-5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-sun transition-[width] duration-700"
                style={{ width: `${Math.round((position / Math.max(siblings.length, 1)) * 100)}%` }}
              />
            </div>
            <span className="shrink-0 text-[11.5px] font-bold text-navy-foreground/70">
              الدرس {toArabicDigits(position)} من {toArabicDigits(siblings.length)}
            </span>
          </div>
        </div>
      </section>

      {lesson.description && (
        <section className="rounded-[22px] border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-2 flex items-center gap-2 text-[13px] font-bold text-primary-deep">
            <BookOpen className="size-4 text-primary" /> شرح الدرس
          </h2>
          <LessonBody text={lesson.description} />
        </section>
      )}

      {lesson.objectives && (
        <section className="rounded-[22px] border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-2 flex items-center gap-2 text-[13px] font-bold text-primary-deep">
            <Target className="size-4 text-primary" /> أهداف الدرس
          </h2>
          <p className="whitespace-pre-line text-[14px] leading-relaxed text-muted-foreground">
            {lesson.objectives}
          </p>
        </section>
      )}

      <section>
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold text-navy">ملفات الدرس</h2>
          {res.length > 0 && (
            <span className="text-[11.5px] font-semibold text-muted-foreground">
              {num(res.length)} ملف
            </span>
          )}
        </div>
        {res.length === 0 ? (
          <Empty title="مفيش ملفات للدرس ده لسه" icon={<FileText className="size-6" />} />
        ) : (
          <ul className="space-y-2.5">
            {res.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-3 rounded-[20px] border border-border bg-card p-3.5 shadow-soft"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-destructive/10 text-destructive">
                  <FileText className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-navy">{r.title}</p>
                  <p className="text-[11.5px] font-semibold text-muted-foreground">
                    PDF · {(r.file_size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button variant="outline" size="sm" className="rounded-lg" onClick={() => openFile(r.file_path, false)}>
                    <ExternalLink className="size-4" />
                  </Button>
                  {r.allow_download && (
                    <Button size="sm" className="rounded-lg" onClick={() => openFile(r.file_path, true)}>
                      <Download className="size-4" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {asm.length > 0 && (
        <section className="space-y-2">
          <h2 className="mb-1 text-[15px] font-bold text-navy">اختبر نفسك</h2>
          {asm.map((a) => (
            <AsmLink key={a.id} id={a.id} title={a.title} />
          ))}
        </section>
      )}

      {!me?.isStaff &&
        (status === "completed" ? (
          <div className="flex items-center justify-center gap-2 rounded-[20px] border border-success/20 bg-success/8 p-4 text-[14px] font-bold text-success animate-pop">
            <CheckCircle2 className="size-5" /> خلصت الدرس ده
          </div>
        ) : (
          <Button
            size="lg"
            variant="hero"
            className="h-13 w-full rounded-xl text-[15px]"
            onClick={() => complete.mutate()}
            disabled={complete.isPending}
          >
            <CheckCircle2 /> خلصت الدرس
          </Button>
        ))}

      <div className="flex justify-between gap-3 pt-1">
        {prev ? (
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/app/lesson/$lessonId" params={{ lessonId: prev.id }}>
              <ArrowRight /> السابق
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/app/lesson/$lessonId" params={{ lessonId: next.id }}>
              التالي <ArrowLeft />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
