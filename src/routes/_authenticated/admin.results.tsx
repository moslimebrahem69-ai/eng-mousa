import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { confirmAction } from "@/components/confirm";
import { ErrorState, Loading } from "@/components/brand";
import { NativeSelect } from "@/components/forms";
import { FormError } from "@/components/form-state";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { percent } from "@/lib/identity";
import { counted, fmtDate, num, pct, toArabicDigits } from "@/components/data-viz";
import { AdminHeader, EmptyRow, Num, Panel, Stat } from "@/components/admin/kit";
import { copyGradeForm, errorDetail } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { CheckCircle2, ClipboardList, RefreshCcw, TrendingUp } from "lucide-react";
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
        <Stat label="المتوسط" value={avg} icon={<TrendingUp className="size-4" />} tone="bg-sun/25 text-sun-ink" />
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
                      <span className="block truncate text-[13px] font-bold text-ink" title={a.profiles?.full_name ?? ""}>
                        {a.profiles?.full_name || (
                          <span className="text-muted-foreground">{a.profiles?.username ? `@${a.profiles.username}` : "حساب محذوف"}</span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">{a.assessments?.title}</span>
                    </span>
                    <span className="shrink-0 text-end">
                      <span className="block text-[12.5px] font-bold text-ink">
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
                            ? "bg-destructive/10 text-danger-ink"
                            : a.status === "in_progress"
                              ? "bg-primary-soft text-primary-deep"
                              : "bg-muted text-muted-foreground"
                          : needsReview
                            ? "bg-sun/25 text-ink"
                            : passed
                              ? "bg-success/12 text-success"
                              : "bg-destructive/10 text-danger-ink"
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
          onNext={() => {
            const i = rows.findIndex((r: any) => r.id === open.id);
            const around = [...rows.slice(i + 1), ...rows.slice(0, i)];
            const next =
              around.find((r: any) => r.status === "submitted" && r.grading_status === "needs_review") ??
              around[0];
            if (next) setOpen(next);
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

function GradeDialog({
  attempt,
  onClose,
  onNext,
}: {
  attempt: any;
  onClose: () => void;
  onNext?: (() => void) | undefined;
}) {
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
  const qc = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const removeAttempt = async () => {
    const name = attempt?.profiles?.full_name ?? "الطالب";
    if (
      !(await confirmAction(`هتتحذف محاولة ${name} نهائياً، وده هيرجّعله فرصة يعيد الاختبار من الأول.`, {
        confirmLabel: "احذف المحاولة",
      }))
    )
      return;
    setDeleting(true);
    // الإجابات بتتحذف لوحدها مع المحاولة (on delete cascade)، فبنحذف المحاولة ونتأكد إنها اتحذفت فعلاً.
    const { data: removed, error } = await supabase
      .from("assessment_attempts")
      .delete()
      .eq("id", attempt.id)
      .select("id");
    setDeleting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!removed || removed.length === 0) {
      // الصلاحية في قاعدة البيانات بتمنع الحذف من غير ما ترجع خطأ، فلازم نتأكد إن صف اتحذف.
      toast.error("مقدرتش أحذف المحاولة: صلاحية الحذف لسه مش مفعّلة في قاعدة البيانات.");
      return;
    }
    toast.success("تم حذف المحاولة");
    qc.invalidateQueries({ queryKey: ["admin-results"] });
    onClose();
  };
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [failure, setFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);

  const answers = [...(q.data ?? [])].sort(
    (a: any, b: any) => (a.questions?.sort_order ?? 0) - (b.questions?.sort_order ?? 0),
  );
  const totalMarks = answers.reduce((n: number, a: any) => n + Number(a.questions?.max_marks ?? 0), 0);
  const awarded = answers.reduce(
    (n: number, a: any) => n + Number(marks[a.id] ?? a.awarded_marks ?? 0),
    0,
  );
  const pendingCount = answers.filter(
    (a: any) => a.grading_status === "needs_review" && marks[a.id] == null && !saved[a.id],
  ).length;

  const saveMark = async (a: any) => {
    if (saving) return;
    setFailure(null);
    setSaving(a.id);
    const value = Number(latinDigits(String(marks[a.id] ?? a.awarded_marks ?? 0)) || 0);
    try {
      const { error } = await supabase.rpc("grade_answer", { _answer: a.id, _marks: value });
      if (error) throw error;
      setSaved((s) => ({ ...s, [a.id]: true }));
      q.refetch();
    } catch (err) {
      setFailure(errorDetail(err, copyGradeForm));
    } finally {
      setSaving(null);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        dir="rtl"
        className="flex h-[100dvh] max-h-[100dvh] w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-[92vh] sm:max-w-4xl sm:rounded-2xl sm:border"
      >
        {/* رأس ثابت: الطالب والدرجة قدامه طول الوقت */}
        <div className="shrink-0 border-b border-border bg-card px-4 py-3 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="truncate text-[15px] font-bold leading-snug text-ink">
                {attempt.profiles?.full_name || "طالب"}
              </DialogTitle>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11.5px] font-semibold text-muted-foreground">
                <span className="truncate">{attempt.assessments?.title}</span>
                <span>·</span>
                <Num>{fmtDate(attempt.submitted_at ?? attempt.started_at)}</Num>
              </p>
            </div>
            <div className="shrink-0 text-end">
              <p className="text-[19px] font-bold leading-none text-ink">
                <Num>{num(awarded)}</Num>
                <span className="text-[12px] font-semibold text-muted-foreground"> / {num(totalMarks)}</span>
              </p>
              <p className="mt-1 text-[10.5px] font-bold text-muted-foreground">
                {pendingCount > 0 ? `${num(pendingCount)} محتاج تصحيح` : "كل الأسئلة اتصححت"}
              </p>
            </div>
          </div>
          {failure && (
            <div className="mt-2.5">
              <FormError title={failure.title} hint={failure.hint} code={failure.code} onRetry={() => setFailure(null)} />
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-surface-2/40 px-3 py-3 sm:px-5">
          {q.isLoading ? (
            <Loading />
          ) : answers.length === 0 ? (
            <p className="px-2 py-6 text-[13px] text-muted-foreground">مفيش إجابات محفوظة للمحاولة دي.</p>
          ) : (
            <ul className="space-y-2.5">
              {answers.map((a: any, i: number) => {
                const max = Number(a.questions?.max_marks ?? 0);
                const given = marks[a.id] ?? a.awarded_marks ?? 0;
                const correct = a.questions?.correct_answer;
                const response = String(a.response ?? "").trim();
                const isEssay =
                  a.questions?.question_type === "essay" ||
                  (a.questions?.question_type !== "mcq" && a.questions?.question_type !== "true_false" && response.length > 24);
                const right = correct != null && correct !== "" && response === String(correct).trim();
                const needsReview = a.grading_status === "needs_review" && marks[a.id] == null && !saved[a.id];
                return (
                  <li
                    key={a.id}
                    className={cn(
                      "rounded-xl border bg-card p-3.5 shadow-soft sm:p-4",
                      needsReview ? "border-sun/60" : "border-border",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-[13.5px] font-bold leading-relaxed text-ink">
                        <Num className="me-1.5 text-muted-foreground">{num(i + 1)}.</Num>
                        {a.questions?.question_text}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Input
                          type="text"
                          dir="ltr"
                          inputMode="decimal"
                          aria-label="درجة السؤال"
                          className="h-10 w-16 rounded-lg border-border bg-background text-center text-[14px] font-bold tabular-nums"
                          value={toArabicDigits(String(given))}
                          onChange={(e) =>
                            setMarks({ ...marks, [a.id]: latinDigits(e.target.value).replace(/[^\d.]/g, "") })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void saveMark(a);
                          }}
                        />
                        <span className="text-[12px] font-semibold text-muted-foreground">
                          / {num(max)}
                        </span>
                      </div>
                    </div>

                    <div
                      className={cn(
                        "mt-2.5 rounded-lg border px-3 py-2.5",
                        isEssay ? "border-border bg-surface-2/50" : "border-border/70 bg-surface-2/30",
                      )}
                    >
                      <p className="mb-1 text-[10.5px] font-bold text-muted-foreground">إجابة الطالب</p>
                      {response ? (
                        <p
                          className={cn(
                            "whitespace-pre-wrap break-words text-ink",
                            isEssay ? "text-[13.5px] leading-[1.9]" : "text-[13px] font-bold leading-relaxed",
                          )}
                        >
                          {response}
                        </p>
                      ) : (
                        <p className="text-[13px] text-muted-foreground">ساب السؤال فاضي</p>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {correct != null && correct !== "" && !isEssay && (
                        <p className="flex min-w-0 items-baseline gap-1.5 text-[12px]">
                          <span className="text-muted-foreground">الصحيحة:</span>
                          <span className={cn("font-bold", right ? "text-success" : "text-danger-ink")}>
                            {correct}
                          </span>
                        </p>
                      )}
                      <div className="ms-auto flex items-center gap-2">
                        {saved[a.id] && !needsReview && (
                          <span className="text-[11px] font-bold text-success">اتحفظت</span>
                        )}
                        {needsReview && <span className="text-[11px] font-bold text-warning">محتاج تصحيح</span>}
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={saving === a.id}
                          aria-busy={saving === a.id || undefined}
                          className="h-9 rounded-lg px-3.5 text-[12px] font-bold"
                          onClick={() => void saveMark(a)}
                        >
                          {saving === a.id && <RefreshCcw className="me-1 size-3.5 animate-spin" />}
                          حفظ الدرجة
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* شريط سفلي ثابت: الإجمالي والانتقال */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-4 py-2.5 sm:px-5">
          <p className="text-[12px] font-semibold text-muted-foreground">
            الإجمالي <Num className="text-[14px] font-bold text-ink">{num(awarded)}</Num> من{" "}
            <Num>{num(totalMarks)}</Num>
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-10 rounded-lg px-2.5 text-[12px] font-bold text-danger-ink"
              disabled={deleting}
              onClick={removeAttempt}
            >
              {deleting ? <RefreshCcw className="me-1 size-3.5 animate-spin" /> : null}
              حذف المحاولة
            </Button>
            {onNext && (
              <Button size="sm" variant="outline" className="h-10 rounded-lg text-[12px] font-bold" onClick={onNext}>
                المحاولة اللي بعدها
              </Button>
            )}
            <Button size="sm" className="h-10 rounded-lg px-4 text-[12px] font-bold" onClick={onClose}>
              تم
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
