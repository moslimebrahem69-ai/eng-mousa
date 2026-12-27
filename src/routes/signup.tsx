import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, Phone, UserRound, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, NativeSelect } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { selfSignup } from "@/lib/accounts.functions";
import { usernameToEmail } from "@/lib/identity";
import { pageMetadata } from "@/lib/seo";
import { errorMessage } from "@/lib/errors";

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

/** Egyptian mobile: accept 01xxxxxxxxx, +201..., 00201..., spaces and dashes. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0020")) return "0" + digits.slice(4);
  if (digits.startsWith("20")) return "0" + digits.slice(2);
  return digits;
}

function isValidEgyptPhone(v: string): boolean {
  return /^01[0125][0-9]{8}$/.test(normalizePhone(v));
}

function Signup() {
  const navigate = useNavigate();
  const signup = useServerFn(selfSignup);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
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
      if (fullName.trim().split(/\s+/).filter(Boolean).length < 4) {
        throw new Error("اكتب الاسم رباعياً بالعربية، مثال: محمد أحمد إبراهيم علي.");
      }
      if (!/^[\u0600-\u06FF\s]+$/.test(fullName.trim())) {
        throw new Error("الاسم لازم يتكتب بحروف عربية.");
      }
      if (!cleanUsername) {
        throw new Error("اكتب اسم المستخدم.");
      }
      if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
        throw new Error("اسم المستخدم من 3 إلى 32 حرفاً، باستخدام حروف إنجليزية وأرقام فقط.");
      }
      if (!gradeId) {
        throw new Error("اختار الصف الدراسي.");
      }
      if (!password) {
        throw new Error("اكتب كلمة المرور.");
      }
      if (!isValidEgyptPhone(phone)) {
        throw new Error("رقم موبايل الطالب غير صحيح. اكتب 11 رقماً يبدأ بـ 01.");
      }
      if (parentPhone.trim() && !isValidEgyptPhone(parentPhone)) {
        throw new Error("رقم ولي الأمر غير صحيح. اكتب 11 رقماً يبدأ بـ 01، أو سيبه فاضي.");
      }
      await signup({
        data: {
          fullName: fullName.trim(),
          username: cleanUsername,
          password,
          gradeId: Number(gradeId),
          phone: normalizePhone(phone),
          parentPhone: parentPhone.trim() ? normalizePhone(parentPhone) : "",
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
      const message = errorMessage(err, "تعذر إنشاء الحساب. جرّب تاني.");
      setError(message.includes("known to be weak") ? "كلمة المرور ضعيفة؛ اختَر كلمة أقوى." : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.02fr]">
      {/* brand panel: duotone portrait, full-bleed */}
      <aside className="relative hidden overflow-hidden bg-[#0d1f28] text-navy-foreground lg:flex lg:flex-col lg:justify-between lg:min-h-dvh">
        <img
          src="/portraits/panel-signup.jpg"
          alt="م. موسى بخيت"
          className="absolute inset-0 size-full object-cover object-[50%_22%] opacity-70 mix-blend-luminosity"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,#0b1a22_4%,rgba(11,26,34,0.92)_42%,rgba(11,26,34,0.7)_74%,rgba(11,26,34,0.62)_100%)]"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-0 grid-lines text-white opacity-[0.05]" aria-hidden />

        <div className="relative z-10 p-10 xl:p-14">
          <Logo light />
        </div>

        <div className="relative z-10 p-10 xl:p-14">
          <h1 className="display-2 text-navy-foreground">
            حسابك للتعلم
            <br />
            <span className="text-sun">في مكان واحد.</span>
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-navy-foreground/75">
            دروسك وملفاتك واختباراتك، بواجهة بسيطة تفتحها من أي جهاز. بيانات قليلة، وبداية مرتبة
            لرحلتك.
          </p>

          <ul className="mt-7 space-y-2.5">
            {[
              "منهج مرتب حسب صفك وترمك",
              "ملفات PDF ومذكرات جاهزة للتحميل",
              "اختبارات بتتصحح فوراً",
            ].map((x) => (
              <li key={x} className="flex items-center gap-2.5 text-sm font-semibold text-navy-foreground/90">
                <UserCheck className="size-4 shrink-0 text-sun" /> {x}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 px-10 pb-10 text-xs font-semibold text-navy-foreground/55 xl:px-14">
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
              خطوتين وتبدأ. مش محتاج بريد إلكتروني، ورقمك للتواصل بس.
            </p>
          </div>

          <h2 className="mt-6 hidden text-[1.7rem] font-bold tracking-tight text-navy md:text-[2rem] lg:block">
            حساب طالب جديد
          </h2>
          <p className="hidden text-[15px] text-muted-foreground lg:block">
            بيانات قليلة، وبداية مرتبة لرحلتك.
          </p>

          <form onSubmit={handleSignup} noValidate className="mt-6 space-y-4">
            <Field label="الاسم الرباعي (بالعربية)" required>
              <Input
                className="h-12 rounded-xl border-input bg-card text-base"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: محمد أحمد إبراهيم علي"
              />
            </Field>
            <Field label="اسم المستخدم" hint="حروف إنجليزية وأرقام، بدون مسافات." required>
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
            <Field label="رقم موبايل الطالب" hint="اكتب الرقم بأرقام إنجليزية، مثال: 01012345678" required>
              <div className="relative">
                <Phone className="pointer-events-none absolute right-3.5 top-3.5 size-4 text-muted-foreground" />
                <Input
                  className="h-12 rounded-xl border-input bg-card pr-10 text-base"
                  dir="ltr"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                />
              </div>
            </Field>
            <Field label="رقم ولي الأمر (اختياري)" hint="لو حابب نتواصل مع ولي الأمر.">
              <div className="relative">
                <Users className="pointer-events-none absolute right-3.5 top-3.5 size-4 text-muted-foreground" />
                <Input
                  className="h-12 rounded-xl border-input bg-card pr-10 text-base"
                  dir="ltr"
                  type="tel"
                  inputMode="tel"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                />
              </div>
            </Field>
            <Field label="الصف الدراسي" required>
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
            <Field label="كلمة المرور" hint="6 أحرف أو أرقام على الأقل." required>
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
            مش محتاج بريد إلكتروني للدراسة. رقم الموبايل بيتسجل للتواصل ومتابعة الحضور.
          </p>
        </div>
      </main>
    </div>
  );
}
