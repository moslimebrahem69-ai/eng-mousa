import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, UserRound, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, NativeSelect } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { selfSignup } from "@/lib/accounts.functions";
import { usernameToEmail } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: pageMetadata(
      "حساب طالب جديد | Eng Mousa",
      "أنشئ حساب طالب باسم مستخدم وكلمة مرور على منصة م. موسى بخيت.",
      true,
    ),
  }),
  component: Signup,
});

type Grade = { id: number; name: string };

function Signup() {
  const navigate = useNavigate();
  const signup = useServerFn(selfSignup);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gradesError, setGradesError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("grades")
      .select("id, name")
      .order("sort_order")
      .then(({ data, error: gradesErr }) => {
        if (gradesErr) {
          setGradesError("تعذر تحميل الصفوف الدراسية. حدّث الصفحة وجرّب تاني.");
          return;
        }
        const available = (data ?? []) as Grade[];
        setGrades(available);
        if (available[0]) setGradeId(String(available[0].id));
      });
  }, []);

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const cleanUsername = username.trim().toLowerCase();
    try {
      if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
        throw new Error("اسم المستخدم من 3 إلى 32 حرفاً، باستخدام حروف إنجليزية وأرقام فقط.");
      }
      await signup({
        data: {
          fullName: fullName.trim(),
          username: cleanUsername,
          password,
          gradeId: Number(gradeId),
        },
      });

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(cleanUsername),
        password,
      });
      if (signInError) {
        toast.success("تم إنشاء الحساب. سجّل دخولك الآن.");
        navigate({ to: "/login", replace: true });
        return;
      }
      toast.success("تم إنشاء الحساب بنجاح! أهلاً بك.");
      navigate({ to: "/app", replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "حدث خطأ غير متوقع";
      setError(message.includes("known to be weak") ? "كلمة المرور ضعيفة؛ اختَر كلمة أقوى." : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.02fr]">
      {/* brand panel */}
      <aside className="relative hidden overflow-hidden bg-hero p-10 text-navy-foreground lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.06]" aria-hidden />
        <div className="pointer-events-none absolute -right-20 top-1/3 size-[420px] rounded-full bg-sun/20 blur-[90px]" aria-hidden />

        <Logo light className="relative" />

        <div className="relative">
          <h1 className="display-2 text-navy-foreground">
            حسابك للتعلم
            <br />
            <span className="text-sun">في مكان واحد.</span>
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-navy-foreground/70">
            دروسك وملفاتك واختباراتك، بواجهة بسيطة تفتحها من أي جهاز. بيانات قليلة، وبداية مرتبة
            لرحلتك.
          </p>

          <ul className="mt-8 space-y-3">
            {[
              "منهج مرتب حسب صفك وترمك",
              "ملفات PDF ومذكرات جاهزة للتحميل",
              "اختبارات بتتصحح فوراً",
            ].map((x) => (
              <li key={x} className="flex items-center gap-2.5 text-sm font-semibold text-navy-foreground/85">
                <UserCheck className="size-4 text-sun" /> {x}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs font-semibold text-navy-foreground/50">
          التعلم على المنصة مجاني بالكامل، وبدون بريد إلكتروني.
        </p>
      </aside>

      {/* form panel */}
      <main className="flex flex-col px-4 pb-10 pt-5 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            to="/login"
            className="ms-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            عندك حساب؟ دخول <ArrowLeft className="size-4" />
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-[460px] py-8 animate-rise">
          <div className="relative overflow-hidden rounded-[26px] bg-hero px-5 py-6 text-navy-foreground shadow-float lg:hidden">
            <div className="pointer-events-none absolute inset-0 grid-lines text-navy-foreground opacity-[0.07]" aria-hidden />
            <h1 className="relative display-3 text-navy-foreground">حساب طالب جديد</h1>
            <p className="relative mt-1.5 text-[13px] leading-relaxed text-navy-foreground/70">
              خطوتين وتبدأ. مش محتاج بريد إلكتروني ولا رقم هاتف.
            </p>
          </div>

          <h2 className="mt-6 hidden text-[1.7rem] font-bold tracking-tight text-navy md:text-[2rem] lg:block">
            حساب طالب جديد
          </h2>
          <p className="hidden text-[15px] text-muted-foreground lg:block">
            بيانات قليلة، وبداية مرتبة لرحلتك.
          </p>

          <form onSubmit={handleSignup} className="mt-6 space-y-4">
            <Field label="الاسم الرباعي (بالعربية)">
              <Input
                className="h-12 rounded-xl border-input bg-card text-base"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: محمد أحمد إبراهيم علي"
              />
            </Field>
            <Field label="اسم المستخدم" hint="حروف إنجليزية وأرقام، بدون مسافات.">
              <div className="relative">
                <UserRound className="pointer-events-none absolute right-3.5 top-3.5 size-4 text-muted-foreground" />
                <Input
                  className="h-12 rounded-xl border-input bg-card pr-10 text-base"
                  dir="ltr"
                  required
                  minLength={3}
                  maxLength={32}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="mohamed123"
                />
              </div>
            </Field>
            <Field label="الصف الدراسي">
              <NativeSelect
                required
                value={gradeId}
                onChange={(e) => setGradeId(e.target.value)}
                className="h-12 rounded-xl border-input bg-card text-base"
              >
                {grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>{grade.name}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="كلمة المرور" hint="6 أحرف أو أرقام على الأقل.">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute right-3.5 top-3.5 size-4 text-muted-foreground" />
                <Input
                  className="h-12 rounded-xl border-input bg-card pr-10 text-base"
                  dir="ltr"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </Field>
            {gradesError && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/20 bg-destructive/8 p-3 text-sm font-semibold text-destructive"
              >
                {gradesError}
              </p>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/20 bg-destructive/8 p-3 text-sm font-semibold text-destructive"
              >
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="h-13 w-full rounded-xl text-base"
              disabled={busy || grades.length === 0}
            >
              {busy ? <Loader2 className="animate-spin" /> : <UserCheck />} إنشاء الحساب
            </Button>
          </form>

          <p className="mt-5 rounded-2xl border border-border bg-surface/70 p-4 text-center text-[13px] leading-relaxed text-muted-foreground">
            لا تحتاج إلى بريد إلكتروني أو رقم هاتف للدراسة.
          </p>
        </div>
      </main>
    </div>
  );
}
