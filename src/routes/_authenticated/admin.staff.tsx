import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loading, PageTitle, StatusPill } from "@/components/brand";
import { Card, Field, NativeSelect, errMsg } from "@/components/forms";
import { supabase } from "@/integrations/supabase/client";
import { createStaff } from "@/lib/accounts.functions";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/admin/staff")({ component: Staff });

function Staff() {
  const { data: me } = useMe();
  const create = useServerFn(createStaff);
  const [f, setF] = useState({
    fullName: "",
    username: "",
    password: "",
    role: "teacher" as "teacher" | "admin",
  });
  const q = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("role", ["admin", "teacher"]);
      const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
      const { data: p } = ids.length
        ? await supabase.from("profiles").select("*").in("id", ids)
        : { data: [] as any[] };
      return (p ?? []).map((x) => ({
        ...x,
        roles: (roles ?? []).filter((r) => r.user_id === x.id).map((r) => r.role),
      }));
    },
  });
  if (!me?.isAdmin) return <p>للمسؤول فقط.</p>;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        <PageTitle title="المعلمين والمسؤولين" />
        {q.isLoading ? (
          <Loading />
        ) : (
          <div className="space-y-2">
            {q.data?.map((s) => (
              <Card key={s.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-bold text-navy">{s.full_name}</p>
                  <p className="text-sm text-muted-foreground" dir="ltr">
                    {s.username}
                  </p>
                </div>
                <StatusPill on={s.roles.includes("admin")} onLabel="مسؤول" offLabel="مدرس" />
              </Card>
            ))}
          </div>
        )}
      </div>
      <Card className="h-fit">
        <h2 className="mb-3 font-black text-navy">إضافة حساب</h2>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await create({ data: f });
              toast.success("تم إنشاء الحساب");
              setF({ fullName: "", username: "", password: "", role: "teacher" });
              q.refetch();
            } catch (err) {
              toast.error(errMsg(err));
            }
          }}
        >
          <Field label="الاسم">
            <Input
              required
              value={f.fullName}
              onChange={(e) => setF({ ...f, fullName: e.target.value })}
            />
          </Field>
          <Field label="اسم المستخدم">
            <Input
              dir="ltr"
              required
              value={f.username}
              onChange={(e) => setF({ ...f, username: e.target.value })}
            />
          </Field>
          <Field label="كلمة المرور">
            <Input
              dir="ltr"
              type="password"
              minLength={6}
              required
              value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })}
            />
          </Field>
          <Field label="الدور">
            <NativeSelect
              value={f.role}
              onChange={(e) => setF({ ...f, role: e.target.value as any })}
            >
              <option value="teacher">مدرس</option>
              <option value="admin">مسؤول</option>
            </NativeSelect>
          </Field>
          <Button className="w-full">إنشاء</Button>
        </form>
      </Card>
    </div>
  );
}
