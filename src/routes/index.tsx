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
      <header className="sticky inset-x-0 top-0 z-50 px-3 pt-2 md:px-6 md:pt-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-xl border border-border bg-card px-3 py-2 md:px-6 md:py-3">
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
              className="hidden rounded-lg px-5 font-bold sm:inline-flex"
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
          <div className="mt-2 rounded-xl border border-border bg-card p-3 animate-rise lg:hidden">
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
      <section className="overflow-hidden px-3 pb-10 pt-5 md:px-8 md:pb-20 md:pt-14">
        <div className="mx-auto grid max-w-7xl grid-cols-[1.16fr_0.84fr] items-center gap-3 md:grid-cols-2 md:gap-14">
          {/* النص والأزرار */}
          <div className="z-10 min-w-0 animate-rise text-right">
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-foreground sm:gap-2 sm:px-4 sm:text-sm">
              <Sparkles className="size-3.5 sm:size-4" /> التكنولوجيا أسهل مما تتخيل
            </span>
            <h1 className="mt-3 text-[1.55rem] font-black leading-[1.2] text-navy sm:mt-6 sm:text-4xl md:text-6xl">
              تعلم التكنولوجيا <span className="text-primary">بخطوات سهلة</span>
            </h1>
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground sm:mt-5 sm:text-lg md:text-xl">
              اكتشف قدراتك مع المهندس موسى بخيت. تعلم الكمبيوتر وتكنولوجيا المعلومات من صفك وبالسرعة المناسبة لك.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:mt-8 sm:flex-row sm:gap-3">
              <Button
                asChild
                className="w-full rounded-lg px-3 text-xs font-bold sm:w-auto sm:px-6 sm:text-sm"
              >
                <Link to="/login">
                  ابدأ التعلم الآن <ArrowLeft />
                </Link>
              </Button>
              <a href="#grades" className="hidden items-center gap-2 text-sm font-bold text-primary sm:inline-flex">
                <Play className="size-4" /> تصفح الصفوف
              </a>
            </div>

            <div className="mt-3 hidden flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-muted-foreground sm:mt-7 sm:flex">
              {["محتوى تفاعلي", "اختبارات ذكية", "مجانية 100%"].map((x) => (
                <span key={x} className="flex items-center gap-2">
                  <CheckCircle2 className="size-5 text-success" />
                  {x}
                </span>
              ))}
            </div>
          </div>

          {/* الصورة والتصميم العضوي (Organic Layout) */}
          <div className="relative mx-auto w-full max-w-[430px] animate-rise" style={{ animationDelay: "100ms" }}>
            <div className="relative aspect-[4/5] max-h-[230px] overflow-hidden rounded-xl border border-border bg-card p-1.5 sm:max-h-[480px] sm:rounded-2xl sm:p-2.5">
              <img
                src="/mousa-bekhit.jpg"
                alt="المهندس موسى بخيت"
                className="h-full w-full rounded-lg object-cover object-top sm:rounded-xl"
                fetchPriority="high"
              />

              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-lg border border-border bg-card/95 p-2 sm:bottom-5 sm:left-5 sm:right-5 sm:p-4">
                <div>
                  <p className="text-xs font-black text-navy sm:text-base">م. موسى بخيت</p>
                  <p className="mt-0.5 hidden text-xs font-semibold text-muted-foreground sm:block">
                    جامعة الدلتا التكنولوجية
                  </p>
                </div>
                <span className="grid size-8 place-items-center rounded-md bg-accent text-primary sm:size-11 sm:rounded-lg">
                  <GraduationCap className="size-4 sm:size-6" />
                </span>
              </div>
            </div>
            <span className="absolute -left-1 top-4 hidden rounded-md bg-navy px-3 py-2 text-navy-foreground sm:flex">
              <Code2 className="size-5" />
            </span>
          </div>
        </div>
      </section>

      {/* 3. الصفوف الدراسية (Clean Cards) */}
      <section id="grades" className="scroll-mt-20 px-4 py-8 md:px-8 md:py-20">
        <div className="mx-auto max-w-7xl">
          <SectionHead
            kicker="الصفوف الدراسية"
            title="اختار صفك وابدأ رحلتك"
            sub="منهج متكامل يشمل الدروس، الملفات، والاختبارات التفاعلية."
          />
          <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-3">
            {GRADES.map((g, i) => (
              <Link
                key={g.name}
                to="/login"
                className="group press relative overflow-hidden rounded-xl border border-border bg-card p-4 shadow-soft transition-colors hover:border-primary/40 animate-rise md:p-6"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-10 place-items-center rounded-lg bg-accent text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground sm:size-14">
                    <g.icon className="size-5 sm:size-7" />
                  </span>
                  <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-bold text-foreground sm:px-3 sm:text-xs">
                    {g.stage}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-black leading-snug text-navy sm:mt-5 sm:text-xl">{g.name}</h3>
                <p className="mt-1 hidden text-sm leading-relaxed text-muted-foreground sm:block">{g.text}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary sm:mt-5 sm:text-sm">
                  دخول الصف <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. إزاي المنصة بتشتغل */}
      <section className="px-4 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl rounded-xl bg-accent/50 px-4 py-9 text-center md:px-12 md:py-16">
          <SectionHead kicker="خطوات بسيطة" title="كيف تبدأ التعلم؟" />
          <ol className="mt-8 grid grid-cols-2 gap-4 md:mt-12 md:gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li
                key={s.t}
                className="relative rounded-xl border border-border bg-card p-4 transition-transform active:scale-[0.985] md:p-7"
              >
                <span className="absolute left-6 top-6 text-2xl font-black text-primary/10">
                  {i + 1}
                </span>
                <span className="mx-auto grid size-12 place-items-center rounded-lg bg-primary text-primary-foreground md:size-14">
                  <s.icon className="size-6 md:size-7" />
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
                className="press flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 md:gap-5 md:p-6"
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
        <div className="mx-auto grid max-w-6xl items-center gap-6 overflow-hidden rounded-xl bg-navy p-4 text-navy-foreground md:grid-cols-[300px_1fr] md:gap-10 md:p-9">
          <div className="relative rounded-lg border border-sidebar-border p-1.5">
            <img
              src="/mousa-bekhit.jpg"
              alt="المهندس موسى بخيت"
              loading="lazy"
              className="aspect-square w-full rounded-md object-cover object-top"
            />
          </div>
          <div>
            <span className="inline-block rounded-full bg-sidebar-accent px-4 py-1 text-sm font-bold text-sidebar-foreground">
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
              variant="whatsapp"
              className="w-full rounded-lg px-8 text-base font-bold sm:w-auto"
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

