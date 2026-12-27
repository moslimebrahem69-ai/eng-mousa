import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, ErrorState, Loading, PageTitle } from "@/components/brand";
import { Card, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { percent, shortName } from "@/lib/identity";
import { arPlural, fmtDate, num, pct } from "@/components/data-viz";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/results")({
  head: () => ({ meta: pageMetadata("تقارير النتائج والتصحيح | Eng Mousa", "النتائج الفعلية لمحاولات الطلاب ومتوسط الدرجات والتصحيح اليدوي.", true) }),
  component: Results,
});

function Results() {
  const [filter, setFilter] = useState("all");
  const [asmId, setAsmId] = useState("");
  const [open, setOpen] = useState<any>(null);
  const q = useQuery({
    queryKey: ["admin-results"],
    queryFn: async () => {
      const { data } = await supabase
        .from("assessment_attempts")
        .select("*, profiles(full_name, username, grade_id), assessments(id, title, passing_score)")
        .neq("status", "in_progress")
        .order("submitted_at", { ascending: false })
        .limit(500);
      return data ?? [];
    },
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  const asms = [
    ...new Map(q.data.map((a: any) => [a.assessments.id, a.assessments.title])).entries(),
  ];
  const rows = q.data.filter(
    (a: any) =>
      (filter === "all" || (filter === "review" ? a.grading_status === "needs_review" : true)) &&
      (!asmId || a.assessment_id === asmId),
  );
  const scored = rows.filter((a: any) => a.grading_status !== "needs_review");
  const avg = scored.length
    ? Math.round(
        scored.reduce((s: number, a: any) => s + percent(a.score, a.max_score), 0) / scored.length,
      )
    : 0;
  const passRate = scored.length
    ? Math.round(
        (scored.filter((a: any) => percent(a.score, a.max_score) >= a.assessments.passing_score)
          .length /
          scored.length) *
          100,
      )
    : 0;

  return (
    <div>
      <PageTitle title="النتائج والتصحيح" />
      <div className="mb-4 flex flex-wrap gap-2">
        <NativeSelect className="w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">كل المحاولات</option>
          <option value="review">تحتاج تصحيح يدوي</option>
        </NativeSelect>
        <NativeSelect className="w-auto" value={asmId} onChange={(e) => setAsmId(e.target.value)}>
          <option value="">كل الاختبارات</option>
          {asms.map(([id, t]) => (
            <option key={id} value={id}>
              {t}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-navy">{num(rows.length)}</p>
          <p className="text-xs font-bold text-muted-foreground">
            {arPlural(rows.length, {
              one: "محاولة",
              two: "محاولتان",
              few: "محاولات",
              many: "محاولة",
            })}
          </p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-navy">{pct(avg)}</p>
          <p className="text-xs font-bold text-muted-foreground">المتوسط</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-navy">{pct(passRate)}</p>
          <p className="text-xs font-bold text-muted-foreground">نسبة النجاح</p>
        </Card>
      </div>
      {rows.length === 0 ? (
        <Empty title="مفيش نتائج" />
      ) : (
        <div className="overflow-x-auto rounded-3xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-surface text-right">
              <tr>
                {["الطالب", "الاختبار", "الدرجة", "الحالة", ""].map((h) => (
                  <th key={h} className="p-3 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a: any) => {
                const p = percent(a.score, a.max_score);
                return (
                  <tr key={a.id} className="border-t">
                    <td className="p-3 font-semibold">
                      {shortName(a.profiles?.full_name) || (
                        <span className="text-muted-foreground">
                          {a.profiles?.username ? `@${a.profiles.username}` : "حساب محذوف"}
                        </span>
                      )}
                    </td>
                    <td className="p-3">{a.assessments?.title}</td>
                    <td className="p-3 font-black">
                      {num(a.score)}/{num(a.max_score)} ({pct(p)})
                    </td>
                    <td className="p-3">
                      {a.grading_status === "needs_review" ? (
                        <span className="font-bold text-warning">يحتاج تصحيح</span>
                      ) : p >= a.assessments.passing_score ? (
                        <span className="font-bold text-success">ناجح</span>
                      ) : (
                        <span className="font-bold text-destructive">لم ينجح</span>
                      )}
                    </td>
                    <td className="p-3">
                      <Button size="sm" variant="outline" onClick={() => setOpen(a)}>
                        {a.grading_status === "needs_review" ? "تصحيح" : "عرض"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <GradeDialog
          attempt={open}
          onClose={() => {
            setOpen(null);
            q.refetch();
          }}
        />
      )}
    </div>
  );
}

function GradeDialog({ attempt, onClose }: { attempt: any; onClose: () => void }) {
  const q = useQuery({
    queryKey: ["grade", attempt.id],
    queryFn: async () =>
      (
        await supabase
          .from("attempt_answers")
          .select(
            "*, questions(question_text, question_type, max_marks, correct_answer, sort_order)",
          )
          .eq("attempt_id", attempt.id)
      ).data ?? [],
  });
  const [marks, setMarks] = useState<Record<string, string>>({});
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent dir="rtl" className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {shortName(attempt.profiles?.full_name)} · {attempt.assessments?.title}
          </DialogTitle>
        </DialogHeader>
        {q.isLoading ? (
          <Loading />
        ) : (
          <ul className="space-y-3">
            {[...(q.data ?? [])]
              .sort((a: any, b: any) => a.questions.sort_order - b.questions.sort_order)
              .map((a: any) => (
                <li key={a.id} className="rounded-2xl bg-surface p-3 text-sm">
                  <p className="font-bold text-navy">{a.questions.question_text}</p>
                  <p className="mt-1">
                    إجابة الطالب: <span className="font-bold">{a.response || "—"}</span>
                  </p>
                  {a.questions.correct_answer && (
                    <p className="text-success">الصحيحة: {a.questions.correct_answer}</p>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      type="number"
                      className="h-9 w-24"
                      min={0}
                      max={a.questions.max_marks}
                      step="0.5"
                      value={marks[a.id] ?? a.awarded_marks ?? ""}
                      onChange={(e) => setMarks({ ...marks, [a.id]: e.target.value })}
                    />
                    <span>/ {a.questions.max_marks}</span>
                    <Button
                      size="sm"
                      onClick={async () => {
                        const { error } = await supabase.rpc("grade_answer", {
                          _answer: a.id,
                          _marks: Number(marks[a.id] ?? a.awarded_marks ?? 0),
                        });
                        if (error) toast.error(errMsg(error));
                        else {
                          toast.success("تم");
                          q.refetch();
                        }
                      }}
                    >
                      حفظ
                    </Button>
                    {a.grading_status === "needs_review" && (
                      <span className="text-xs font-bold text-warning">بانتظار التصحيح</span>
                    )}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

