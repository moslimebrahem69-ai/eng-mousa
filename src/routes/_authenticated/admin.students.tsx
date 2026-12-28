/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { Copy, MoreVertical, Plus, Power, RotateCcw, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminHeader, EmptyRow, Panel } from "@/components/admin/kit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, SubmitButton } from "@/components/form-state";
import { ErrorState, Loading, StatusPill } from "@/components/brand";
import { Field, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { pageMetadata } from "@/lib/seo";
import { copyStudentForm, errorDetail } from "@/lib/errors";
import { counted, toArabicDigits } from "@/components/data-viz";
import { normalizeEgyptPhone, shortName } from "@/lib/identity";
import { createStudent, resetPassword, setAccountStatus } from "@/lib/accounts.functions";
import { confirmAction } from "@/components/confirm";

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
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ title: string; hint: string; code?: string | undefined } | null>(null);
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("");
  const [creating, setCreating] = useState(false);
  const [shown, setShown] = useState<{ title: string; username: string; password: string } | null>(null);
  const create = useServerFn(createStudent);
  const reset = useServerFn(resetPassword);
  const status = useServerFn(setAccountStatus);

  const q = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const [{ data: grades }, { data: roles }] = await Promise.all([
        supabase.from("grades").select("id, name").order("sort_order"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      const byUser = new Map<string, string[]>();
      for (const r of roles ?? []) {
        const key = (r as any).user_id as string;
        byUser.set(key, [...(byUser.get(key) ?? []), (r as any).role as string]);
      }
      // كل البروفايلات، ما عدا المدرسين والمسؤولين: الطلاب + أي حساب لسه من غير دور،
      // عشان الحساب اللي ملوش صلاحيات يظهر في القايمة بحالته بدل ما يختفي.
      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      const students = (profiles ?? [])
        .map((p: any) => ({ ...p, roles: byUser.get(p.id) ?? [] }))
        .filter((p: any) => !p.roles.some((r: string) => r === "admin" || r === "teacher"));
      return { grades: grades ?? [], students };
    },
  });

  const [f, setF] = useState({
    fullName: "",
    username: "",
    password: genPassword(),
    gradeId: "4",
    groupName: "",
    phone: "",
    parentPhone: "",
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
    if (pending) return;
    setFailure(null);
    setPending(true);
    try {
      await create({
        data: {
          ...f,
          gradeId: Number(f.gradeId),
          groupName: f.groupName || null,
          phone: normalizeEgyptPhone(f.phone) || null,
          parentPhone: normalizeEgyptPhone(f.parentPhone) || null,
        },
      });

      setCreating(false);
      setShown({
        title: `بيانات دخول ${f.fullName}`,
        username: f.username.toLowerCase(),
        password: f.password,
      });
      setF({
        fullName: "",
        username: "",
        password: genPassword(),
        gradeId: f.gradeId,
        groupName: f.groupName,
        phone: "",
        parentPhone: "",
      });
      qc.invalidateQueries({ queryKey: ["admin-students"] });
      toast.success("تم إضافة الطالب بنجاح!");
    } catch (err) {
      setFailure(errorDetail(err, copyStudentForm));
    } finally {
      setPending(false);
    }
  };

  const roleless = list.filter((x: any) => x.roles.length === 0).length;

  return (
    <div className="space-y-2.5">
      <AdminHeader
        title="الطلاب"
        sub={`${counted(q.data.students.length, { one: "طالب واحد", two: "طالبان", few: "طلاب", many: "طالب" })}${roleless ? ` · ${counted(roleless, { one: "حساب واحد من غير صلاحيات", two: "حسابان من غير صلاحيات", few: "حسابات من غير صلاحيات", many: "حساب من غير صلاحيات" })}` : ""}`}
        actions={
          <Button onClick={() => setCreating(true)} size="sm" className="h-9 rounded-lg text-[12px] font-bold">
            <Plus className="size-4" /> طالب جديد
          </Button>
        }
      />

      <Panel bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 p-2.5">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="h-9 rounded-lg bg-background pr-9 text-[13px]"
              placeholder="ابحث بالاسم أو المستخدم"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <NativeSelect
            className="h-9 w-auto rounded-lg bg-background text-[12.5px] font-semibold"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
          >
            <option value="">كل الصفوف</option>
            {q.data.grades.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </NativeSelect>
        </div>

        {list.length === 0 ? (
          <EmptyRow
            title={q.data.students.length ? "مفيش نتيجة للبحث ده" : "مفيش طلاب لسه"}
            hint={q.data.students.length ? "جرّب اسم تاني أو غيّر الصف." : "ابدأ بإضافة أول طالب من زر «طالب جديد»."}
            icon={<Users className="size-4" />}
          />
        ) : (
          <ul>
            {list.map((s: any, i: number) => {
              const isRoleless = s.roles.length === 0;
              return (
                <li
                  key={s.id}
                  className="row-enter border-b border-border/60 last:border-0"
                  style={{ "--i": Math.min(i, 12) } as CSSProperties}
                >
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-bold text-ink" title={s.full_name}>{s.full_name}</span>
                        {isRoleless ? (
                          <span className="shrink-0 rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-bold text-danger-ink">
                            بدون صلاحيات
                          </span>
                        ) : (
                          <StatusPill on={s.status === "active"} onLabel="نشط" offLabel="موقوف" />
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span dir="ltr" className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-ink">
                          {s.username}
                        </span>
                        <span>{gname(s.grade_id)}</span>
                        {s.group_name && <span>· {s.group_name}</span>}
                        <span dir="ltr" className="tabular-nums">
                          {s.phone ? toArabicDigits(s.phone) : "—"}
                        </span>
                        {s.parent_phone && (
                          <span className="hidden sm:inline">
                            ولي الأمر: <span dir="ltr" className="tabular-nums">{toArabicDigits(s.parent_phone)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`إجراءات ${s.full_name}`}
                            className="grid size-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <MoreVertical className="size-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-48">
                          <DropdownMenuItem
                            className="gap-2 text-[12.5px] font-semibold"
                            onSelect={async () => {
                              const pw = genPassword();
                              if (!(await confirmAction(`هل أنت متأكد من تغيير كلمة السر لـ ${s.full_name}؟`, { confirmLabel: "غيّرها", tone: "primary" }))) return;
                              try {
                                await reset({ data: { userId: s.id, password: pw } });
                                qc.invalidateQueries({ queryKey: ["admin-students"] });
                                setShown({
                                  title: `كلمة سر جديدة لـ ${s.full_name}`,
                                  username: s.username,
                                  password: pw,
                                });
                                toast.success("تم تحديث كلمة المرور بنجاح");
                              } catch (err) {
                                toast.error(errMsg(err));
                              }
                            }}
                          >
                            <RotateCcw className="size-4" /> تغيير كلمة السر
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-[12.5px] font-semibold text-danger-ink"
                            onSelect={async () => {
                              try {
                                await status({ data: { userId: s.id, active: s.status !== "active" } });
                                qc.invalidateQueries({ queryKey: ["admin-students"] });
                                toast.success("تم تحديث حالة الحساب بنجاح");
                              } catch (err) {
                                toast.error(errMsg(err));
                              }
                            }}
                          >
                            <Power className="size-4" /> {s.status === "active" ? "إيقاف الحساب" : "تفعيل الحساب"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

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
              <Field label="رقم هاتف الطالب">
                <Input
                  dir="ltr"
                  required
                  inputMode="numeric"
                  maxLength={16}
                  pattern="(\+?20|0)?1[0125][0-9]{8}"
                  title="01xxxxxxxxx أو +201xxxxxxxxx"
                  className="h-12 rounded-xl bg-background text-start"
                  placeholder="01xxxxxxxxx أو +201xxxxxxxxx"
                  value={f.phone}
                  onChange={(e) => setF({ ...f, phone: e.target.value })}
                />
              </Field>
              <Field label="رقم ولي الأمر (اختياري)">
                <Input
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={16}
                  pattern="(\+?20|0)?1[0125][0-9]{8}"
                  title="01xxxxxxxxx أو +201xxxxxxxxx"
                  className="h-12 rounded-xl bg-background text-start"
                  placeholder="01xxxxxxxxx أو +201xxxxxxxxx"
                  value={f.parentPhone}
                  onChange={(e) => setF({ ...f, parentPhone: e.target.value })}
                />
              </Field>
            </div>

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

            {failure && (
              <FormError
                title={failure.title}
                hint={failure.hint}
                code={failure.code}
                onRetry={() => setFailure(null)}
              />
            )}
            <SubmitButton pending={pending} pendingLabel="بنعمل الحساب…" className="mt-2">
              إنشاء حساب الطالب وحفظ البيانات
            </SubmitButton>
          </form>
        </DialogContent>
      </Dialog>

      {/* نافذة عرض البيانات المنسوخة */}
      <Dialog open={!!shown} onOpenChange={() => setShown(null)}>
        <DialogContent dir="rtl" className="rounded-3xl border border-border bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-black leading-snug text-ink">{shown?.title}</DialogTitle>
          </DialogHeader>

          <div className="mt-1 space-y-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3 py-2">
              <span className="text-[11.5px] font-semibold text-muted-foreground">اسم المستخدم</span>
              <span dir="ltr" className="font-mono text-[13px] font-bold text-ink">{shown?.username}</span>
            </div>

            <div className="rounded-xl border border-primary/25 bg-primary-soft/50 px-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11.5px] font-semibold text-primary-deep">كلمة السر</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(shown?.password ?? "");
                    toast.success("تم نسخ كلمة السر");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-card px-2 py-1 text-[11.5px] font-bold text-primary-deep shadow-soft"
                >
                  <Copy className="size-3.5" /> نسخ
                </button>
              </div>
              <p
                dir="ltr"
                className="mt-1.5 select-all break-all text-center font-mono text-[24px] font-black leading-tight tracking-wider text-ink"
              >
                {shown?.password}
              </p>
            </div>
          </div>

          <p className="mt-1 rounded-lg bg-sun/20 px-3 py-2 text-[12px] font-semibold leading-relaxed text-sun-ink">
            كلمة السر دي مش هتظهر تاني. انسخها أو ابعتها للطالب دلوقتي.
          </p>

          <Button
            className="h-11 w-full rounded-xl font-bold"
            onClick={() => {
              navigator.clipboard.writeText(
                `اسم المستخدم: ${shown?.username}\nكلمة السر: ${shown?.password}`,
              );
              toast.success("تم نسخ البيانات");
            }}
          >
            <Copy className="ms-2 size-4" /> نسخ البيانات كلها
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
