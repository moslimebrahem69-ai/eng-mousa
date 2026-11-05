import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LineChart,
  Menu,
  MessageCircle,
  Monitor,
  Phone,
  Smartphone,
  Sparkles,
  X,
  Laptop,
  Keyboard,
  Wifi,
  Code2,
  Rocket,
  Brain,
  Gift,
  ShieldCheck,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand";
import { CONTACT } from "@/lib/identity";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Eng Mousa | م. موسى بخيت — التكنولوجيا أسهل مما تتخيل" },
      {
        name: "description",
        content:
          "منصة مجانية مع م. موسى بخيت لتعلم الكمبيوتر وتكنولوجيا المعلومات من الصف الرابع الابتدائي للثالث الإعدادي.",
      },
      { property: "og:title", content: "Eng Mousa | م. موسى بخيت" },
      {
        property: "og:description",
        content: "اتعلم، جرّب، اختبر نفسك، واكتشف قدراتك — منصة تعليمية مجانية للكمبيوتر وICT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const GRADES = [
  {
    name: "الصف الرابع الابتدائي",
    stage: "ابتدائي",
    icon: Monitor,
    text: "أول خطوة في عالم الكمبيوتر بطريقة ممتعة وسهلة.",
  },
  {
    name: "الصف الخامس الابتدائي",
    stage: "ابتدائي",
    icon: Keyboard,
    text: "نكمّل رحلة الاكتشاف ونتعرف على أدوات جديدة.",
  },
  {
    name: "الصف السادس الابتدائي",
    stage: "ابتدائي",
    icon: Laptop,
    text: "نجهّز نفسنا لمرحلة جديدة بمهارات أقوى.",
  },
  {
    name: "الصف الأول الإعدادي",
    stage: "إعدادي",
    icon: Wifi,
    text: "بداية الإعدادي بفهم أعمق للتكنولوجيا.",
  },
  {
    name: "الصف الثاني الإعدادي",
    stage: "إعدادي",
    icon: Code2,
    text: "نطوّر مهاراتنا ونطبّق اللي اتعلمناه.",
  },
  {
    name: "الصف الثالث الإعدادي",
    stage: "إعدادي",
    icon: Rocket,
    text: "نراجع ونتقن ونستعد بثقة.",
  },
];

const STEPS = [
  { t: "اختار صفك", icon: GraduationCap },
  { t: "افتح درسك", icon: BookOpen },
  { t: "ذاكر من الملفات", icon: FileText },
  { t: "اختبر نفسك", icon: ClipboardCheck },
  { t: "تابع مستواك", icon: LineChart },
];

const BENEFITS = [
  {
    t: "مجانية بالكامل",
    d: "كل الدروس والاختبارات متاحة لكل الطلاب من غير أي اشتراك.",
    icon: Gift,
  },
  {
    t: "على موبايلك",
    d: "مصممة للموبايل الأول، تفتحها من أي تليفون بسهولة.",
    icon: Smartphone,
  },
  {
    t: "اختبارات بتتصحح فوراً",
    d: "اعرف نتيجتك على طول وشوف إجاباتك الصح.",
    icon: Brain,
  },
  {
    t: "ملفات PDF منظمة",
    d: "كل درس وملفاته في مكان واحد حسب صفك وترمك.",
    icon: FileText,
  },
  {
    t: "متابعة مستواك",
    d: "شوف الدروس اللي خلصتها ودرجاتك في كل اختبار.",
    icon: LineChart,
  },
  {
    t: "حسابك آمن",
    d: "كل طالب ليه حساب خاص ومحدش يشوف درجاتك غيرك والمدرس.",
    icon: ShieldCheck,
  },
];

function Home() {
  const [open, setOpen] = useState(false);
  const nav = [
    { href: "#grades", label: "الصفوف الدراسية" },
    { href: "#features", label: "مميزات المنصة" },
    { href: "#about", label: "عن المهندس موسى" },
    { href: "#contact", label: "تواصل مع المدرس" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* 1. زجاجي وعائم Navbar (Glassmorphism) */}
      <header className="fixed inset-x-0 top-3 z-50 mx-3 max-w-7xl transition-all md:top-4 md:mx-auto">
        <div className="glass flex items-center justify-between rounded-2xl px-4 py-2.5 shadow-sm md:px-8 md:py-3">
          <Logo />
          <nav className="hidden items-center gap-8 lg:flex" aria-label="التنقل الرئيسي">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="text-sm font-semibold text-foreground/80 transition-colors hover:text-primary"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Button
              asChild
              className="hidden rounded-xl px-6 font-bold shadow-lift transition-transform hover:-translate-y-0.5 sm:inline-flex"
            >
              <Link to="/login">تسجيل الدخول</Link>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-xl border-primary/20 bg-primary/5 text-primary lg:hidden"
              aria-label="القائمة"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {/* موبايل منيو زجاجية */}
        {open && (
          <div className="glass mt-2 rounded-2xl p-4 shadow-lift animate-rise lg:hidden">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                {n.label}
              </a>
            ))}
            <Button asChild className="mt-4 w-full rounded-xl font-bold">
              <Link to="/login">تسجيل الدخول</Link>
            </Button>
          </div>
        )}
      </header>

      {/* 2. Hero Section - Clean & Modern */}
      <section className="relative overflow-hidden pt-32 pb-16 md:pt-48 md:pb-32">
        {/* إضاءات خلفية (Mesh Gradients) */}
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-primary/5 blur-[120px]" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-[400px] w-[400px] rounded-full bg-success/5 blur-[100px]" />
        <div className="absolute inset-0 dot-grid opacity-40 pointer-events-none" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 md:px-8 lg:grid-cols-2 lg:gap-16">
          {/* النص والأزرار */}
          <div className="z-10 animate-rise text-center lg:text-right">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-bold text-primary shadow-sm">
              <Sparkles className="size-4" /> التكنولوجيا أسهل مما تتخيل
            </span>
            <h1 className="mt-6 text-4xl font-black leading-[1.25] text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
              تعلم بذكاء في <br />
              <span className="bg-gradient-to-l from-primary to-sky bg-clip-text text-transparent">
                عالم التكنولوجيا
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0 md:text-xl">
              اكتشف قدراتك وتفوق مع المهندس موسى بخيت. منصة تعليمية مجانية بمعايير عالمية لمادة
              الكمبيوتر وتكنولوجيا المعلومات.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row md:mt-10 lg:justify-start">
              <Button
                asChild
                size="lg"
                className="w-full rounded-2xl px-8 text-base font-bold shadow-lift transition-all hover:-translate-y-1 hover:shadow-lg active:scale-[0.97] sm:w-auto"
              >
                <Link to="/login">
                  ابدأ التعلم الآن <ArrowLeft className="ml-2" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full rounded-2xl border-border bg-card px-8 text-base font-bold shadow-sm transition-all hover:-translate-y-1 hover:bg-accent active:scale-[0.97] sm:w-auto"
              >
                <a href="#grades">
                  <Play className="mr-2 size-4 text-primary" /> تصفح الصفوف
                </a>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm font-semibold text-muted-foreground md:mt-12 lg:justify-start">
              {["محتوى تفاعلي", "اختبارات ذكية", "مجانية 100%"].map((x) => (
                <span key={x} className="flex items-center gap-2">
                  <CheckCircle2 className="size-5 text-success" />
                  {x}
                </span>
              ))}
            </div>
          </div>

          {/* الصورة والتصميم العضوي (Organic Layout) */}
          <div
            className="relative mx-auto w-full max-w-md animate-rise z-10"
            style={{ animationDelay: "150ms" }}
          >
            {/* إطار زجاجي للصورة */}
            <div className="glass relative aspect-[4/5] overflow-hidden rounded-[3rem] p-3 shadow-2xl transition-transform duration-500 hover:scale-[1.02]">
              <img
                src="/mousa-bekhit.jpg"
                alt="المهندس موسى بخيت"
                className="h-full w-full rounded-[2.5rem] object-cover object-top"
                fetchPriority="high"
              />

              {/* كارت التعريف العائم */}
              <div className="glass absolute bottom-6 left-6 right-6 flex items-center justify-between rounded-2xl p-4 shadow-lg">
                <div>
                  <p className="text-base font-black text-foreground">م. موسى بخيت</p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
                    جامعة الدلتا التكنولوجية
                  </p>
                </div>
                <span className="grid size-12 place-items-center rounded-full bg-success/15 text-success">
                  <GraduationCap className="size-6" />
                </span>
              </div>
            </div>

            {/* العناصر العائمة الزخرفية */}
            <div className="absolute -left-6 top-12 grid size-20 place-items-center rounded-3xl bg-card shadow-xl animate-float border border-border">
              <Laptop className="size-8 text-primary" />
            </div>
            <div
              className="absolute -right-4 bottom-32 grid size-16 place-items-center rounded-full bg-primary shadow-lg animate-float"
              style={{ animationDelay: "1.5s" }}
            >
              <Code2 className="size-7 text-primary-foreground" />
            </div>
          </div>
        </div>
      </section>

      {/* 3. الصفوف الدراسية (Clean Cards) */}
      <section id="grades" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHead
            kicker="الصفوف الدراسية"
            title="اختار صفك وابدأ رحلتك"
            sub="منهج متكامل يشمل الدروس، الملفات، والاختبارات التفاعلية."
          />
          <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {GRADES.map((g, i) => (
              <Link
                key={g.name}
                to="/login"
                className="group press relative overflow-hidden rounded-[2rem] border border-border bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-2 hover:shadow-lift animate-rise md:p-8"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                    <g.icon className="size-8" />
                  </span>
                  <span className="rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-foreground">
                    {g.stage}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-black text-foreground md:mt-6 md:text-2xl">{g.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-base">{g.text}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-bold text-primary">
                  دخول الكورس{" "}
                  <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. إزاي المنصة بتشتغل */}
      <section className="px-4 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl rounded-[3rem] bg-accent/50 px-4 py-14 text-center md:px-12 md:py-20">
          <SectionHead kicker="خطوات بسيطة" title="كيف تبدأ التعلم؟" />
          <ol className="mt-8 grid grid-cols-2 gap-4 md:mt-12 md:gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li
                key={s.t}
                className="relative rounded-3xl bg-card p-5 shadow-soft transition-transform active:scale-[0.97] md:p-8"
              >
                <span className="absolute left-6 top-6 text-2xl font-black text-primary/10">
                  {i + 1}
                </span>
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg md:size-16">
                  <s.icon className="size-7 md:size-8" />
                </span>
                <p className="mt-4 text-base font-bold text-foreground md:mt-6 md:text-lg">{s.t}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. المميزات */}
      <section id="features" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHead kicker="مميزات المنصة" title="بيئة تعليمية متكاملة" />
          <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div
                key={b.t}
                className="press flex gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md md:gap-5 md:p-6"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary md:size-14">
                  <b.icon className="size-6 md:size-7" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-foreground md:text-xl">{b.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground md:mt-2">{b.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. عن المدرس */}
      <section id="about" className="scroll-mt-24 px-4 pb-16 md:px-8 md:pb-24">
        <div className="mx-auto grid max-w-6xl items-center gap-8 overflow-hidden rounded-[3rem] bg-primary p-5 text-primary-foreground shadow-2xl md:grid-cols-[300px_1fr] md:gap-12 md:p-12">
          <div className="glass relative rounded-[2rem] p-2">
            <img
              src="/mousa-bekhit.jpg"
              alt="المهندس موسى بخيت"
              loading="lazy"
              className="aspect-square w-full rounded-[1.5rem] object-cover object-top"
            />
          </div>
          <div>
            <span className="inline-block rounded-full bg-white/20 px-4 py-1 text-sm font-bold backdrop-blur-md">
              عن المهندس
            </span>
            <h2 className="mt-4 text-3xl font-black leading-tight md:text-4xl">م. موسى بخيت</h2>
            <p className="mt-2 text-lg font-semibold text-primary-foreground/80">
              مهندس ميكاترونكس — جامعة الدلتا التكنولوجية
            </p>
            <p className="mt-6 text-lg leading-relaxed text-primary-foreground/90">
              شغفي هو تبسيط التكنولوجيا وجعلها ممتعة لكل طالب. أهدف من خلال هذه المنصة إلى توفير
              محتوى تعليمي احترافي، مجاني، ومتاح للجميع للارتقاء بمستوى أبنائنا في مادة الكمبيوتر
              وتكنولوجيا المعلومات.
            </p>
          </div>
        </div>
      </section>

      {/* 7. التواصل */}
      <section id="contact" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <SectionHead
            kicker="الدعم الفني والتواصل"
            title="نحن هنا لمساعدتك"
            sub="هل لديك استفسار أو تواجه مشكلة في حسابك؟ تواصل معنا مباشرة."
          />
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row md:gap-4">
            <Button
              asChild
              size="lg"
              className="w-full rounded-2xl bg-success px-8 text-base font-bold text-white shadow-lg transition-all hover:-translate-y-1 hover:bg-success/90 active:scale-[0.97] sm:w-auto"
            >
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="mr-2" /> تواصل عبر واتساب
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full rounded-2xl border-border bg-card px-8 text-base font-bold shadow-sm transition-all hover:-translate-y-1 hover:bg-accent active:scale-[0.97] sm:w-auto"
            >
              <a href={CONTACT.tel}>
                <Phone className="mr-2 size-5" /> اتصل بنا
              </a>
            </Button>
          </div>
          <p className="mt-6 text-sm font-bold text-muted-foreground" dir="ltr">
            {CONTACT.phoneDisplay}
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card px-4 pb-8 pt-12 md:px-8 md:pt-16">
        <div className="mx-auto grid gap-10 md:grid-cols-4 md:gap-12">
          <div className="md:col-span-1">
            <Logo />
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
              منصة تعليمية مجانية متكاملة، صممت بمعايير عالمية لجعل التكنولوجيا أسهل وأمتع.
            </p>
          </div>
          <div>
            <p className="mb-4 text-lg font-bold text-foreground">روابط سريعة</p>
            <ul className="space-y-3 text-sm font-semibold text-muted-foreground">
              <li>
                <a href="#features" className="hover:text-primary transition-colors">
                  المميزات
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-primary transition-colors">
                  عن المهندس
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-primary transition-colors">
                  تسجيل الدخول
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-4 text-lg font-bold text-foreground">المراحل الدراسية</p>
            <ul className="space-y-3 text-sm font-semibold text-muted-foreground">
              {GRADES.map((g) => (
                <li key={g.name}>
                  <Link to="/login" className="hover:text-primary transition-colors">
                    {g.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-4 text-lg font-bold text-foreground">التواصل</p>
            <ul className="space-y-3 text-sm font-semibold text-muted-foreground">
              <li>
                <a
                  href={CONTACT.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-success transition-colors"
                >
                  واتساب الدعم
                </a>
              </li>
              <li>
                <a href={CONTACT.tel} dir="ltr" className="hover:text-primary transition-colors">
                  {CONTACT.phoneDisplay}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="mx-auto mt-16 max-w-7xl border-t border-border pt-8 text-center text-sm font-semibold text-muted-foreground">
          © {new Date().getFullYear()} Eng Mousa — منصة م. موسى بخيت. جميع الحقوق محفوظة.
        </p>
      </footer>
    </div>
  );
}

function SectionHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
      <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-bold text-primary">
        {kicker}
      </span>
      <h2 className="mt-4 text-3xl font-black text-foreground md:text-5xl">{title}</h2>
      {sub && <p className="mt-3 text-base text-muted-foreground leading-relaxed md:mt-4 md:text-lg">{sub}</p>}
    </div>
  );
}
