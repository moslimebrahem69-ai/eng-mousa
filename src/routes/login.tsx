import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, MessageCircle, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { CONTACT, usernameToEmail } from "@/lib/identity";
import { redeemAccessCode } from "@/lib/accounts.functions";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/errors";

export const Route = createFileRoute("/login")({
  // كود الدخول ممكن ييجي من QR: /login?code=ABCD-1234
  validateSearch: (search: Record<string, unknown>): { code?: string } => {
    const code = search["code"];
    return typeof code === "string" && code.trim() ? { code: code.trim() } : {};
  },
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | Eng Mousa" },
      { name: "description", content: "سجّل دخولك لمنصة Eng Mousa باسم المستخدم أو بكود الدخول." },
      { property: "og:title", content: "تسجيل الدخول | Eng Mousa" },
      { property: "og:description", content: "ادخل على دروسك واختباراتك مع م. موسى بخيت." },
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
  const { code: codeFromLink } = Route.useSearch();
  const [tab, setTab] = useState<"password" | "code">(codeFromLink ? "code" : "password");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState(codeFromLink ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // لو كتب إيميل كامل (زي حساب الأدمن القديم) بنستخدمه زي ما هو، غير كده بنحوّل الاسم لإيميل داخلي.
      const email = username.includes("@") ? username.trim().toLowerCase() : usernameToEmail(username);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error("اسم المستخدم أو كلمة السر غير صحيحة");
      await routeAfterLogin(navigate);
      toast.success("أهلاً بيك!");
    } catch (err: any) {
      setError(errorMessage(err, "تعذر تسجيل الدخول. جرّب تاني."));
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
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
      if (error) throw new Error("تعذر الدخول بالكود، جرّب تاني");
      await routeAfterLogin(navigate);
      toast.success("أهلاً بيك! دخلت بالكود بنجاح.");
    } catch (err: any) {
      setError(errorMessage(err, "تعذر الدخول بالكود. جرّب تاني."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.02fr_1fr]">
      {/* brand panel: full-bleed scene, text sits on the scrim */}
      <aside className="relative hidden overflow-hidden bg-[#0b1a22] text-navy-foreground lg:flex lg:flex-col lg:justify-between lg:min-h-dvh">
        <img
          src="/portraits/panel-login.jpg"
          alt="م. موسى بخيت"
          className="absolute inset-0 size-full object-cover object-[50%_38%]"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,#0b1a22_6%,rgba(11,26,34,0.92)_38%,rgba(11,26,34,0.55)_70%,rgba(11,26,34,0.25)_100%)]"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-0 grid-lines text-white opacity-[0.05]" aria-hidden />

        <div className="relative z-10 p-10 xl:p-14">
          <Logo light />
        </div>

        <div className="relative z-10 p-10 xl:p-14">
          <h2 className="display-2 text-navy-foreground">
            التكنولوجيا
            <br />
            <span className="text-sun">أسهل مما تتخيل.</span>
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-navy-foreground/75">
            دروسك وملفاتك واختباراتك في مكان واحد، ومستواك بيتسجل خطوة بخطوة عشان تعرف إنت فين
            ورايح على فين.
          </p>

          <ul className="mt-7 space-y-2.5">
            {[
              "منهج مرتب حسب صفك وترمك",
              "ملفات PDF ومذكرات جاهزة للتحميل",
              "اختبارات بتتصحح فوراً",
            ].map((x) => (
              <li key={x} className="flex items-center gap-2.5 text-sm font-semibold text-navy-foreground/90">
                <ShieldCheck className="size-4 shrink-0 text-sun" /> {x}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 px-10 pb-10 text-xs font-semibold text-navy-foreground/55 xl:px-14">
          التعلم على المنصة مجاني بالكامل، بدون اشتراك.
        </p>
      </aside>

      {/* form panel */}
      <main className="flex flex-col px-4 pb-10 pt-5 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            to="/"
            className="ms-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            الرئيسية <ArrowLeft className="size-4" />
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-[420px] py-8 animate-rise">
          <h1 className="text-[1.7rem] font-bold tracking-tight text-navy md:text-[2rem]">
            تسجيل الدخول
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">اختار طريقة الدخول المناسبة ليك.</p>

          <div
            className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1"
            role="tablist"
          >
            {[
              { k: "password" as const, label: "اسم المستخدم", icon: UserRound },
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
                  "flex h-11 items-center justify-center gap-2 rounded-lg text-[13px] font-bold transition-all duration-200",
                  tab === t.k
                    ? "bg-card text-primary shadow-soft"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon className="size-4" /> {t.label}
              </button>
            ))}
          </div>

          {tab === "password" ? (
            <form onSubmit={onPassword} className="mt-6 space-y-4">
              <Field label="اسم المستخدم أو كود الطالب">
                <Input
                  className="h-12 rounded-xl border-input bg-card text-base"
                  dir="ltr"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </Field>
              <Field label="كلمة المرور">
                <Input
                  className="h-12 rounded-xl border-input bg-card text-base"
                  dir="ltr"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/20 bg-destructive/8 p-3 text-sm font-semibold text-destructive"
                >
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="h-13 w-full rounded-xl text-base" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} تسجيل الدخول
              </Button>
            </form>
          ) : (
            <form onSubmit={onCode} className="mt-6 space-y-4">
              <Field label="اكتب الكود اللي أخدته من المدرس" hint="الكود 8 حروف وأرقام، مثال: AB12-CD34">
                <Input
                  className="h-16 rounded-xl border-input bg-card text-center text-2xl font-bold tracking-[0.3em]"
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
                  className="rounded-xl border border-destructive/20 bg-destructive/8 p-3 text-sm font-semibold text-destructive"
                >
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="h-13 w-full rounded-xl text-base" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} ادخل بالكود
              </Button>
            </form>
          )}

          <div className="mt-6 rounded-2xl border border-border bg-surface/70 p-4">
            <p className="text-sm font-bold text-navy">نسيت كلمة المرور؟</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              كلّم المدرس وهو هيعملك كلمة سر جديدة أو كود دخول.
            </p>
            <a
              href={CONTACT.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-success"
            >
              <MessageCircle className="size-4" /> تواصل واتساب
            </a>
          </div>

          <p className="mt-6 text-center text-[13px] text-muted-foreground">
            ما عندك حساب؟{" "}
            <Link to="/signup" className="font-bold text-primary">
              أنشئ حساب طالب
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
