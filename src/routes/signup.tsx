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
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-8 md:py-5">
        <Logo />
        <Button asChild variant="outline" size="sm">
          <Link to="/login">لديك حساب؟ دخول</Link>
        </Button>
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-8 md:px-8 lg:min-h-[calc(100dvh-88px)] lg:grid-cols-2 lg:gap-14">
        <section className="hidden items-center gap-6 lg:grid lg:grid-cols-[0.86fr_1.14fr]">
          <div className="aspect-[4/5] overflow-hidden rounded-xl border border-border bg-card p-2">
            <img src="/mousa-bekhit.jpg" alt="المهندس موسى بخيت" className="size-full rounded-lg object-cover object-top" />
          </div>
          <div>
            <p className="text-sm font-bold text-primary">خطوتك الأولى</p>
            <h1 className="mt-2 text-4xl font-black leading-tight text-navy">حسابك للتعلم<br />في مكان واحد</h1>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              دروسك وملفاتك واختباراتك، بواجهة بسيطة تفتحها من أي جهاز.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md rounded-xl border border-border bg-card p-5 sm:p-8">
          <div className="mb-5 lg:hidden">
            <p className="text-xs font-bold text-primary">منصة م. موسى بخيت</p>
            <h2 className="mt-1 text-2xl font-black text-navy">حساب طالب جديد</h2>
          </div>
          <p className="hidden text-xs font-bold text-primary lg:block">بيانات الحساب</p>
          <p className="mb-5 hidden text-sm text-muted-foreground lg:block">بيانات قليلة، وبداية مرتبة لرحلتك.</p>
          <form onSubmit={handleSignup} className="space-y-4">
            <Field label="الاسم الرباعي (بالعربية)">
              <Input
                className="h-12 bg-background"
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
                  className="h-12 bg-background pr-10 font-mono"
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
                className="h-12 bg-background"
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
                  className="h-12 bg-background pr-10 font-mono"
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
              <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">
                {gradesError}
              </p>
            )}
            {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={busy || grades.length === 0}>
              {busy ? <Loader2 className="animate-spin" /> : <UserCheck />} إنشاء الحساب <ArrowLeft />
            </Button>
          </form>
          <p className="mt-5 border-t border-border pt-4 text-center text-xs text-muted-foreground">
            لا تحتاج إلى بريد إلكتروني أو رقم هاتف للدراسة.
          </p>
        </section>
      </main>
    </div>
  );
}
