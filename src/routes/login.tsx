/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, MessageCircle, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { CONTACT } from "@/lib/identity";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | Eng Mousa" },
      { name: "description", content: "سجّل دخولك لمنصة م. موسى بخيت." },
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
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onLogin = async (e: React.FormEvent) => {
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
          loginEmail = `${inputVal}@students.engmousa.app`;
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

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-background">
      <div className="relative hidden overflow-hidden bg-hero p-12 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 dot-grid opacity-25" />
        <Logo light className="relative" />
        <div className="relative">
          <h2 className="text-4xl font-black leading-snug">
            المنصة الأقوى
            <br />
            <span className="text-sun">لإدارة دروسك واختباراتك!</span>
          </h2>
          <p className="mt-4 max-w-md text-lg text-navy-foreground/80">
            سجّل دخولك الآن باسم المستخدم وكلمة المرور لمتابعة مستواك.
          </p>
        </div>
        <p className="relative text-sm text-navy-foreground/60">منصة المهندس موسى بخيت التعليمية.</p>
      </div>

      <div className="flex flex-col px-4 py-6 sm:px-8 justify-center items-center">
        <div className="w-full max-w-md py-10 animate-rise bg-card p-8 rounded-3xl border border-border shadow-soft">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>

          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-black text-foreground">تسجيل الدخول</h1>
            <Link to="/signup" className="text-sm font-bold text-primary hover:underline">
              إنشاء حساب جديد
            </Link>
          </div>
          <p className="text-sm text-muted-foreground mb-6">أدخل اسم المستخدم وكلمة المرور للمتابعة.</p>

          <form onSubmit={onLogin} className="space-y-4">
            <Field label="اسم المستخدم">
              <div className="relative">
                <span className="absolute right-4 top-3.5 text-muted-foreground">
                  <UserRound className="size-5" />
                </span>
                <Input
                  className="h-12 pr-11 rounded-xl text-base bg-background font-mono"
                  dir="ltr"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="مثال: ahmed4"
                />
              </div>
            </Field>

            <Field label="كلمة المرور">
              <div className="relative">
                <span className="absolute right-4 top-3.5 text-muted-foreground">
                  <KeyRound className="size-5" />
                </span>
                <Input
                  className="h-12 pr-11 rounded-xl text-base bg-background font-mono"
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
              <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full h-12 rounded-xl font-bold shadow-lift" disabled={busy}>
              {busy && <Loader2 className="animate-spin ml-2" />} تسجيل الدخول
            </Button>
          </form>

          <div className="mt-6 rounded-2xl bg-muted/40 p-4 text-sm border border-border/50">
            <p className="font-bold text-foreground">نسيت كلمة المرور؟</p>
            <p className="mt-1 text-muted-foreground text-xs">
              تواصل مع المهندس موسى مباشرة عبر واتساب ليزودك بكلمة المرور الخاصة بك.
            </p>
            <a
              href={CONTACT.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 font-bold text-success hover:underline"
            >
              <MessageCircle className="size-4" /> تواصل مع المهندس عبر واتساب
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
