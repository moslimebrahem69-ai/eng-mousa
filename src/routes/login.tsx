import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, MessageCircle, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { CONTACT } from "@/lib/identity";
import { redeemAccessCode } from "@/lib/accounts.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | Eng Mousa" },
      {
        name: "description",
        content: "سجّل دخولك لمنصة Eng Mousa.",
      },
      { property: "og:title", content: "تسجيل الدخول | Eng Mousa" },
      {
        property: "og:description",
        content: "ادخل على دروسك واختباراتك مع م. موسى بخيت.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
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
  const redeem = useServerFn(redeemAccessCode);
  const [tab, setTab] = useState<"password" | "code">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) throw new Error("البريد الإلكتروني أو كلمة السر غير صحيحة");
      await routeAfterLogin(navigate);
      toast.success("أهلاً بيك يا بشمهندس! 👋");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setBusy(false);
    }
  };

  const onCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { tokenHash } = await redeem({ data: { code } });
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "magiclink",
      });
      if (error) throw new Error("تعذر الدخول بالكود، جرّب تاني");
      await routeAfterLogin(navigate);
      toast.success("أهلاً بيك! دخلت بالكود بنجاح 🎉");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-hero p-12 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 dot-grid opacity-25" />
        <Logo light className="relative" />
        <div className="relative">
          <h2 className="text-4xl font-black leading-snug">
            التكنولوجيا
            <br />
            <span className="text-sun">أسهل مما تتخيل!</span>
          </h2>
          <p className="mt-4 max-w-md text-lg text-navy-foreground/80">
            ادخل على دروسك وملفاتك واختباراتك، وتابع مستواك خطوة بخطوة.
          </p>
        </div>
        <p className="relative text-sm text-navy-foreground/60">التعلم على المنصة مجاني بالكامل.</p>
      </div>

      <div className="flex flex-col px-4 py-6 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10 animate-rise">
          <h1 className="text-3xl font-black text-navy">تسجيل الدخول</h1>
          <p className="mt-2 text-muted-foreground">اختار طريقة الدخول المناسبة ليك.</p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1" role="tablist">
            {[
              {
                k: "password" as const,
                label: "البريد الإلكتروني",
                icon: UserRound,
              },
              { k: "code" as const, label: "كود الدخول", icon: KeyRound },
            ].map((t) => (
              <button
                key={t.k}
                role="tab"
                aria-selected={tab === t.k}
                onClick={() => {
                  setTab(t.k);
                  setError(null);
                }}
                className={cn(
                  "flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition",
                  tab === t.k ? "bg-card text-primary shadow-soft" : "text-muted-foreground",
                )}
              >
                <t.icon className="size-4" /> {t.label}
              </button>
            ))}
          </div>

          {tab === "password" ? (
            <form onSubmit={onPassword} className="mt-6 space-y-4">
              <Field label="البريد الإلكتروني">
                <Input
                  className="h-12 rounded-xl text-base"
                  dir="ltr"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mousa@example.com"
                />
              </Field>
              <Field label="كلمة المرور">
                <Input
                  className="h-12 rounded-xl text-base"
                  dir="ltr"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="boob55"
                />
              </Field>
              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive"
                >
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} تسجيل الدخول
              </Button>
            </form>
          ) : (
            <form onSubmit={onCode} className="mt-6 space-y-4">
              <Field
                label="اكتب الكود اللي أخدته من المدرس"
                hint="الكود 8 حروف وأرقام، مثال: AB12-CD34"
              >
                <Input
                  className="h-14 rounded-xl text-center text-2xl font-black tracking-[0.3em]"
                  dir="ltr"
                  required
                  maxLength={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="XXXX-XXXX"
                />
              </Field>
              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive"
                >
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} ادخل بالكود
              </Button>
            </form>
          )}

          <div className="mt-6 rounded-2xl bg-surface p-4 text-sm">
            <p className="font-bold text-navy">نسيت كلمة المرور؟</p>
            <p className="mt-1 text-muted-foreground">
              كلّم المدرس وهو هيعملك كلمة سر جديدة أو كود دخول.
            </p>
            <a
              href={CONTACT.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 font-bold text-success"
            >
              <MessageCircle className="size-4" /> تواصل واتساب
            </a>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link to="/" className="font-bold text-primary">
              ← الرجوع للرئيسية
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
