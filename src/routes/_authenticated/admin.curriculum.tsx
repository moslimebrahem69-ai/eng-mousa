import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AdminHeader, IconAction, Num } from "@/components/admin/kit";
import { arabicText } from "@/lib/text";
import { num } from "@/components/data-viz";
import { Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/brand";
import { Card, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { confirmAction } from "@/components/confirm";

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
    <div className="space-y-2.5">
      <AdminHeader
        title="المحتوى والدروس"
        sub="المحتوى المنشور بس هو اللي بيظهر للطلاب."
      />
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          className="h-9 w-auto rounded-lg bg-background text-[12.5px] font-semibold"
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
          className="h-9 w-auto rounded-lg bg-background text-[12.5px] font-semibold"
          value={termNo}
          onChange={(e) => setTermNo(Number(e.target.value))}
        >
          <option value={1}>الترم الأول</option>
          <option value={2}>الترم الثاني</option>
        </NativeSelect>
        {term.data && (
          <label className="flex h-9 items-center gap-2 rounded-lg border bg-card px-2.5 text-[12px] font-bold">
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
    <Card className="overflow-hidden rounded-xl border-border p-0">
      <div className="flex items-center gap-2 border-b border-border/70 px-3 py-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-[11px] font-bold text-ink">
          <Num>{num(i + 1)}</Num>
        </span>
        <Input
          className="min-w-0 flex-1 border-0 bg-transparent px-0 text-[13.5px] font-bold text-ink shadow-none focus-visible:ring-0"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() =>
            title !== u.title && run(supabase.from("units").update({ title }).eq("id", u.id))
          }
          aria-label="اسم الوحدة"
        />
        <div className="flex shrink-0 items-center gap-1">
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            منشورة
            <Switch
              checked={u.is_published}
              onCheckedChange={(v) =>
                run(supabase.from("units").update({ is_published: v }).eq("id", u.id))
              }
            />
          </label>
          <IconAction label="تحريك الوحدة لأعلى" disabled={first} onClick={() => swap(u, units[i - 1], "units")}>
            <ArrowUp className="size-4" />
          </IconAction>
          <IconAction label="تحريك الوحدة لأسفل" disabled={last} onClick={() => swap(u, units[i + 1], "units")}>
            <ArrowDown className="size-4" />
          </IconAction>
          <IconAction
            label="حذف الوحدة"
            tone="danger"
            onClick={async () => {
              if (await confirmAction("هتتحذف الوحدة وكل دروسها.", { confirmLabel: "احذف" }))
                run(supabase.from("units").delete().eq("id", u.id));
            }}
          >
            <Trash2 className="size-4" />
          </IconAction>
        </div>
      </div>
      <ul className="divide-y divide-border/60">
        {lessons.map((l: any, k: number) => (
          <li key={l.id} className="flex items-center gap-1.5 px-3 py-1.5">
            <span className="flex-1 truncate text-[12.5px] font-semibold text-ink">{arabicText(l.title)}</span>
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

