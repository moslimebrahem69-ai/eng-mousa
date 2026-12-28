import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { FormError, SubmitButton } from "@/components/form-state";
import { copyAssessmentCreate, errorDetail } from "@/lib/errors";
import { ChevronLeft, ClipboardList, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminHeader, EmptyRow, Num, Panel } from "@/components/admin/kit";
import { counted } from "@/components/data-viz";
import { arabicText } from "@/lib/text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState, Loading, StatusPill } from "@/components/brand";
import { Field, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/assessments")({
  head: () => ({ meta: pageMetadata("إدارة الاختبارات | Eng Mousa", "إنشاء اختبارات الدروس والوحدات والترم ومتابعة نشرها.", true) }),
  component: Assessments,
});

const TYPES: Record<string, string> = {
  lesson: "اختبار درس",
  unit: "اختبار وحدة",
  term: "اختبار ترم",
  exam: "امتحان",
};

function Assessments() {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);
  const navigate = useNavigate();
  const [gradeId, setGradeId] = useState(4);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("lesson");
  const [termId, setTermId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [composing, setComposing] = useState(false);

  const ctx = useQuery({
    queryKey: ["asm-ctx", gradeId],
    queryFn: async () => {
      const [g, terms, list] = await Promise.all([
        supabase.from("grades").select("id, name").order("sort_order"),
        supabase
          .from("academic_terms")
          .select("id, name, units(id, title, lessons(id, title))")
          .eq("grade_id", gradeId)
          .order("sort_order"),
        supabase
          .from("assessments")
          .select("*, questions(id)")
          .eq("grade_id", gradeId)
          .order("created_at", { ascending: false }),
      ]);
      return { g: g.data ?? [], terms: terms.data ?? [], list: list.data ?? [] };
    },
  });
  if (ctx.isError) return <ErrorState onRetry={() => ctx.refetch()} />;
  if (ctx.isLoading || !ctx.data) return <Loading />;
  const term: any = ctx.data.terms.find((t) => t.id === termId);
  const unit: any = term?.units.find((u: any) => u.id === unitId);

  const create = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (pending) return;
    if (!termId) return toast.error("اختار الترم");
    if ((type === "lesson" || type === "unit") && !unitId) return toast.error("اختار الوحدة");
    if (type === "lesson" && !lessonId) return toast.error("اختار الدرس");
    setFailure(null);
    setPending(true);
    try {
      const { data, error } = await supabase
        .from("assessments")
        .insert({
          grade_id: gradeId,
          title,
          assessment_type: type,
          term_id: termId,
          unit_id: type === "lesson" || type === "unit" ? unitId : null,
          lesson_id: type === "lesson" ? lessonId : null,
        })
        .select("id")
        .single();
      if (error) throw error;
      navigate({ to: "/admin/assessment/$id", params: { id: data.id } });
    } catch (err) {
      setFailure(errorDetail(err, copyAssessmentCreate));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <AdminHeader
        title="الاختبارات"
        sub={counted(ctx.data.list.length, { one: "اختبار واحد", two: "اختباران", few: "اختبارات", many: "اختبار", zero: "مفيش اختبارات للصف ده" })}
        actions={
          <Button size="sm" className="h-9 rounded-lg text-[12px] font-bold" onClick={() => setComposing(true)}>
            <Plus className="size-4" /> اختبار جديد
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          className="h-9 w-auto rounded-lg bg-background text-[12.5px] font-semibold"
          value={gradeId}
          onChange={(e) => {
            setGradeId(Number(e.target.value));
            setTermId("");
            setUnitId("");
            setLessonId("");
          }}
        >
          {ctx.data.g.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </NativeSelect>
      </div>

      <Panel>
        {ctx.data.list.length > 0 && (
          <div className="hidden items-center gap-3 border-b border-border px-3.5 py-1.5 text-[10.5px] font-bold text-muted-foreground sm:flex">
            <span className="min-w-0 flex-1">الاختبار</span>
            <span className="w-24 text-center">النوع</span>
            <span className="w-20 text-center">الأسئلة</span>
            <span className="w-16 text-center">الحالة</span>
            <span className="w-4" />
          </div>
        )}
        {ctx.data.list.length === 0 ? (
          <EmptyRow
            title="مفيش اختبارات للصف ده"
            hint="اعمل أول اختبار من زر «اختبار جديد» وحدد له الدرس والترم."
            icon={<ClipboardList className="size-4" />}
          />
        ) : (
          <ul>
            {ctx.data.list.map((a, i: number) => (
              <li
                key={a.id}
                className="row-enter border-b border-border/60 last:border-0"
                style={{ "--i": Math.min(i, 13) } as CSSProperties}
              >
                <Link
                  to="/admin/assessment/$id"
                  params={{ id: a.id }}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-surface-2/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-navy">{arabicText(a.title)}</span>
                    <span className="block text-[11px] text-muted-foreground sm:hidden">{TYPES[a.assessment_type]}</span>
                  </span>
                  <span className="hidden w-24 shrink-0 text-center text-[11.5px] font-semibold text-muted-foreground sm:block">
                    {TYPES[a.assessment_type]}
                  </span>
                  <span className="w-20 shrink-0 text-center text-[11.5px] font-semibold text-muted-foreground">
                    <Num>{counted((a as any).questions?.length ?? 0, { one: "سؤال", two: "سؤالان", few: "أسئلة", many: "سؤال", zero: "—" })}</Num>
                  </span>
                  <span className="w-16 shrink-0 text-center">
                    <StatusPill on={a.is_published} />
                  </span>
                  <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent dir="rtl" className="rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-bold text-navy">اختبار جديد</DialogTitle>
          </DialogHeader>
        <form className="mt-2 space-y-3" onSubmit={create}>
          <Field label="العنوان">
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="النوع">
            <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="الترم">
            <NativeSelect
              value={termId}
              onChange={(e) => {
                setTermId(e.target.value);
                setUnitId("");
                setLessonId("");
              }}
            >
              <option value="">— اختار —</option>
              {ctx.data.terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          {(type === "lesson" || type === "unit") && term && (
            <Field label="الوحدة">
              <NativeSelect
                value={unitId}
                onChange={(e) => {
                  setUnitId(e.target.value);
                  setLessonId("");
                }}
              >
                <option value="">— اختار —</option>
                {term.units.map((u: any) => (
                  <option key={u.id} value={u.id}>
                    {arabicText(u.title)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          {type === "lesson" && unit && (
            <Field label="الدرس">
              <NativeSelect value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
                <option value="">— اختار —</option>
                {unit.lessons.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {arabicText(l.title)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          {failure && (
            <FormError title={failure.title} hint={failure.hint} code={failure.code} onRetry={() => void create()} />
          )}
          <SubmitButton pending={pending} pendingLabel="بنعمل الاختبار…" className="mt-1 h-11 rounded-lg">
            <Plus className="size-4" /> إنشاء ومتابعة
          </SubmitButton>
        </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

