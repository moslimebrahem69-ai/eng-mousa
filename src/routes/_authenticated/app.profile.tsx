import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Field, errMsg } from "@/components/forms";
import { Loading } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useSignOut } from "@/hooks/use-me";
import { shortName, usernameToEmail } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/app/profile")({
  head: () => ({ meta: pageMetadata("حساب الطالب | Eng Mousa", "بيانات حسابك وتغيير كلمة المرور.", true) }),
  component: Profile,
});

function Profile() {
  const { data: me } = useMe();
  const signOut = useSignOut();
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  if (!me) return <Loading />;
  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (cur) {
        const { error } = await supabase.auth.signInWithPassword({
          email: usernameToEmail(me.username),
          password: cur,
        });
        if (error) throw new Error("كلمة السر الحالية غير صحيحة");
      }
      const { error } = await supabase.auth.updateUser({
        password: pw,
        ...(cur ? { current_password: cur } : {}),
      } as any);
      if (error) throw error;
      toast.success("تم تغيير كلمة السر");
      setCur("");
      setPw("");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <section className="relative overflow-hidden rounded-[26px] bg-hero p-5 text-navy-foreground shadow-float animate-rise">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="relative flex items-center gap-3.5">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white/12 text-[17px] font-bold text-navy-foreground">
            {shortName(me.full_name).slice(0, 1)}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[19px] font-bold leading-tight text-navy-foreground">
              {shortName(me.full_name)}
            </h1>
            <p className="mt-0.5 text-[12px] font-semibold text-navy-foreground/70" dir="ltr">
              @{me.username}
            </p>
          </div>
        </div>
      </section>
      <Card>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold text-muted-foreground">الاسم</dt>
            <dd className="font-bold text-navy">{shortName(me.full_name)}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold text-muted-foreground">اسم المستخدم</dt>
            <dd className="font-bold text-navy" dir="ltr">
              {me.username}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold text-muted-foreground">الصف</dt>
            <dd className="font-bold text-navy">{me.gradeName ?? "—"}</dd>
          </div>
          {me.group_name && (
            <div>
              <dt className="text-xs font-bold text-muted-foreground">المجموعة</dt>
              <dd className="font-bold text-navy">{me.group_name}</dd>
            </div>
          )}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">لتعديل الاسم أو الصف كلّم المدرس.</p>
      </Card>
      <Card>
        <h2 className="mb-1 font-black text-navy">تغيير كلمة السر</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          لو دخلت بالكود، تقدر تعمل كلمة سر عشان تدخل بيها بعد كده باسم المستخدم.
        </p>
        <form onSubmit={change} className="space-y-3">
          <Field label="كلمة السر الحالية" hint="سيبها فاضية لو دخلت بالكود ومعندكش كلمة سر">
            <Input dir="ltr" type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Field label="كلمة السر الجديدة">
            <Input
              dir="ltr"
              type="password"
              required
              minLength={6}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </Field>
          <Button disabled={busy}>حفظ</Button>
        </form>
      </Card>
      <Button variant="outline" className="w-full" onClick={signOut}>
        تسجيل الخروج
      </Button>
    </div>
  );
}

