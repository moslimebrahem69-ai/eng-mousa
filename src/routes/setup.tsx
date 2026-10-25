import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Card, errMsg } from "@/components/forms";
import { Logo, Loading } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { bootstrapAdmin } from "@/lib/accounts.functions";
import { usernameToEmail } from "@/lib/identity";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "إعداد المنصة | Eng Mousa" },
      { name: "description", content: "إنشاء حساب المسؤول الأول لمنصة Eng Mousa." },
      { property: "og:title", content: "إعداد المنصة | Eng Mousa" },
      { property: "og:description", content: "إعداد أول حساب مسؤول." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Setup,
});

function Setup() {
  const navigate = useNavigate();
  const create = useServerFn(bootstrapAdmin);
  const exists = useQuery({
    queryKey: ["admin-exists"],
    queryFn: async () => (await supabase.rpc("admin_exists")).data ?? true,
  });
  const [f, setF] = useState({ fullName: "م. موسى بخيت", username: "", password: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await create({ data: f });
      await supabase.auth.signInWithPassword({
        email: usernameToEmail(f.username),
        password: f.password,
      });
      toast.success("تم إنشاء حساب المسؤول");
      navigate({ to: "/admin" });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-8">
      <Logo />
      <div className="my-auto py-10">
        {exists.isLoading ? (
          <Loading />
        ) : exists.data ? (
          <Card className="text-center">
            <ShieldCheck className="mx-auto size-10 text-success" />
            <h1 className="mt-3 text-xl font-black text-navy">المنصة متجهزة بالفعل</h1>
            <p className="mt-1 text-muted-foreground">
              تم إنشاء حساب المسؤول. سجّل دخولك من صفحة الدخول.
            </p>
            <Button asChild className="mt-5">
              <Link to="/login">تسجيل الدخول</Link>
            </Button>
          </Card>
        ) : (
          <Card>
            <h1 className="text-2xl font-black text-navy">إعداد حساب المسؤول</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              الخطوة دي بتتعمل مرة واحدة بس. بعدها الصفحة دي هتتقفل.
            </p>
            <form onSubmit={submit} className="mt-5 space-y-4">
              <Field label="الاسم الكامل">
                <Input
                  required
                  value={f.fullName}
                  onChange={(e) => setF({ ...f, fullName: e.target.value })}
                />
              </Field>
              <Field label="اسم المستخدم" hint="حروف إنجليزي صغيرة وأرقام، مثال: mousa">
                <Input
                  dir="ltr"
                  required
                  value={f.username}
                  onChange={(e) => setF({ ...f, username: e.target.value })}
                />
              </Field>
              <Field label="كلمة المرور" hint="6 حروف على الأقل">
                <Input
                  dir="ltr"
                  type="password"
                  required
                  minLength={6}
                  value={f.password}
                  onChange={(e) => setF({ ...f, password: e.target.value })}
                />
              </Field>
              <Button className="w-full" size="lg" disabled={busy}>
                إنشاء الحساب
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
