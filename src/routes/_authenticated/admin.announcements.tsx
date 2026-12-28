import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { FormError, SubmitButton } from "@/components/form-state";
import { copyAnnouncementForm, errorDetail } from "@/lib/errors";
import { Megaphone, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminHeader, EmptyRow, IconAction, Panel } from "@/components/admin/kit";
import { counted } from "@/components/data-viz";
import { arabicText } from "@/lib/text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ErrorState, Loading } from "@/components/brand";
import { Field, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { pageMetadata } from "@/lib/seo";
import { confirmAction } from "@/components/confirm";

export const Route = createFileRoute("/_authenticated/admin/announcements")({
  head: () => ({ meta: pageMetadata("إعلانات الطلاب | Eng Mousa", "إنشاء الإعلانات وإدارة ظهورها لصف أو لكل الطلاب.", true) }),
  component: Announcements,
});

function Announcements() {
  const { data: me } = useMe();
  const [f, setF] = useState({ title: "", body: "", grade: "" });
  const [composing, setComposing] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);
  const q = useQuery({
    queryKey: ["admin-ann"],
    queryFn: async () => {
      const [a, g] = await Promise.all([
        supabase.from("announcements").select("*").order("created_at", { ascending: false }),
        supabase.from("grades").select("id, name").order("sort_order"),
      ]);
      return { a: a.data ?? [], g: g.data ?? [] };
    },
  });
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  return (
    <div className="space-y-2.5">
      <AdminHeader
        title="الإعلانات"
        sub={counted(q.data.a.length, { one: "إعلان واحد", two: "إعلانان", few: "إعلانات", many: "إعلان" })}
        actions={
          <Button size="sm" className="h-9 rounded-lg text-[12px] font-bold" onClick={() => setComposing(true)}>
            <Megaphone className="size-4" /> إعلان جديد
          </Button>
        }
      />

      <Panel>
        {q.data.a.length === 0 ? (
          <EmptyRow
            title="مفيش إعلانات"
            hint="اكتب أول إعلان من زر «إعلان جديد»، وهيظهر للطلاب على طول بعد النشر."
            icon={<Megaphone className="size-4" />}
          />
        ) : (
          <ul>
            {q.data.a.map((a, i: number) => (
              <li
                key={a.id}
                className="row-enter border-b border-border/60 last:border-0"
                style={{ "--i": Math.min(i, 13) } as CSSProperties}
              >
                <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-ink">{arabicText(a.title)}</p>
                    <p className="mt-0.5 text-[10.5px] font-bold text-primary">
                      {a.grade_id ? q.data.g.find((g) => g.id === a.grade_id)?.name : "كل الطلاب"}
                    </p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line text-[11.5px] leading-relaxed text-muted-foreground">
                      {arabicText(a.body)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Switch
                      checked={a.is_published}
                      aria-label="منشور"
                      onCheckedChange={async (v) => {
                        await supabase.from("announcements").update({ is_published: v }).eq("id", a.id);
                        q.refetch();
                      }}
                    />
                    <IconAction
                      label={`حذف ${arabicText(a.title)}`}
                      tone="danger"
                      onClick={async () => {
                        if (!(await confirmAction("هيتحذف الإعلان نهائياً.", { confirmLabel: "احذف" }))) return;
                        const { error } = await supabase.from("announcements").delete().eq("id", a.id);
                        if (error) return toast.error(error.message);
                        toast.success("تم حذف الإعلان");
                        q.refetch();
                      }}
                    >
                      <Trash2 className="size-4" />
                    </IconAction>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent dir="rtl" className="rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-bold text-ink">إعلان جديد</DialogTitle>
          </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pending) return;
            setFailure(null);
            setPending(true);
            try {
              const { error } = await supabase.from("announcements").insert({
                title: f.title,
                body: f.body,
                grade_id: f.grade ? Number(f.grade) : null,
                created_by: me?.id ?? null,
              });
              if (error) throw error;
              toast.success("تم نشر الإعلان");
              setF({ title: "", body: "", grade: "" });
              setComposing(false);
              q.refetch();
            } catch (err) {
              setFailure(errorDetail(err, copyAnnouncementForm));
            } finally {
              setPending(false);
            }
          }}
        >
          <Field label="العنوان">
            <Input
              required
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
            />
          </Field>
          <Field label="النص">
            <Textarea
              required
              rows={4}
              value={f.body}
              onChange={(e) => setF({ ...f, body: e.target.value })}
            />
          </Field>
          <Field label="موجه لـ">
            <NativeSelect value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>
              <option value="">كل الطلاب</option>
              {q.data.g.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          {failure && (
            <FormError title={failure.title} hint={failure.hint} code={failure.code} onRetry={() => setFailure(null)} />
          )}
          <SubmitButton pending={pending} pendingLabel="بننشر الإعلان…" className="mt-1 h-11">
            نشر
          </SubmitButton>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

