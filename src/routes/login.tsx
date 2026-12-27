import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, MessageCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PasswordInput } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { resolveLoginEmail } from "@/lib/accounts.functions";
import { CONTACT, usernameToEmail } from "@/lib/identity";
import { errorMessage } from "@/lib/errors";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | Eng Mousa" },
      { name: "description", content: "سجّل دخولك لمنصة Eng Mousa باسم المستخدم وكلمة المرور." },
      { property: "og:title", content: "تسجيل الدخول | Eng Mousa" },
      { property: "og:description", content: "ادخل على دروسك واختباراتك مع م. موسى بخيت." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

/** Returns true when the account signed in but has no role yet. */
async function routeAfterLogin(navigate: ReturnType<typeof useNavigate>): Promise<boolean> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return false;
  const [{ data: roles }, { data: prof }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", u.user.id),
    supabase.from("profiles").select("status").eq("id", u.user.id).maybeSingle(),
  ]);
  if (!prof || prof.status !== "active") {
    await supabase.auth.signOut();
    throw new Error("الحساب غير مفعل. تواصل مع المدرس.");
  }
  const staff = (roles ?? []).some((r) => r.role === "admin" || r.role === "teacher");
  // A profile without any role row used to fall through to the student shell with no
  // permissions. Send it to the app, which shows a clear "not open yet" screen.
  const roleless = (roles ?? []).length === 0;
  navigate({ to: staff ? "/admin" : "/app", replace: true });
  return roleless;
}

function Login() {
  const navigate = useNavigate();
  const resolve = useServerFn(resolveLoginEmail);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Username -> the address the account actually lives on. Accounts are not all on the
   * students domain (the teacher's own is not), so the server resolves the username
   * against the real accounts. A typed address is used as-is.
   */
  const resolveEmail = async (typed: string): Promise<string> => {
    const value = typed.trim();
    if (value.includes("@")) return value.toLowerCase();
    try {
      const r = await resolve({ data: { identifier: value } });
      if (r.reason === "ambiguous") {
        throw new Error("فيه أكتر من حساب بنفس اسم المستخدم. اكتب البريد الإلكتروني الكامل بتاعك.");
      }
      if (r.email) return r.email;
    } catch (err) {
      // A message written for the person (Arabic) is shown; anything else means the
      // lookup itself is unavailable, so fall back to the deterministic address.
      if (err instanceof Error && /[\u0600-\u06FF]/.test(err.message)) throw err;
    }
    return usernameToEmail(value);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("اكتب اسم المستخدم وكلمة المرور.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const email = await resolveEmail(username);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error("اسم المستخدم أو كلمة السر غير صحيحة");
      const roleless = await routeAfterLogin(navigate);
      if (!roleless) toast.success("أهلاً بيك!");
    } catch (err: any) {
      setError(errorMessage(err, "تعذر تسجيل الدخول. جرّب تاني."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.02fr_1fr]">
      {/* brand panel: full-bleed portrait composited on the panel colour, text sits on the scrim */}
      <aside className="relative hidden overflow-hidden bg-[#0b1a22] text-navy-foreground lg:flex lg:flex-col lg:justify-between lg:min-h-dvh">
        <img
          src="/portraits/panel-login.jpg"
          alt="م. موسى بخيت"
          className="absolute inset-0 size-full object-cover object-[50%_50%]"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,#0b1a22_10%,rgba(11,26,34,0.94)_40%,rgba(11,26,34,0.5)_68%,rgba(11,26,34,0.18)_100%)]"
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
          <p className="mt-2 text-[15px] text-muted-foreground">
            ادخل باسم المستخدم وكلمة المرور اللي أخدتهم من المدرس.
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
            <Field label="اسم المستخدم">
              <Input
                className="h-12 rounded-xl border-input bg-card text-base"
                dir="ltr"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="mousa"
              />
            </Field>
            <Field label="كلمة المرور">
              <PasswordInput
                dir="ltr"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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

          <div className="mt-6 rounded-2xl border border-border bg-surface/70 p-4">
            <p className="text-sm font-bold text-navy">نسيت كلمة المرور؟</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              كلّم المدرس وهو هيعملك كلمة سر جديدة.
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
