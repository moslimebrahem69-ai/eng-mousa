/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Phone, Plus, Power, RotateCcw, Search, Eye, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/brand";
import { Card, Field, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { arPlural, num } from "@/components/data-viz";
import { shortName } from "@/lib/identity";
import { createStudent, resetPassword, setAccountStatus } from "@/lib/accounts.functions";

export const Route = createFileRoute("/_authenticated/admin/students")({
  head: () => ({
    meta: pageMetadata(
      "إدارة الطلاب | Eng Mousa",
      "إضافة حسابات الطلاب ومتابعة حالة الحساب وكلمات المرور.",
      true,
    ),
  }),
  component: Students,
});

function genPassword() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => a[b % a.length]).join("");
}

function Students() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("");
  const [creating, setCreating] = useState(false);
  const [shown, setShown] = useState<{ title: string; value: string } | null>(null);
  const create = useServerFn(createStudent);
  const reset = useServerFn(resetPassword);
  const status = useServerFn(setAccountStatus);

  const q = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const [{ data: grades }, { data: roles }] = await Promise.all([
        supabase.from("grades").select("id, name").order("sort_order"),
        supabase.from("user_roles").select("user_id").eq("role", "student"),
      ]);
      const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
      // بنجيب بروفايلات الطلاب بس، بدل ما ننزّل كل البروفايلات ونفلتر في المتصفح.
      const { data: profiles } = ids.length
        ? await supabase
            .from("profiles")
            .select("*")
            .in("id", ids)
            .order("created_at", { ascending: false })
            .limit(500)
        : { data: [] as any[] };
      return { grades: grades ?? [], students: profiles ?? [] };
    },
  });

  const [f, setF] = useState({
    fullName: "",
    username: "",
    password: genPassword(),
    gradeId: "4",
    groupName: "",
  });

  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.isLoading || !q.data) return <Loading />;
  const gname = (id: number | null) => q.data.grades.find((g) => g.id === id)?.name ?? "—";
  const list = q.data.students.filter(
    (s) =>
      (!grade || String(s.grade_id) === grade) &&
      (!search || s.full_name?.includes(search) || s.username?.includes(search.toLowerCase())),
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create({ data: { ...f, gradeId: Number(f.gradeId), groupName: f.groupName || null } });

      setCreating(false);
      setShown({
        title: `بيانات دخول ${f.fullName}`,
        value: `اسم المستخدم: ${f.username.toLowerCase()}\nكلمة المرور: ${f.password}`,
      });
      setF({
        fullName: "",
        username: "",
        password: genPassword(),
        gradeId: f.gradeId,
        groupName: f.groupName,
      });
      qc.invalidateQueries({ queryKey: ["admin-students"] });
      toast.success("تم إضافة الطالب بنجاح!");
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageTitle
        title="إدارة الطلاب"
        sub={`${num(q.data.students.length)} ${arPlural(q.data.students.length, { one: "طالب مسجل", two: "طالبان مسجلان", few: "طلاب مسجلين", many: "طالب مسجل" })} بالمنصة`}
        action={
          <Button onClick={() => setCreating(true)} className="rounded-xl font-bold shadow-lift">
            <Plus className="ml-2 size-4" /> إضافة طالب جديد
          </Button>
        }
      />

      <Card className="p-4 rounded-2xl border border-border shadow-soft bg-card flex flex-wrap gap-3 items-center">
        <div className="relative min-w-64 flex-1">
          <Search className="absolute right-3.5 top-3.5 size-4 text-muted-foreground" />
          <Input
            className="h-11 pr-10 rounded-xl bg-background"
            placeholder="ابحث بالاسم أو اسم المستخدم..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NativeSelect
          className="w-auto h-11 rounded-xl bg-background font-medium"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="">جميع الصفوف الدراسية</option>
          {q.data.grades.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </NativeSelect>
      </Card>

      {list.length === 0 ? (
        <Empty title="مفيش طلاب مضافين" hint="ابدأ بإضافة أول طالب للمنصة من الزر بالأعلى." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((s) => (
            <Card
              key={s.id}
              className="p-5 rounded-2xl border border-border shadow-soft bg-card flex flex-col justify-between gap-4 hover:shadow-lift transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-foreground">{shortName(s.full_name)}</h3>
                    <StatusPill on={s.status === "active"} onLabel="نشط" offLabel="موقوف" />
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                    <span
                      className="font-mono bg-muted px-2 py-0.5 rounded-md text-foreground font-bold"
                      dir="ltr"
                    >
                      {s.username}
                    </span>
                    <span>·</span>
                    <span>{gname(s.grade_id)}</span>
                    {s.group_name && <span>· مجموعة: {s.group_name}</span>}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-3.5" />
                      <span dir="ltr">{s.phone || "—"}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      ولي الأمر: <span dir="ltr">{s.parent_phone || "—"}</span>
                    </span>
                  </p>
                </div>
              </div>


              <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl font-bold flex-1"
                  onClick={async () => {
                    const pw = genPassword();
                    if (!confirm(`هل أنت متأكد من تغيير كلمة السر لـ ${shortName(s.full_name)}؟`)) return;
                    try {
                      await reset({ data: { userId: s.id, password: pw } });
                      qc.invalidateQueries({ queryKey: ["admin-students"] });
                      setShown({
                        title: `كلمة السر الجديدة لـ ${shortName(s.full_name)}`,
                        value: `اسم المستخدم: ${s.username}\nكلمة المرور الجديدة: ${pw}`,
                      });
                      toast.success("تم تحديث كلمة المرور بنجاح");
                    } catch (err) {
                      toast.error(errMsg(err));
                    }
                  }}
                >
                  <RotateCcw className="ml-1.5 size-4" /> تغيير الباسورد
                </Button>

                <Button
                  size="sm"
                  variant={s.status === "active" ? "destructive" : "default"}
                  className="rounded-xl font-bold"
                  onClick={async () => {
                    try {
                      await status({ data: { userId: s.id, active: s.status !== "active" } });
                      qc.invalidateQueries({ queryKey: ["admin-students"] });
                      toast.success("تم تحديث حالة الحساب بنجاح");
                    } catch (err) {
                      toast.error(errMsg(err));
                    }
                  }}
                >
                  <Power className="ml-1.5 size-4" /> {s.status === "active" ? "إيقاف" : "تفعيل"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* نافذة إضافة طالب */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent dir="rtl" className="rounded-xl border border-border bg-card p-5">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">إضافة طالب جديد للمنصة</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4 mt-2">
            <Field label="الاسم الكامل للطالب">
              <Input
                required
                className="h-12 rounded-xl bg-background"
                placeholder="مثال: أحمد محمد علي"
                value={f.fullName}
                onChange={(e) => setF({ ...f, fullName: e.target.value })}
              />
            </Field>

            <Field
              label="اسم المستخدم (للطالب)"
              hint="حروف إنجليزية وأرقام بدون مسافات، مثال: ahmed4"
            >
              <Input
                dir="ltr"
                required
                className="h-12 rounded-xl bg-background"
                placeholder="ahmed4"
                value={f.username}
                onChange={(e) => setF({ ...f, username: e.target.value })}
              />
            </Field>

            <Field label="كلمة المرور">
              <Input
                dir="ltr"
                required
                minLength={6}
                className="h-12 rounded-xl bg-background"
                value={f.password}
                onChange={(e) => setF({ ...f, password: e.target.value })}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="الصف الدراسي">
                <NativeSelect
                  className="h-12 rounded-xl bg-background"
                  value={f.gradeId}
                  onChange={(e) => setF({ ...f, gradeId: e.target.value })}
                >
                  {q.data.grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="المجموعة (اختياري)">
                <Input
                  className="h-12 rounded-xl bg-background"
                  placeholder="مثال: مجموعة أ"
                  value={f.groupName}
                  onChange={(e) => setF({ ...f, groupName: e.target.value })}
                />
              </Field>
            </div>

            <Button type="submit" className="w-full h-12 rounded-xl font-bold shadow-lift mt-2">
              إنشاء حساب الطالب وحفظ البيانات
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* نافذة عرض البيانات المنسوخة */}
      <Dialog open={!!shown} onOpenChange={() => setShown(null)}>
        <DialogContent dir="rtl" className="rounded-3xl p-6 bg-card border border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">{shown?.title}</DialogTitle>
          </DialogHeader>
          <pre
            className="whitespace-pre-wrap rounded-lg border border-border bg-muted/50 p-4 text-base font-mono font-bold text-foreground"
            dir="ltr"
          >
            {shown?.value}
          </pre>
          <p className="text-xs text-muted-foreground">
            يمكنك نسخ هذه البيانات وإرسالها للطالب مباشرة عبر واتساب.
          </p>
          <Button
            className="w-full h-12 rounded-xl font-bold"
            onClick={() => {
              navigator.clipboard.writeText(shown?.value ?? "");
              toast.success("تم نسخ البيانات بنجاح!");
            }}
          >
            <Copy className="ml-2 size-4" /> نسخ البيانات الحافظة
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
