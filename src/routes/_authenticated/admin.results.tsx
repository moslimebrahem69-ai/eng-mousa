import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorState, Loading } from "@/components/brand";
import { NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { percent, shortName } from "@/lib/identity";
import { counted, fmtDate, num, pct, toArabicDigits } from "@/components/data-viz";
import { AdminHeader, EmptyRow, Num, Panel, Stat } from "@/components/admin/kit";
import { CheckCircle2, ClipboardList, TrendingUp } from "lucide-react";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/results")({
  head: () => ({ meta: pageMetadata("تقارير النتائج والتصحيح | Eng Mousa", "النتائج الفعلية لمحاولات الطلاب ومتوسط الدرجات والتصحيح اليدوي.", true) }),
  component: Results,
});

const STATUS: Record<string, string> = {
  in_progress: "جاري",
  submitted: "تم التسليم",
  expired: "انتهى الوقت",
};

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
  const scored = rows.filter((a: any) => a.status === "submitted" && a.grading_status !== "needs_review");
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
    <div className="space-y-2.5">
      <AdminHeader
        title="النتائج والتصحيح"
        sub={`${counted(rows.length, { one: "محاولة واحدة", two: "محاولتان", few: "محاولات", many: "محاولة" }, "f")} · ${counted(rows.filter((a: any) => a.grading_status === "needs_review").length, { one: "واحدة محتاجة تصحيح", two: "اثنتان محتاجتان تصحيح", few: "محتاجات تصحيح", many: "محتاجة تصحيح", zero: "مفيش حاجة محتاجة تصحيح" }, "f")}`}
      />

      <div className="grid grid-cols-3 gap-2">
        <Stat label="محاولات" value={rows.length} icon={<ClipboardList className="size-4" />} />
        <Stat label="المتوسط" value={avg} icon={<TrendingUp className="size-4" />} tone="bg-sun/25 text-sun-foreground" />
        <Stat label="نجاح" value={passRate} icon={<CheckCircle2 className="size-4" />} tone="bg-success/12 text-success" />
      </div>

      <Panel
        title="المحاولات"
        action={
          <div className="flex items-center gap-1.5">
            <NativeSelect className="h-8 w-auto rounded-lg bg-background text-[12px] font-semibold" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">كل المحاولات</option>
              <option value="review">تحتاج تصحيح</option>
            </NativeSelect>
            <NativeSelect className="h-8 max-w-[42vw] w-auto rounded-lg bg-background text-[12px] font-semibold" value={asmId} onChange={(e) => setAsmId(e.target.value)}>
              <option value="">كل الاختبارات</option>
              {asms.map(([id, t]) => (
                <option key={id} value={id}>{t}</option>
              ))}
            </NativeSelect>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyRow title="مفيش نتائج" hint="لما الطلاب يسلّموا، هتظهر محاولاتهم هنا." icon={<ClipboardList className="size-4" />} />
        ) : (
          <ul>
            {rows.map((a: any, i: number) => {
              const p = percent(a.score, a.max_score);
              const delivered = a.status === "submitted";
              const needsReview = a.grading_status === "needs_review";
              const passed = delivered && p >= (a.assessments?.passing_score ?? 0);
              const statusLabel = STATUS[a.status] ?? "لم يُسلَّم";
              return (
                <li
                  key={a.id}
                  className="row-enter border-b border-border/60 last:border-0"
                  style={{ "--i": Math.min(i, 12) } as CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(a)}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-start transition-colors hover:bg-surface-2/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-navy" title={a.profiles?.full_name ?? ""}>
                        {a.profiles?.full_name || (
                          <span className="text-muted-foreground">{a.profiles?.username ? `@${a.profiles.username}` : "حساب محذوف"}</span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">{a.assessments?.title}</span>
                    </span>
                    <span className="shrink-0 text-end">
                      <span className="block text-[12.5px] font-bold text-navy">
                        {delivered && !needsReview ? <Num>{`${num(a.score)}/${num(a.max_score)}`}</Num> : "—"}
                      </span>
                      <span className="block text-[10.5px] font-semibold text-muted-foreground">
                        {!delivered ? (
                          <Num>{fmtDate(a.submitted_at ?? a.started_at)}</Num>
                        ) : needsReview ? (
                          "بانتظار التصحيح"
                        ) : (
                          <Num>{pct(p)}</Num>
                        )}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-md px-1.5 py-1 text-[10.5px] font-bold ${
                        !delivered
                          ? a.status === "expired"
                            ? "bg-destructive/10 text-destructive"
                            : a.status === "in_progress"
                              ? "bg-primary-soft text-primary-deep"
                              : "bg-muted text-muted-foreground"
                          : needsReview
                            ? "bg-sun/25 text-sun-foreground"
                            : passed
                              ? "bg-success/12 text-success"
                              : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {delivered ? (needsReview ? "يحتاج تصحيح" : passed ? "ناجح" : "لم ينجح") : statusLabel}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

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

/** أرقام عربية في الخانة، وبنحوّلها للاتيني وقت الحساب. */
function latinDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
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
  const answers = [...(q.data ?? [])].sort(
    (a: any, b: any) => (a.questions?.sort_order ?? 0) - (b.questions?.sort_order ?? 0),
  );
  const totalMarks = answers.reduce((n: number, a: any) => n + Number(a.questions?.max_marks ?? 0), 0);
  const awarded = answers.reduce(
    (n: number, a: any) => n + Number(marks[a.id] ?? a.awarded_marks ?? 0),
    0,
  );

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent dir="rtl" className="max-h-[88vh] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[15px] leading-snug text-navy">
            {attempt.profiles?.full_name || "طالب"}
          </DialogTitle>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
            <span>{attempt.assessments?.title}</span>
            <span>·</span>
            <span>{fmtDate(attempt.submitted_at ?? attempt.started_at)}</span>
            <span>·</span>
            <Num className="font-bold text-navy">
              {num(awarded)} / {num(totalMarks)}
            </Num>
          </p>
        </DialogHeader>

        <div className="max-h-[calc(88vh-9rem)] overflow-y-auto">
          {q.isLoading ? (
            <Loading />
          ) : answers.length === 0 ? (
            <p className="px-5 py-6 text-[13px] text-muted-foreground">مفيش إجابات محفوظة للمحاولة دي.</p>
          ) : (
            <ul className="divide-y divide-border">
              {answers.map((a: any, i: number) => {
                const max = Number(a.questions?.max_marks ?? 0);
                const given = marks[a.id] ?? a.awarded_marks ?? "";
                const correct = a.questions?.correct_answer;
                const right =
                  correct != null && String(a.response ?? "").trim() === String(correct).trim();
                return (
                  <li key={a.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-[13px] font-bold leading-snug text-navy">
                        <Num className="me-1.5 text-muted-foreground">{num(i + 1)}.</Num>
                        {a.questions?.question_text}
                      </p>
                      <Num className="shrink-0 text-[11.5px] font-bold text-muted-foreground">
                        {num(max)} درجة
                      </Num>
                    </div>

                    <div className="mt-2 grid gap-1 text-[12.5px] sm:grid-cols-2">
                      <p className="flex items-baseline gap-1.5">
                        <span className="text-muted-foreground">إجابة الطالب:</span>
                        <span className="font-bold text-navy">{a.response || "—"}</span>
                      </p>
                      {correct != null && correct !== "" && (
                        <p className="flex items-baseline gap-1.5">
                          <span className="text-muted-foreground">الصحيحة:</span>
                          <span className={right ? "font-bold text-success" : "font-bold text-destructive"}>
                            {correct}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        type="text"
                        dir="ltr"
                        inputMode="decimal"
                        className="h-8 w-20 text-center tabular-nums"
                        value={toArabicDigits(String(given))}
                        onChange={(e) =>
                          setMarks({ ...marks, [a.id]: latinDigits(e.target.value).replace(/[^\d.]/g, "") })
                        }
                      />
                      <Num className="text-[12px] text-muted-foreground">/ {num(max)}</Num>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 px-3 text-[12px]"
                        onClick={async () => {
                          const { error } = await supabase.rpc("grade_answer", {
                            _answer: a.id,
                            _marks: Number(latinDigits(String(marks[a.id] ?? a.awarded_marks ?? 0)) || 0),
                          });
                          if (error) toast.error(errMsg(error));
                          else {
                            toast.success("تم حفظ الدرجة");
                            q.refetch();
                          }
                        }}
                      >
                        حفظ
                      </Button>
                      {a.grading_status === "needs_review" && (
                        <span className="text-[11.5px] font-bold text-warning">بانتظار التصحيح</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

