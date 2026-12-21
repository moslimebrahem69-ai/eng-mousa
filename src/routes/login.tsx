/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, MessageCircle, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms";
import { Logo, PageTitle } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { CONTACT, normalizeAccessCode, usernameToEmail } from "@/lib/identity";
import { redeemAccessCode } from "@/lib/accounts.functions";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    code: typeof search["code"] === "string" ? search["code"] : undefined,
  }),
  head: () => ({
    meta: pageMetadata(
      "تسجيل الدخول | Eng Mousa",
      "ادخل إلى دروسك وملفاتك واختباراتك التعليمية باسم المستخدم أو كود الدخول.",
      true,
    ),
  }),
  component: Login,
});

async function routeAfterLogin(navigate: ReturnType<typeof useNavigate>) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  const [{ data: roles }, { data: prof }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", u.user.id),
    supabase.from("profiles").select("status").eq("id", u.user.id).maybeSingle(),
  ]);
  if (!prof || prof.status !== "active") {
    await supabase.auth.signOut();
    throw new Error("الحساب غير مفعل. تواصل مع المدرس.");
  }
  const staff = (roles ?? []).some((r) => r.role === "admin" || r.role === "teacher");
  navigate({ to: staff ? "/admin" : "/app", replace: true });
}

function Login() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const redeem = useServerFn(redeemAccessCode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState(search.code ?? "");
  const [method, setMethod] = useState<"password" | "code">(search.code ? "code" : "password");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (search.code) {
      setAccessCode(search.code);
      setMethod("code");
    }
  }, [search.code]);

  const onLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const inputVal = username.trim().toLowerCase();
      let loginEmail = inputVal;

      if (!inputVal.includes("@")) {
        if (inputVal === "mousa" || inputVal === "admin") {
          loginEmail = `${inputVal}@engmousa.local`;
        } else {
          loginEmail = usernameToEmail(inputVal);
        }
      }

      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (authErr) throw new Error("اسم المستخدم أو كلمة المرور غير صحيحة");

      await routeAfterLogin(navigate);
      toast.success("أهلاً بيك يا بشمهندس! 👋");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setBusy(false);
    }
  };

  const onCodeLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { tokenHash } = await redeem({ data: { code: normalizeAccessCode(accessCode) } });
      const { error: verifyError } = await supabase.auth.verifyOtp({
        type: "magiclink",
        token_hash: tokenHash,
      });
      if (verifyError) throw new Error("الكود انتهت صلاحيته. اطلب كوداً جديداً من المدرس.");
      await routeAfterLogin(navigate);
      toast.success("تم تسجيل الدخول بالكود");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "تعذر تسجيل الدخول بالكود");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-8 md:py-5">
        <Logo />
        <Button asChild variant="outline" size="sm">
          <Link to="/">الرئيسية</Link>
        </Button>
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-5 px-4 pb-8 md:px-8 lg:min-h-[calc(100dvh-88px)] lg:grid-cols-2 lg:gap-14">
        <section className="hidden items-center lg:flex">
          <div className="grid w-full grid-cols-[0.86fr_1.14fr] items-center gap-6">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-border bg-card p-2">
              <img src="/mousa-bekhit.jpg" alt="المهندس موسى بخيت" className="size-full rounded-lg object-cover object-top" />
            </div>
            <div>
              <p className="text-sm font-bold text-primary">منصة م. موسى بخيت</p>
              <h2 className="mt-2 text-4xl font-black leading-tight text-navy">
                مكان واحد<br />لدروسك ونتايجك
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                تعلم الكمبيوتر بخطوات واضحة، وارجع لملفاتك واختباراتك وقت ما تحب.
              </p>
              <div className="mt-6 flex items-center gap-3 text-sm font-bold text-navy">
                <span className="grid size-10 place-items-center rounded-lg bg-accent text-primary">
                  <UserRound className="size-5" />
                </span>
                حساب خاص لكل طالب
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-8">
            <div className="mb-5 lg:hidden">
              <p className="text-xs font-bold text-primary">منصة م. موسى بخيت</p>
              <h1 className="mt-1 text-2xl font-black text-navy">تسجيل الدخول</h1>
            </div>
            <div className="hidden lg:block">
              <PageTitle title="أهلاً بعودتك" sub="سجّل دخولك لمتابعة رحلتك التعليمية." />
            </div>
            <div className="mb-5 grid grid-cols-2 rounded-lg bg-muted p-1" role="tablist" aria-label="طريقة تسجيل الدخول">
              <Button
                type="button"
                variant={method === "password" ? "default" : "ghost"}
                role="tab"
                aria-selected={method === "password"}
                onClick={() => { setMethod("password"); setError(null); }}
              >
                <UserRound /> اسم المستخدم
              </Button>
              <Button
                type="button"
                variant={method === "code" ? "default" : "ghost"}
                role="tab"
                aria-selected={method === "code"}
                onClick={() => { setMethod("code"); setError(null); }}
              >
                <KeyRound /> كود أو QR
              </Button>
            </div>

            {method === "password" ? (
              <form onSubmit={onLogin} className="space-y-4" role="tabpanel">
                <Field label="اسم المستخدم">
                  <Input
                    className="h-12 bg-background font-mono text-base"
                    dir="ltr"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثال: ahmed4"
                  />
                </Field>
                <Field label="كلمة المرور">
                  <Input
                    className="h-12 bg-background font-mono text-base"
                    dir="ltr"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </Field>
                {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" /> : <ArrowLeft />} تسجيل الدخول
                </Button>
              </form>
            ) : (
              <form onSubmit={onCodeLogin} className="space-y-4" role="tabpanel">
                <Field label="كود الدخول" hint="امسح QR بكاميرا هاتفك لفتح هذه الصفحة والكود جاهزاً.">
                  <Input
                    className="h-12 bg-background text-center font-mono text-lg uppercase tracking-[0.14em]"
                    dir="ltr"
                    autoComplete="one-time-code"
                    required
                    maxLength={9}
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="ABCD-EFGH"
                  />
                </Field>
                {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" /> : <KeyRound />} دخول بالكود
                </Button>
              </form>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm">
              <Link to="/signup" className="font-bold text-primary hover:underline">حساب طالب جديد</Link>
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-bold text-success hover:underline">
                <MessageCircle className="size-4" /> مساعدة من المدرس
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
