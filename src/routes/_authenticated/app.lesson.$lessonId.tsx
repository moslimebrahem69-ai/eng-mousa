import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Target,
} from "lucide-react";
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
      toast.success("برافو! خلصت الدرس 🎉");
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

  return (
    <div className="space-y-5">
      <Link
        to="/app/term/$termId"
        params={{ termId: unit.term_id }}
        className="inline-flex items-center gap-1 text-sm font-bold text-primary"
      >
        <ArrowRight className="size-4" /> {unit.title}
      </Link>
      <div className="animate-rise">
        <p className="text-sm font-bold text-muted-foreground">
          {unit.academic_terms?.grades?.name} · {unit.academic_terms?.name}
        </p>
        <h1 className="mt-1 text-2xl font-black text-navy md:text-3xl">{lesson.title}</h1>
        {lesson.description && (
          <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">
            {lesson.description}
          </p>
        )}
      </div>
      {lesson.objectives && (
        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-black text-navy">
            <Target className="size-5 text-primary" /> أهداف الدرس
          </h2>
          <p className="whitespace-pre-line text-muted-foreground">{lesson.objectives}</p>
        </Card>
      )}
      <section>
        <h2 className="mb-3 font-black text-navy">ملفات الدرس</h2>
        {res.length === 0 ? (
          <Empty title="مفيش ملفات للدرس ده لسه" icon={<FileText className="size-6" />} />
        ) : (
          <ul className="space-y-3">
            {res.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-3 rounded-3xl border bg-card p-4 shadow-soft"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
                  <FileText />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-navy">{r.title}</p>
                  <p className="text-xs text-muted-foreground">
                    PDF · {(r.file_size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => openFile(r.file_path, false)}>
                    <ExternalLink /> فتح
                  </Button>
                  {r.allow_download && (
                    <Button size="sm" onClick={() => openFile(r.file_path, true)}>
                      <Download /> تحميل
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
          <h2 className="font-black text-navy">اختبر نفسك</h2>
          {asm.map((a) => (
            <AsmLink key={a.id} id={a.id} title={a.title} />
          ))}
        </section>
      )}
      {!me?.isStaff &&
        (status === "completed" ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-success/10 p-4 font-bold text-success animate-pop">
            <CheckCircle2 /> خلصت الدرس ده
          </div>
        ) : (
          <Button
            size="lg"
            variant="hero"
            className="w-full"
            onClick={() => complete.mutate()}
            disabled={complete.isPending}
          >
            <CheckCircle2 /> خلصت الدرس
          </Button>
        ))}
      <div className="flex justify-between gap-3">
        {prev ? (
          <Button asChild variant="outline">
            <Link to="/app/lesson/$lessonId" params={{ lessonId: prev.id }}>
              <ArrowRight /> السابق
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button asChild variant="outline">
            <Link to="/app/lesson/$lessonId" params={{ lessonId: next.id }}>
              التالي <ArrowLeft />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

