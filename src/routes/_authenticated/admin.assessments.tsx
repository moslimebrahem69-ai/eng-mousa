import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/brand";
import { Card, Field, NativeSelect } from "@/components/forms";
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
  const navigate = useNavigate();
  const [gradeId, setGradeId] = useState(4);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("lesson");
  const [termId, setTermId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [lessonId, setLessonId] = useState("");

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
          .select("*")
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

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termId) return toast.error("اختار الترم");
    if ((type === "lesson" || type === "unit") && !unitId) return toast.error("اختار الوحدة");
    if (type === "lesson" && !lessonId) return toast.error("اختار الدرس");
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
    if (error) return toast.error(error.message);
    navigate({ to: "/admin/assessment/$id", params: { id: data.id } });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        <PageTitle title="الاختبارات" />
        <NativeSelect
          className="mb-4 w-auto"
          value={gradeId}
          onChange={(e) => {
            setGradeId(Number(e.target.value));
            setTermId("");
            setUnitId("");
            setLessonId("");
          }}
        >
          {ctx.data.g.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </NativeSelect>
        {ctx.data.list.length === 0 ? (
          <Empty title="مفيش اختبارات للصف ده" />
        ) : (
          <div className="space-y-2">
            {ctx.data.list.map((a) => (
              <Card key={a.id} className="flex items-center gap-3 p-4">
                <div className="flex-1">
                  <p className="font-bold text-navy">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{TYPES[a.assessment_type]}</p>
                </div>
                <StatusPill on={a.is_published} />
                <Button asChild size="sm" variant="outline">
                  <Link to="/admin/assessment/$id" params={{ id: a.id }}>
                    <Pencil /> تعديل
                  </Link>
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
      <Card className="h-fit">
        <h2 className="mb-3 font-black text-navy">اختبار جديد</h2>
        <form className="space-y-3" onSubmit={create}>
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
                    {u.title}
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
                    {l.title}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          <Button className="w-full">
            <Plus /> إنشاء ومتابعة
          </Button>
        </form>
      </Card>
    </div>
  );
}

