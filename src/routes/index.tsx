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
    <div className="min-h-screen">
      {/* NAV */}
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
          <Logo light />
          <nav className="hidden items-center gap-7 lg:flex" aria-label="التنقل الرئيسي">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="text-sm font-semibold text-navy-foreground/80 transition hover:text-navy-foreground"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="hero" className="hidden sm:inline-flex">
              <Link to="/login">تسجيل الدخول</Link>
            </Button>
            <Button
              variant="glass"
              size="icon"
              className="lg:hidden"
              aria-label="القائمة"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {open && (
          <div className="mx-4 rounded-2xl bg-card p-3 shadow-lift animate-rise lg:hidden">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-4 py-3 font-semibold text-navy hover:bg-accent"
              >
                {n.label}
              </a>
            ))}
            <Button asChild className="mt-2 w-full">
              <Link to="/login">تسجيل الدخول</Link>
            </Button>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden bg-hero pt-24 text-navy-foreground md:pt-28">
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-30" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 md:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pb-24">
          <div className="animate-rise text-center lg:text-right">
            <span className="inline-flex items-center gap-2 rounded-full border border-navy-foreground/20 bg-navy-foreground/10 px-4 py-1.5 text-sm font-bold">
              <Sparkles className="size-4 text-sun" /> التكنولوجيا أسهل مما تتخيل!
            </span>
            <h1 className="mt-5 text-4xl font-black leading-tight md:text-5xl lg:text-6xl">
              أهلاً بيك في <span className="text-sun">عالم التكنولوجيا!</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-navy-foreground/80 lg:mx-0 md:text-xl">
              اتعلم، جرّب، اختبر نفسك، واكتشف قدراتك مع المهندس موسى بخيت — منصة مجانية لمادة
              الكمبيوتر وتكنولوجيا المعلومات.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild variant="hero" size="lg">
                <Link to="/login">
                  ابدأ التعلم <ArrowLeft />
                </Link>
              </Button>
              <Button asChild variant="glass" size="lg">
                <a href="#grades">اختار صفك</a>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-navy-foreground/75 lg:justify-start">
              {["6 صفوف دراسية", "ترمين لكل صف", "مجاني 100%"].map((x) => (
                <span key={x} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-turquoise" />
                  {x}
                </span>
              ))}
            </div>
          </div>

          <div
            className="relative mx-auto w-full max-w-88 animate-rise sm:max-w-sm lg:max-w-md"
            style={{ animationDelay: "120ms" }}
          >
            <div className="absolute -inset-6 rounded-[2.5rem] bg-sky/25 blur-3xl" />
            <div
              className="absolute -left-4 top-10 size-24 rounded-3xl border-2 border-sun/60 animate-float"
              aria-hidden
            />
            <div
              className="absolute -right-3 bottom-16 size-16 rounded-full bg-turquoise/40 animate-float"
              style={{ animationDelay: "1.5s" }}
              aria-hidden
            />
            <div className="relative overflow-hidden rounded-4xl border-4 border-navy-foreground/15 bg-navy shadow-lift">
              <img
                src="/mousa-bekhit.jpg"
                alt="المهندس موسى بخيت"
                className="aspect-4/5 w-full object-cover object-[50%_12%]"
                fetchPriority="high"
                onError={(e) => (e.currentTarget.style.visibility = "hidden")}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy via-navy/70 to-transparent p-5 pt-16">
                <p className="text-lg font-black">م. موسى بخيت</p>
                <p className="text-sm text-navy-foreground/80">
                  مهندس ميكاترونكس — جامعة الدلتا التكنولوجية
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GRADES */}
      <section id="grades" className="scroll-mt-6 px-4 py-20 md:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHead
            kicker="الصفوف الدراسية"
            title="اختار صفك وابدأ"
            sub="كل صف ليه الترم الأول والترم الثاني، بالدروس والملفات والاختبارات."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GRADES.map((g, i) => (
              <Link
                key={g.name}
                to="/login"
                className="group relative overflow-hidden rounded-3xl border bg-card p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-lift animate-rise"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-14 place-items-center rounded-2xl bg-accent text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <g.icon className="size-7" />
                  </span>
                  <span className="rounded-full bg-sun/20 px-3 py-1 text-xs font-bold text-navy">
                    {g.stage}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-black text-navy">{g.name}</h3>
                <p className="mt-1.5 text-muted-foreground">{g.text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 font-bold text-primary">
                  ادخل على صفك{" "}
                  <ArrowLeft className="size-4 transition group-hover:-translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW */}
      <section className="bg-surface px-4 py-20 md:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHead kicker="إزاي المنصة بتشتغل" title="5 خطوات بسيطة" />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.t} className="relative rounded-3xl bg-card p-6 text-center shadow-soft">
                <span className="absolute right-4 top-4 text-sm font-black text-sky">0{i + 1}</span>
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-gradient text-primary-foreground">
                  <s.icon className="size-6" />
                </span>
                <p className="mt-4 text-lg font-bold text-navy">{s.t}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="scroll-mt-6 px-4 py-20 md:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHead kicker="مميزات المنصة" title="كل اللي محتاجه عشان تتفوق" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div key={b.t} className="flex gap-4 rounded-3xl border bg-card p-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sun/20 text-navy">
                  <b.icon className="size-6" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-navy">{b.t}</h3>
                  <p className="mt-1 text-muted-foreground">{b.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="scroll-mt-6 px-4 pb-20 md:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-10 overflow-hidden rounded-[2rem] bg-navy p-6 text-navy-foreground md:grid-cols-[280px_1fr] md:p-10">
          <img
            src="/mousa-bekhit.jpg"
            alt="المهندس موسى بخيت"
            loading="lazy"
            className="mx-auto aspect-square w-56 rounded-3xl object-cover object-[50%_14%] md:w-full"
          />
          <div>
            <p className="font-bold text-sun">عن المهندس موسى</p>
            <h2 className="mt-2 text-3xl font-black">م. موسى بخيت</h2>
            <p className="mt-1 text-navy-foreground/75">
              مهندس ميكاترونكس — جامعة الدلتا التكنولوجية
            </p>
            <p className="mt-5 text-lg leading-relaxed text-navy-foreground/85">
              بيدرّس مادة الكمبيوتر وتكنولوجيا المعلومات والاتصالات لطلاب الصفوف الرابع والخامس
              والسادس الابتدائي والأول والثاني والثالث الإعدادي، وهدفه إن كل طالب يحس إن التكنولوجيا
              سهلة وممتعة ويقدر يتقنها بثقة.
            </p>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="scroll-mt-6 bg-surface px-4 py-20 md:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <SectionHead
            kicker="تواصل مع المدرس"
            title="عندك سؤال؟ كلّمنا"
            sub="لو محتاج حساب جديد أو نسيت كلمة السر أو عندك أي استفسار."
          />
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild variant="whatsapp" size="lg">
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle /> تواصل واتساب
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href={CONTACT.tel}>
                <Phone /> اتصل بالمدرس
              </a>
            </Button>
          </div>
          <p className="mt-4 font-semibold text-muted-foreground" dir="ltr">
            {CONTACT.phoneDisplay}
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function SectionHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <p className="font-bold text-primary">{kicker}</p>
      <h2 className="mt-2 text-3xl font-black text-navy md:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-lg text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Footer() {
  return (
    <footer className="bg-navy px-4 pb-8 pt-14 text-navy-foreground md:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo light />
          <p className="mt-4 text-sm text-navy-foreground/70">
            التكنولوجيا أسهل مما تتخيل! التعلم على المنصة مجاني بالكامل لكل الطلاب.
          </p>
        </div>
        <div>
          <p className="mb-3 font-bold">روابط</p>
          <ul className="space-y-2 text-sm text-navy-foreground/75">
            <li>
              <a href="#features">مميزات المنصة</a>
            </li>
            <li>
              <a href="#about">عن المهندس موسى</a>
            </li>
            <li>
              <Link to="/login">تسجيل الدخول</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-bold">الصفوف</p>
          <ul className="space-y-2 text-sm text-navy-foreground/75">
            {GRADES.map((g) => (
              <li key={g.name}>
                <Link to="/login">{g.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 font-bold">تواصل</p>
          <ul className="space-y-2 text-sm text-navy-foreground/75">
            <li>
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
                واتساب
              </a>
            </li>
            <li>
              <a href={CONTACT.tel} dir="ltr">
                {CONTACT.phoneDisplay}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="mx-auto mt-12 max-w-7xl border-t border-navy-foreground/10 pt-6 text-center text-xs text-navy-foreground/60">
        © {new Date().getFullYear()} Eng Mousa — م. موسى بخيت. جميع الحقوق محفوظة.
      </p>
    </footer>
  );
}
