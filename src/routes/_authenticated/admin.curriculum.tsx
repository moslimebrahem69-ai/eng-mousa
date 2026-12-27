import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/brand";
import { Card, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/curriculum")({
  head: () => ({ meta: pageMetadata("إدارة المنهج | Eng Mousa", "تنظيم الصفوف والترمين والوحدات والدروس المنشورة.", true) }),
  component: Curriculum,
});

function Curriculum() {
  const qc = useQueryClient();
  const [gradeId, setGradeId] = useState(4);
  const [termNo, setTermNo] = useState(1);
  const [newUnit, setNewUnit] = useState("");
  const grades = useQuery({
    queryKey: ["grades"],
    queryFn: async () => (await supabase.from("grades").select("*").order("sort_order")).data ?? [],
  });
  const term = useQuery({
    queryKey: ["admin-term", gradeId, termNo],
    queryFn: async () => {
      const { data: t } = await supabase
        .from("academic_terms")
        .select("*")
        .eq("grade_id", gradeId)
        .eq("term_number", termNo)
        .single();
      const { data: units } = await supabase
        .from("units")
        .select("*, lessons(id, title, sort_order, is_published)")
        .eq("term_id", t!.id)
        .order("sort_order");
      return { t: t!, units: units ?? [] };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-term", gradeId, termNo] });
  const run = async (p: PromiseLike<{ error: any }>) => {
    const { error } = await p;
    if (error) toast.error(error.message);
    refresh();
  };

  return (
    <div>
      <PageTitle
        title="المحتوى والدروس"
        sub="نظّم الوحدات والدروس لكل صف وترم. المحتوى المنشور بس هو اللي بيظهر للطلاب."
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <NativeSelect
          className="w-auto"
          value={gradeId}
          onChange={(e) => setGradeId(Number(e.target.value))}
        >
          {grades.data?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          className="w-auto"
          value={termNo}
          onChange={(e) => setTermNo(Number(e.target.value))}
        >
          <option value={1}>الترم الأول</option>
          <option value={2}>الترم الثاني</option>
        </NativeSelect>
        {term.data && (
          <label className="flex items-center gap-2 rounded-xl border bg-card px-3 text-sm font-bold">
            الترم منشور{" "}
            <Switch
              checked={term.data.t.is_published}
              onCheckedChange={(v) =>
                run(
                  supabase
                    .from("academic_terms")
                    .update({ is_published: v })
                    .eq("id", term.data!.t.id),
                )
              }
            />
          </label>
        )}
      </div>
      {term.isError ? (
        <ErrorState
          title="مفيش ترم متسجل للصف ده"
          hint="التيرم بيتعمل مرة واحدة في الداتابيز. اختار صف تاني أو حدّث الصفحة."
          onRetry={() => term.refetch()}
        />
      ) : term.isLoading || !term.data ? (
        <Loading />
      ) : (
        <div className="space-y-4">
          {term.data.units.length === 0 && (
            <Empty
              title="مفيش وحدات في الترم ده"
              hint="ضيف أول وحدة من تحت. المحتوى الرسمي هيتضاف في المرحلة الجاية."
            />
          )}
          {term.data.units.map((u: any, idx: number) => (
            <UnitCard
              key={u.id}
              u={u}
              first={idx === 0}
              last={idx === term.data!.units.length - 1}
              units={term.data!.units}
              run={run}
            />
          ))}
          <Card className="flex gap-2">
            <Input
              placeholder="اسم وحدة جديدة"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
            />
            <Button
              disabled={!newUnit.trim()}
              onClick={() => {
                run(
                  supabase.from("units").insert({
                    term_id: term.data!.t.id,
                    title: newUnit.trim(),
                    sort_order: term.data!.units.length + 1,
                  }),
                );
                setNewUnit("");
              }}
            >
              <Plus /> إضافة وحدة
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

function UnitCard({
  u,
  first,
  last,
  units,
  run,
}: {
  u: any;
  first: boolean;
  last: boolean;
  units: any[];
  run: (p: PromiseLike<{ error: any }>) => Promise<void>;
}) {
  const [title, setTitle] = useState(u.title);
  const [newLesson, setNewLesson] = useState("");
  const lessons = [...u.lessons].sort((a: any, b: any) => a.sort_order - b.sort_order);
  const swap = async (a: any, b: any, table: "units" | "lessons") => {
    await run(supabase.from(table).update({ sort_order: b.sort_order }).eq("id", a.id));
    await run(
      supabase
        .from(table)
        .update({ sort_order: a.sort_order === b.sort_order ? a.sort_order + 1 : a.sort_order })
        .eq("id", b.id),
    );
  };
  const i = units.findIndex((x) => x.id === u.id);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="min-w-48 flex-1 font-bold"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() =>
            title !== u.title && run(supabase.from("units").update({ title }).eq("id", u.id))
          }
          aria-label="اسم الوحدة"
        />
        <label className="flex items-center gap-2 text-sm font-bold">
          منشورة{" "}
          <Switch
            checked={u.is_published}
            onCheckedChange={(v) =>
              run(supabase.from("units").update({ is_published: v }).eq("id", u.id))
            }
          />
        </label>
        <Button
          size="icon"
          variant="ghost"
          disabled={first}
          onClick={() => swap(u, units[i - 1], "units")}
          aria-label="لأعلى"
        >
          <ArrowUp />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          disabled={last}
          onClick={() => swap(u, units[i + 1], "units")}
          aria-label="لأسفل"
        >
          <ArrowDown />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="حذف الوحدة"
          onClick={() =>
            confirm("حذف الوحدة وكل دروسها؟") && run(supabase.from("units").delete().eq("id", u.id))
          }
        >
          <Trash2 className="text-destructive" />
        </Button>
      </div>
      <ul className="mt-3 space-y-1.5">
        {lessons.map((l: any, k: number) => (
          <li key={l.id} className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2">
            <span className="flex-1 font-semibold">{l.title}</span>
            <StatusPill on={l.is_published} />
            <Button
              size="icon"
              variant="ghost"
              disabled={k === 0}
              onClick={() => swap(l, lessons[k - 1], "lessons")}
              aria-label="لأعلى"
            >
              <ArrowUp />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              disabled={k === lessons.length - 1}
              onClick={() => swap(l, lessons[k + 1], "lessons")}
              aria-label="لأسفل"
            >
              <ArrowDown />
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/lesson/$lessonId" params={{ lessonId: l.id }}>
                <Pencil /> تعديل
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <Input
          placeholder="عنوان درس جديد"
          value={newLesson}
          onChange={(e) => setNewLesson(e.target.value)}
        />
        <Button
          variant="secondary"
          disabled={!newLesson.trim()}
          onClick={() => {
            run(
              supabase
                .from("lessons")
                .insert({ unit_id: u.id, title: newLesson.trim(), sort_order: lessons.length + 1 }),
            );
            setNewLesson("");
          }}
        >
          <Plus /> درس
        </Button>
      </div>
    </Card>
  );
}

