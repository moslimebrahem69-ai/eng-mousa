/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, UserRound, Phone, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, NativeSelect } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { selfSignup } from "@/lib/accounts.functions";
import { usernameToEmail } from "@/lib/identity";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "إنشاء حساب جديد | Eng Mousa" },
      { name: "description", content: "أنشئ حسابك الجديد على منصة م. موسى بخيت." },
    ],
  }),
  component: Signup,
});

function Signup() {
  const navigate = useNavigate();
  const signup = useServerFn(selfSignup);
  const [grades, setGrades] = useState<any[]>([]);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("grades")
      .select("id, name")
      .order("sort_order")
      .then(({ data }) => {
        const first = data?.[0];
        if (first) {
          setGrades(data);
          setGradeId(String(first.id));
        }
      });
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      // 1. التحقق من الاسم الرباعي بالعربي
      const arabicNameRegex = /^[\u0600-\u06FF\s]+(\s+[\u0600-\u06FF\s]+){3,}$/;
      const nameParts = fullName.trim().split(/\s+/);
      if (!arabicNameRegex.test(fullName) || nameParts.length < 4) {
        throw new Error("يجب كتابة الاسم رباعياً وصحيحاً باللغة العربية.");
      }

      // 2. التحقق من اسم المستخدم (بالإنجليزية سمول وأرقام فقط لكي يقبله نظام الإيميلات)
      const cleanUsername = username.trim().toLowerCase();
      const usernameRegex = /^[a-z0-9_]+$/;
      if (!usernameRegex.test(cleanUsername)) {
        throw new Error("اسم المستخدم يجب أن يكون باللغة الإنجليزية (حروف صغيرة وأرقام فقط بدون مسافات).");
      }

      // 3. التحقق من رقم الهاتف (11 رقم)
      const phoneRegex = /^01[0125][0-9]{8}$/;
      if (!phoneRegex.test(phone)) {
        throw new Error("رقم الهاتف غير صحيح. يجب أن يتكون من 11 رقماً ويبدأ بـ 01.");
      }

      if (parentPhone && !phoneRegex.test(parentPhone)) {
        throw new Error("رقم ولي الأمر غير صحيح. يجب أن يتكون من 11 رقماً.");
      }

      if (password.length < 6) {
        throw new Error("كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام.");
      }

      // 4. الحساب بيتعمل على السيرفر بأمان (بدور طالب فقط)
      await signup({
        data: {
          fullName: fullName.trim(),
          username: cleanUsername,
          password,
          phone: phone.trim(),
          parentPhone: parentPhone.trim() || undefined,
          gradeId: Number(gradeId),
        },
      });

      // 5. تسجيل الدخول فوراً بنفس البيانات
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(cleanUsername),
        password,
      });
      if (signInErr) {
        toast.success("تم إنشاء الحساب! سجل دخولك دلوقتي.");
        navigate({ to: "/login", replace: true });
        return;
      }

      toast.success("تم إنشاء الحساب بنجاح! أهلاً بك.");
      navigate({ to: "/app", replace: true });
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : "";
      if (raw.includes("known to be weak")) {
        setError("كلمة المرور ضعيفة أو مكشوفة سابقاً. استخدم كلمة أقوى (حروف وأرقام).");
      } else {
        setError(raw || "حدث خطأ غير متوقع");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-background">
      {/* القسم الترحيبي الجانبي */}
      <div className="relative hidden overflow-hidden bg-hero p-12 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 dot-grid opacity-25" />
        <Logo light className="relative" />
        <div className="relative space-y-2">
          <h2 className="text-4xl font-black leading-snug">
            انضم لمنصة الأبطال
            <br />
            <span className="text-sun">وابدأ رحلة تفوقك الدراسي!</span>
          </h2>
          <p className="text-lg text-navy-foreground/85">
            سجّل حسابك الجديد الآن وتابع دروسك، اختبراتك، ومستواك أول بأول.
          </p>
        </div>
        <p className="relative text-sm text-navy-foreground/60">
          منصة المهندس موسى بخيت التعليمية.
        </p>
      </div>

      {/* نموذج إنشاء الحساب */}
      <div className="flex flex-col px-4 py-8 sm:px-8 justify-center items-center">
        <div className="w-full max-w-md animate-rise bg-card p-8 rounded-3xl border border-border shadow-soft">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>

          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-black text-foreground">حساب جديد</h1>
            <Link to="/login" className="text-sm font-bold text-primary hover:underline">
              لديك حساب بالفعل؟ سجل دخول
            </Link>
          </div>
          <p className="text-xs text-muted-foreground mb-6">
            أدخل بياناتك الشخصية بدقة لإنشاء حساب طالب جديد.
          </p>

          <form onSubmit={handleSignup} className="space-y-4">
            <Field label="الاسم الرباعي (بالعربية)">
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-muted-foreground pointer-events-none">
                  <UserCheck className="size-5" />
                </span>
                <Input
                  className="h-12 pl-11 pr-4 rounded-xl text-sm bg-background text-right"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: محمد أحمد إبراهيم علي"
                />
              </div>
            </Field>

            <Field label="اسم المستخدم (بالإنجليزية سمول وأرقام فقط)">
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-muted-foreground pointer-events-none">
                  <UserRound className="size-5" />
                </span>
                <Input
                  className="h-12 pl-11 pr-4 rounded-xl text-sm bg-background font-mono text-left"
                  dir="ltr"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="mohamed123"
                />
              </div>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="رقم هاتفك (11 رقم)">
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-muted-foreground pointer-events-none">
                    <Phone className="size-4" />
                  </span>
                  <Input
                    className="h-11 pl-9 pr-3 rounded-xl text-sm bg-background font-mono text-left"
                    dir="ltr"
                    required
                    maxLength={11}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                  />
                </div>
              </Field>

              <Field label="رقم ولي الأمر (اختياري)">
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-muted-foreground pointer-events-none">
                    <Phone className="size-4" />
                  </span>
                  <Input
                    className="h-11 pl-9 pr-3 rounded-xl text-sm bg-background font-mono text-left"
                    dir="ltr"
                    maxLength={11}
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="01112345678"
                  />
                </div>
              </Field>
            </div>

            <Field label="الصف الدراسي">
              <NativeSelect
                value={gradeId}
                onChange={(e) => setGradeId(e.target.value)}
                className="h-12 rounded-xl text-sm bg-background text-right"
              >
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            <Field label="كلمة المرور">
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-muted-foreground pointer-events-none">
                  <KeyRound className="size-5" />
                </span>
                <Input
                  className="h-12 pl-11 pr-4 rounded-xl text-sm bg-background font-mono text-left"
                  dir="ltr"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </Field>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive text-right"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full h-12 rounded-xl font-bold shadow-lift mt-2"
              disabled={busy}
            >
              {busy && <Loader2 className="animate-spin ml-2" />} إنشاء الحساب والانطلاق
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
