import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, KeyRound, Plus, Power, RotateCcw, Search, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, Loading, PageTitle, StatusPill } from "@/components/brand";
import { Card, Field, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import {
  createStudent,
  generateAccessCode,
  resetPassword,
  setAccountStatus,
} from "@/lib/accounts.functions";

export const Route = createFileRoute("/_authenticated/admin/students")({ component: Students });

function genPassword() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => a[b % a.length]).join("");
}

function Students() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("");
  const [creating, setCreating] = useState(false);
  const [codesFor, setCodesFor] = useState<any>(null);
  const [shown, setShown] = useState<{ title: string; value: string } | null>(null);
  const create = useServerFn(createStudent);
  const reset = useServerFn(resetPassword);
  const status = useServerFn(setAccountStatus);

  const q = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const [{ data: grades }, { data: roles }, { data: profiles }] = await Promise.all([
        supabase.from("grades").select("id, name").order("sort_order"),
        supabase.from("user_roles").select("user_id").eq("role", "student"),
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      ]);
      const ids = new Set((roles ?? []).map((r) => r.user_id));
      return { grades: grades ?? [], students: (profiles ?? []).filter((p) => ids.has(p.id)) };
    },
  });
  const [f, setF] = useState({
    fullName: "",
    username: "",
    password: genPassword(),
    gradeId: "4",
    groupName: "",
  });

  if (q.isLoading || !q.data) return <Loading />;
  const gname = (id: number | null) => q.data.grades.find((g) => g.id === id)?.name ?? "—";
  const list = q.data.students.filter(
    (s) =>
      (!grade || String(s.grade_id) === grade) &&
      (!search || s.full_name.includes(search) || s.username.includes(search.toLowerCase())),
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
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div>
      <PageTitle
        title="الطلاب والأكواد"
        sub={`${q.data.students.length} طالب`}
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus /> طالب جديد
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute right-3 top-3.5 size-4 text-muted-foreground" />
          <Input
            className="h-11 pr-9"
            placeholder="ابحث بالاسم أو اسم المستخدم"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NativeSelect className="w-auto" value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">كل الصفوف</option>
          {q.data.grades.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      {list.length === 0 ? (
        <Empty title="مفيش طلاب" hint="ابدأ بإضافة أول طالب." />
      ) : (
        <div className="space-y-2">
          {list.map((s) => (
            <Card key={s.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-navy">
                  {s.full_name}{" "}
                  <StatusPill on={s.status === "active"} onLabel="نشط" offLabel="موقوف" />
                </p>
                <p className="text-sm text-muted-foreground">
                  <span dir="ltr">{s.username}</span> · {gname(s.grade_id)}
                  {s.group_name ? ` · ${s.group_name}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => setCodesFor(s)}>
                  <KeyRound /> الأكواد
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const pw = genPassword();
                    if (!confirm(`عمل كلمة سر جديدة لـ ${s.full_name}؟`)) return;
                    try {
                      await reset({ data: { userId: s.id, password: pw } });
                      setShown({
                        title: "كلمة السر الجديدة",
                        value: `اسم المستخدم: ${s.username}\nكلمة المرور: ${pw}`,
                      });
                    } catch (err) {
                      toast.error(errMsg(err));
                    }
                  }}
                >
                  <RotateCcw /> كلمة سر
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await status({ data: { userId: s.id, active: s.status !== "active" } });
                      qc.invalidateQueries({ queryKey: ["admin-students"] });
                      toast.success("تم التحديث");
                    } catch (err) {
                      toast.error(errMsg(err));
                    }
                  }}
                >
                  <Power /> {s.status === "active" ? "إيقاف" : "تفعيل"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>إضافة طالب</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <Field label="الاسم الكامل">
              <Input
                required
                value={f.fullName}
                onChange={(e) => setF({ ...f, fullName: e.target.value })}
              />
            </Field>
            <Field label="اسم المستخدم (فريد)" hint="حروف إنجليزي وأرقام، مثال: ahmed.ali4">
              <Input
                dir="ltr"
                required
                value={f.username}
                onChange={(e) => setF({ ...f, username: e.target.value })}
              />
            </Field>
            <Field label="كلمة المرور المبدئية">
              <Input
                dir="ltr"
                required
                minLength={6}
                value={f.password}
                onChange={(e) => setF({ ...f, password: e.target.value })}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="الصف">
                <NativeSelect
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
                  value={f.groupName}
                  onChange={(e) => setF({ ...f, groupName: e.target.value })}
                />
              </Field>
            </div>
            <Button className="w-full">إنشاء الحساب</Button>
          </form>
        </DialogContent>
      </Dialog>

      {codesFor && (
        <CodesDialog student={codesFor} onClose={() => setCodesFor(null)} onShow={setShown} />
      )}

      <Dialog open={!!shown} onOpenChange={() => setShown(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{shown?.title}</DialogTitle>
          </DialogHeader>
          <pre
            className="whitespace-pre-wrap rounded-2xl bg-surface p-4 text-lg font-black text-navy"
            dir="ltr"
          >
            {shown?.value}
          </pre>
          <p className="text-sm text-muted-foreground">
            انسخ البيانات دي دلوقتي وسلّمها للطالب — مش هتظهر تاني.
          </p>
          <Button
            onClick={() => {
              navigator.clipboard.writeText(shown?.value ?? "");
              toast.success("تم النسخ");
            }}
          >
            <Copy /> نسخ
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CodesDialog({
  student,
  onClose,
  onShow,
}: {
  student: any;
  onClose: () => void;
  onShow: (v: { title: string; value: string }) => void;
}) {
  const gen = useServerFn(generateAccessCode);
  const [days, setDays] = useState("30");
  const codes = useQuery({
    queryKey: ["codes", student.id],
    queryFn: async () =>
      (
        await supabase
          .from("access_codes")
          .select("*")
          .eq("student_id", student.id)
          .order("created_at", { ascending: false })
      ).data ?? [],
  });
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>أكواد دخول {student.full_name}</DialogTitle>
        </DialogHeader>
        <div className="flex gap-2">
          <NativeSelect value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">صالح أسبوع</option>
            <option value="30">صالح شهر</option>
            <option value="120">صالح ترم</option>
            <option value="365">صالح سنة</option>
          </NativeSelect>
          <Button
            onClick={async () => {
              try {
                const r = await gen({ data: { studentId: student.id, days: Number(days) } });
                onShow({ title: `كود دخول ${student.full_name}`, value: r.code });
                codes.refetch();
              } catch (err) {
                toast.error(errMsg(err));
              }
            }}
          >
            <Plus /> كود جديد
          </Button>
        </div>
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {(codes.data ?? []).map((c) => {
            const expired = c.expires_at && new Date(c.expires_at) < new Date();
            return (
              <li
                key={c.id}
                className="flex items-center justify-between rounded-xl bg-surface p-3 text-sm"
              >
                <div>
                  <p className="font-bold" dir="ltr">
                    ••••-•{c.code_hint}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {c.revoked ? "ملغي" : expired ? "منتهي" : "صالح"} ·{" "}
                    {c.redeemed_at ? `استُخدم ${c.use_count} مرة` : "لم يُستخدم"}
                    {c.expires_at && ` · حتى ${new Date(c.expires_at).toLocaleDateString("ar-EG")}`}
                  </p>
                </div>
                {!c.revoked && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const { error } = await supabase
                        .from("access_codes")
                        .update({ revoked: true })
                        .eq("id", c.id);
                      if (error) toast.error(error.message);
                      else {
                        toast.success("تم إلغاء الكود");
                        codes.refetch();
                      }
                    }}
                  >
                    <Ban /> إلغاء
                  </Button>
                )}
              </li>
            );
          })}
          {codes.data?.length === 0 && (
            <li className="text-sm text-muted-foreground">مفيش أكواد.</li>
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
