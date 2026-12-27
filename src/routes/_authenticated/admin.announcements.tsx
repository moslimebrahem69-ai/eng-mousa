import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Empty, ErrorState, Loading, PageTitle } from "@/components/brand";
import { Card, Field, NativeSelect } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/announcements")({
  head: () => ({ meta: pageMetadata("إعلانات الطلاب | Eng Mousa", "إنشاء الإعلانات وإدارة ظهورها لصف أو لكل الطلاب.", true) }),
  component: Announcements,
});

function Announcements() {
  const { data: me } = useMe();
  const [f, setF] = useState({ title: "", body: "", grade: "" });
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
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        <PageTitle title="الإعلانات" />
        {q.data.a.length === 0 ? (
          <Empty title="مفيش إعلانات" />
        ) : (
          <div className="space-y-2">
            {q.data.a.map((a) => (
              <Card key={a.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-navy">{a.title}</p>
                    <p className="text-xs font-bold text-primary">
                      {a.grade_id ? q.data.g.find((g) => g.id === a.grade_id)?.name : "كل الطلاب"}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {a.body}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Switch
                      checked={a.is_published}
                      aria-label="منشور"
                      onCheckedChange={async (v) => {
                        await supabase
                          .from("announcements")
                          .update({ is_published: v })
                          .eq("id", a.id);
                        q.refetch();
                      }}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="حذف"
                      onClick={async () => {
                        if (!confirm("حذف الإعلان نهائياً؟")) return;
                        const { error } = await supabase
                          .from("announcements")
                          .delete()
                          .eq("id", a.id);
                        if (error) {
                          toast.error(error.message);
                          return;
                        }
                        toast.success("تم حذف الإعلان");
                        q.refetch();
                      }}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
      <Card className="h-fit">
        <h2 className="mb-3 font-black text-navy">إعلان جديد</h2>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase.from("announcements").insert({
              title: f.title,
              body: f.body,
              grade_id: f.grade ? Number(f.grade) : null,
              created_by: me?.id ?? null,
            });
            if (error) return toast.error(error.message);
            toast.success("تم نشر الإعلان");
            setF({ title: "", body: "", grade: "" });
            q.refetch();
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
          <Button className="w-full">نشر</Button>
        </form>
      </Card>
    </div>
  );
}

