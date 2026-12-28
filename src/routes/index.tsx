import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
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
  Gift,
  ShieldCheck,
  Play,
  Download,
  Quote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toArabicDigits } from "@/components/data-viz";
import { useReveal } from "@/hooks/use-reveal";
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
      { property: "og:image", content: "/portraits/mousa-about.webp" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const GRADES = [
  {
    name: "الصف الرابع الابتدائي",
    short: "رابعة ابتدائي",
    stage: "ابتدائي",
    numeral: "٤",
    icon: Monitor,
    text: "أول خطوة في عالم الكمبيوتر: المكونات، والاستخدام الآمن، وأساسيات التشغيل.",
    img: "/portraits/g4.webp",
    tint: "oklch(0.40 0.072 208)",
    h: 92,
    bg: "bg-[oklch(0.40_0.072_208)]",
  },
  {
    name: "الصف الخامس الابتدائي",
    short: "خامسة ابتدائي",
    stage: "ابتدائي",
    numeral: "٥",
    icon: Keyboard,
    text: "نكمّل رحلة الاكتشاف ونتعرّف على أدوات جديدة في الكمبيوتر والإنترنت.",
    img: "/portraits/g5.webp",
    tint: "oklch(0.36 0.045 255)",
    h: 95,
    bg: "bg-[oklch(0.36_0.045_255)]",
  },
  {
    name: "الصف السادس الابتدائي",
    short: "سادسة ابتدائي",
    stage: "ابتدائي",
    numeral: "٦",
    icon: Laptop,
    text: "نجهّز نفسنا للمرحلة الجديدة بمهارات أقوى في البرمجة والتفكير.",
    img: "/portraits/g6.webp",
    tint: "oklch(0.40 0.048 155)",
    h: 90,
    bg: "bg-[oklch(0.40_0.048_155)]",
  },
  {
    name: "الصف الأول الإعدادي",
    short: "أولى إعدادي",
    stage: "إعدادي",
    numeral: "١",
    icon: Wifi,
    text: "بداية الإعدادي بفهم أعمق للتكنولوجيا والشبكات والبرمجة.",
    img: "/portraits/g7.webp",
    tint: "oklch(0.26 0.022 246)",
    h: 94,
    bg: "bg-[oklch(0.26_0.022_246)]",
  },
  {
    name: "الصف الثاني الإعدادي",
    short: "تانية إعدادي",
    stage: "إعدادي",
    numeral: "٢",
    icon: Code2,
    text: "نطوّر مهاراتنا ونطبّق اللي اتعلمناه على مشاريع عملية.",
    img: "/portraits/g8.webp",
    tint: "oklch(0.34 0.055 18)",
    h: 92,
    bg: "bg-[oklch(0.34_0.055_18)]",
  },
  {
    name: "الصف الثالث الإعدادي",
    short: "تالتة إعدادي",
    stage: "إعدادي",
    numeral: "٣",
    icon: Rocket,
    text: "نراجع ونتقن ونستعد لمرحلة الثانوي بثقة.",
    img: "/portraits/g9.webp",
    tint: "oklch(0.33 0.038 300)",
    h: 91,
    bg: "bg-[oklch(0.33_0.038_300)]",
  },
];

const STEPS = [
  { t: "اختار صفك", d: "المنهج بيتفتح على صفك الدراسي بس.", icon: GraduationCap },
  { t: "افتح درسك", d: "شرح مرتب درس ورا درس.", icon: BookOpen },
  { t: "ذاكر من الملفات", d: "مذكرات وملفات PDF في مكان واحد.", icon: FileText },
  { t: "اختبر نفسك", d: "اختبار بيتصحح فوراً ويوريك غلطك.", icon: ClipboardCheck },
  { t: "تابع مستواك", d: "تقدمك ودرجاتك محفوظة في حسابك.", icon: LineChart },
];

const BENEFITS = [
  {
    t: "مجانية بالكامل",
    d: "كل الدروس والاختبارات متاحة لكل الطلاب من غير أي اشتراك.",
    icon: Gift,
  },
  {
    t: "مصممة للموبايل أولاً",
    d: "تفتحها من أي تليفون بسهولة، وتتثبت على الشاشة الرئيسية كتطبيق.",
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
    d: "كل طالب ليه حساب خاص، ومحدش يشوف درجاتك غيرك والمدرس.",
    icon: ShieldCheck,
  },
];

function Brain(props: React.ComponentProps<typeof Sparkles>) {
  return <Sparkles {...props} />;
}

const NAV = [
  { href: "#grades", label: "الصفوف الدراسية" },
  { href: "#how", label: "إزاي بتشتغل" },
  { href: "#features", label: "مميزات المنصة" },
  { href: "#about", label: "عن المدرس" },
  { href: "#contact", label: "تواصل" },
];

function Home() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [deepScroll, setDeepScroll] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      setDeepScroll(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [navV, setNavV] = useState(0);
  const [segHover, setSegHover] = useState(0);
  useEffect(() => {
    const v = Number(new URLSearchParams(window.location.search).get("nav"));
    if (v >= 1 && v <= 3) setNavV(v);
  }, []);
  const spotMove = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const magnetMove = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.2;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.25;
    e.currentTarget.style.setProperty("--dx", `${dx.toFixed(2)}px`);
    e.currentTarget.style.setProperty("--dy", `${dy.toFixed(2)}px`);
  };

  const revealRef = useReveal<HTMLDivElement>();

  return (
    <div ref={revealRef} className="min-h-dvh bg-background">
      {/* ---------- header ---------- */}
      <header
        className={`sticky inset-x-0 top-0 z-50 transition-colors duration-300 ${
          scrolled || open
            ? "border-b border-border/80 bg-background/90 backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="container-page flex h-16 items-center justify-between gap-4 md:h-[74px]">
          <Logo light={!scrolled && !open} />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  scrolled || open
                    ? "text-foreground/70 hover:bg-surface hover:text-foreground"
                    : "text-navy-foreground/70 hover:bg-navy-foreground/10 hover:text-navy-foreground"
                }`}
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {navV === 1 && (
              <>
                <Link to="/signup" onMouseMove={spotMove} className="nav-spot cta-enter">
                  <span className="nav-spot-inner">
                    <span className="nav-spot-glow" aria-hidden />
                    <span className="relative z-[1] flex items-center gap-1.5">
                      حساب جديد
                      <ArrowLeft className="cta-arrow size-3.5 opacity-90" aria-hidden />
                    </span>
                  </span>
                </Link>
                <Link
                  to="/login"
                  className={`nav-thin ${scrolled || open ? "text-foreground" : "text-navy-foreground"}`}
                >
                  تسجيل الدخول
                </Link>
              </>
            )}
            {navV === 2 && (
              <div className="nav-seg" onMouseLeave={() => setSegHover(0)}>
                <span className="nav-seg-hi" style={{ "--i": segHover } as CSSProperties} aria-hidden />
                <Link
                  to="/signup"
                  className="nav-mag"
                  onMouseMove={magnetMove}
                  onMouseEnter={() => setSegHover(0)}
                >
                  <span>حساب جديد</span>
                  <ArrowLeft className="cta-arrow size-3.5" aria-hidden />
                </Link>
                <Link
                  to="/login"
                  className="nav-mag"
                  onMouseMove={magnetMove}
                  onMouseEnter={() => setSegHover(1)}
                >
                  <span>تسجيل الدخول</span>
                </Link>
              </div>
            )}
            {navV === 3 && (
              <>
                <Link to="/signup" className="nav-solid cta-enter">
                  حساب جديد
                  <ArrowLeft className="cta-arrow size-3.5" aria-hidden />
                </Link>
                <Link
                  to="/login"
                  className={`nav-plain ${scrolled || open ? "text-foreground" : "text-navy-foreground"}`}
                >
                  تسجيل الدخول
                </Link>
              </>
            )}
            {navV === 0 && (
            <>
            <Link to="/signup" className="cta-primary cta-enter">
              <span className="relative z-[2] flex items-center gap-1.5">
                حساب جديد
                <ArrowLeft className="cta-arrow size-3.5 opacity-90" aria-hidden />
              </span>
            </Link>
            <Link
              to="/login"
              className={`cta-ghost cta-enter-late ${
                scrolled || open
                  ? "text-foreground/75 hover:bg-surface hover:text-primary"
                  : "text-navy-foreground/85 hover:bg-navy-foreground/10 hover:text-navy-foreground"
              }`}
            >
              تسجيل الدخول
            </Link>
            </>
            )}
            <Button
              variant={scrolled || open ? "outline" : "glass"}
              size="icon"
              className="rounded-xl lg:hidden"
              aria-label="القائمة"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {open && (
          <div className="border-t border-border/70 bg-background/97 backdrop-blur-xl lg:hidden">
            <nav className="container-page flex flex-col py-2" aria-label="التنقل على الموبايل">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center rounded-xl px-3 text-[15px] font-semibold text-foreground/80 active:bg-surface"
                >
                  {n.label}
                </a>
              ))}
              <Button asChild variant="outline" className="mb-3 mt-2 h-12 rounded-xl">
                <Link to="/signup">إنشاء حساب طالب</Link>
              </Button>
            </nav>
          </div>
        )}
      </header>

      {/* ---------- hero ---------- */}
      <section className="relative -mt-16 overflow-hidden bg-navy pb-0 pt-16 text-navy-foreground md:-mt-[74px] md:pt-[74px]">
        <div className="pointer-events-none absolute inset-0 bg-hero" aria-hidden />
        <div
          className="pointer-events-none absolute -left-24 top-10 size-[320px] rounded-full bg-primary/25 blur-[90px]"
          aria-hidden
        />

        <div className="container-page relative pb-0 pt-6 md:pb-2 md:pt-10">
          <h1 className="display-1 max-w-[16ch] text-navy-foreground">
            التكنولوجيا <span className="text-sun">أسهل</span> مما تتخيل
          </h1>
          <p className="mt-4 max-w-[34ch] text-[14.5px] leading-[1.85] text-navy-foreground/70 md:text-base">
            شرح مرتب، مذكرات جاهزة، واختبارات بتصحح نفسها لكل صف من الرابع الابتدائي لتالتة
            الإعدادي.
          </p>

          <div className="mt-6 flex gap-2.5">
            <Button asChild size="lg" variant="hero" className="h-13 flex-1 rounded-2xl text-[15px] shadow-lift">
              <Link to="/login">ابدأ رحلتك</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="glass"
              className="h-13 flex-1 rounded-2xl text-[15px]"
            >
              <Link to="/login">تسجيل الدخول</Link>
            </Button>
          </div>

          <div className="relative mx-auto mt-6 h-[248px] w-full max-w-[360px] md:h-[330px]">
            <img
              src="/portraits/mousa-hero-tech.webp"
              alt="المهندس موسى بخيت، مدرس الكمبيوتر وتكنولوجيا المعلومات"
              className="absolute inset-x-0 bottom-0 mx-auto h-full w-auto object-contain object-bottom"
              style={{
                maskImage: "linear-gradient(to top, transparent 0%, #000 20%)",
                WebkitMaskImage: "linear-gradient(to top, transparent 0%, #000 20%)",
              }}
              fetchPriority="high"
              width={786}
              height={1228}
            />
          </div>
        </div>

        {/* sheet: the page surface lifts over the dark hero */}
        <div className="relative -mb-px">
          <div className="h-4 rounded-t-[26px] bg-background shadow-[0_-14px_30px_-18px_rgba(9,20,26,0.55)]" />
          <div className="bg-background pb-1 pt-4">
            <div className="container-page">
              <dl className="grid grid-cols-3 divide-x divide-border rtl:divide-x-reverse">
                {[
                  { k: "٦", v: "صفوف دراسية" },
                  { k: "PDF", v: "مذكرات لكل درس" },
                  { k: "١٠٠٪", v: "مجانية بدون اشتراك" },
                ].map((s) => (
                  <div key={s.v} className="px-2 text-center">
                    <dt className="text-[19px] font-bold text-primary md:text-2xl">{s.k}</dt>
                    <dd className="mt-0.5 text-[10.5px] font-semibold text-muted-foreground md:text-[12px]">
                      {s.v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- grades: year rail ---------- */}
      <section id="grades" data-reveal className="reveal scroll-mt-20 bg-surface-2 pb-14 pt-8 md:pb-20 md:pt-12">
        <div className="container-page">
          <SectionHead
            kicker="الصفوف الدراسية"
            title="اختار سنتك وابدأ"
            sub="كل سنة ليها محتواها وملفاتها واختباراتها. اسحب واختار سنتك، وهتلاقي كل حاجة مرتبة."
          />
        </div>

        <YearRail />

        <div className="container-page mt-6">
          <p className="flex items-center justify-center gap-2 text-center text-[12px] font-semibold text-muted-foreground md:hidden">
            <ArrowLeft className="size-3.5" /> اسحب لليسار لتشوف باقي الصفوف
          </p>
        </div>
      </section>

      {/* ---------- how it works ---------- */}
      <section id="how" data-reveal className="reveal section-y scroll-mt-20">
        <div className="container-page">
          <SectionHead kicker="خطوات بسيطة" title="إزاي تبدأ في ٥ خطوات" />
          <ol className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
            <span
              className="pointer-events-none absolute inset-x-0 top-[38px] hidden h-px bg-gradient-to-l from-transparent via-border to-transparent lg:block"
              aria-hidden
            />
            {STEPS.map((s, i) => (
              <li
                key={s.t}
                className="relative rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-xl bg-navy text-navy-foreground">
                    <s.icon className="size-5" />
                  </span>
                  <span className="text-3xl font-bold leading-none text-primary/12">
                    {toArabicDigits(i + 1)}
                  </span>
                </div>
                <p className="mt-4 text-[15px] font-bold text-navy">{s.t}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- features ---------- */}
      <section id="features" data-reveal className="reveal section-y scroll-mt-20 bg-navy text-navy-foreground">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="display-2 text-navy-foreground">بيئة تعليمية متكاملة</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-navy-foreground/70 md:text-base">
              كل اللي الطالب محتاجه في مادة الكمبيوتر في مكان واحد، بدون تعقيد وبدون اشتراك.
            </p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div
                key={b.t}
                className="group rounded-2xl border border-navy-foreground/10 bg-navy-foreground/[0.04] p-5 transition-colors hover:border-navy-foreground/20 hover:bg-navy-foreground/[0.07]"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-navy-foreground/10 text-sun">
                  <b.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-bold text-navy-foreground">{b.t}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-navy-foreground/65">
                  {b.d}
                </p>
              </div>
            ))}
          </div>

          {/* app install strip */}
          <div className="mt-10 flex flex-col items-center justify-between gap-5 rounded-2xl border border-navy-foreground/10 bg-navy-foreground/[0.05] p-5 sm:flex-row md:p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sun text-sun-foreground">
                <Download className="size-5" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-navy-foreground">
                  ثبّت المنصة على موبايلك
                </p>
                <p className="mt-0.5 text-[13px] text-navy-foreground/65">
                  من المتصفح: «إضافة إلى الشاشة الرئيسية» — وتفتح زي أي تطبيق.
                </p>
              </div>
            </div>
            <Button asChild variant="hero" className="h-12 w-full rounded-xl px-6 sm:w-auto">
              <Link to="/login">
                جرّبها الآن <ArrowLeft />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ---------- about the teacher ---------- */}
      <section id="about" data-reveal className="reveal section-y scroll-mt-20">
        <div className="container-page">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
            <div className="grid items-center gap-0 md:grid-cols-[0.85fr_1.15fr]">
              <div className="relative min-h-[320px] overflow-hidden bg-gradient-to-b from-primary-soft to-surface md:min-h-[440px]">
                <div className="absolute inset-0 grid-lines text-primary/30 opacity-70" aria-hidden />
                <img
                  src="/portraits/mousa-about.webp"
                  alt="صورة المهندس موسى بخيت"
                  loading="lazy"
                  className="absolute inset-x-0 bottom-0 mx-auto h-[96%] w-auto object-contain object-bottom"
                  width={1234}
                  height={1267}
                />
              </div>

              <div className="p-6 md:p-10 lg:p-12">
                <h2 className="display-2 text-navy">م. موسى بخيت</h2>
                <p className="mt-2 text-[15px] font-semibold text-primary md:text-base">
                  مدرس الكمبيوتر وتكنولوجيا المعلومات · المرحلة الابتدائية والإعدادية
                </p>
                <p className="mt-4 text-[15px] leading-[1.9] text-muted-foreground md:text-base">
                  شغفي إني أخلّي التكنولوجيا بسيطة وواضحة لأي طالب، مهما كان مستواه في البداية.
                  بحضّر كل درس بطريقة تبدأ من الصفر، بأمثلة من حياة الطالب، وبتمارين عملية على
                  الكمبيوتر. وكل المحتوى على المنصة مجاني: الشرح، والملفات، والاختبارات، والمتابعة.
                </p>

                <ul className="mt-6 flex flex-wrap gap-2">
                  {["منهج وزارة التربية والتعليم", "شرح خطوة بخطوة", "متابعة مستواك باستمرار"].map(
                    (x) => (
                      <li
                        key={x}
                        className="chip border border-border bg-surface text-[12px] font-semibold text-foreground/75"
                      >
                        <CheckCircle2 className="size-3.5 text-success" /> {x}
                      </li>
                    ),
                  )}
                </ul>

                <figure className="mt-7 rounded-2xl border border-border bg-surface/70 p-4">
                  <Quote className="size-5 text-sun" />
                  <blockquote className="mt-2 text-[15px] font-semibold leading-relaxed text-navy">
                    «هدفي إن كل طالب يحس إن الكمبيوتر أداة في إيده، مش مادة بيحفظها.»
                  </blockquote>
                </figure>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- contact ---------- */}
      <section id="contact" data-reveal className="reveal bg-surface-2 pb-16 pt-16 md:pb-24 md:pt-24">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-surface/80 p-6 text-center shadow-soft md:p-12">
            <div className="pointer-events-none absolute inset-0 bg-mesh" aria-hidden />
            <div className="relative">
              <h2 className="display-2 text-navy">محتاج مساعدة؟</h2>
              <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground md:text-base">
                لو عندك سؤال في الدرس، أو نسيت كلمة المرور، أو حسابك محتاج تفعيل — كلّمنا مباشرة.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" variant="whatsapp" className="h-13 rounded-xl px-6 text-base">
                  <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
                    <MessageCircle /> تواصل عبر واتساب
                  </a>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-13 rounded-xl border-border bg-card px-6 text-base"
                >
                  <a href={CONTACT.tel}>
                    <Phone /> اتصل بنا
                  </a>
                </Button>
              </div>
              <p className="mt-5 text-sm font-semibold text-muted-foreground ltr">
                {CONTACT.phoneDisplay}
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* mobile thumb-reachable action bar (app-like) */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 pb-safe backdrop-blur-xl transition-transform duration-300 md:hidden ${
          deepScroll ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex items-center gap-2 px-3 pt-2">
          <Button asChild className="h-12 flex-1 rounded-xl text-[15px] shadow-lift">
            <Link to="/login">
              ابدأ التعلم الآن <ArrowLeft />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-12 rounded-xl border-border px-4 text-[14px]">
            <a href="#grades">الصفوف</a>
          </Button>
        </div>
      </div>

      {/* ---------- footer ---------- */}
      <footer className="bg-navy pb-20 text-navy-foreground md:pb-0">
        <div className="container-page mx-auto grid max-w-4xl gap-8 py-10 sm:grid-cols-2 md:grid-cols-4 md:gap-6 md:py-12">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-navy-foreground/65">
              منصة تعليمية مجانية للكمبيوتر وتكنولوجيا المعلومات، مصممة للموبايل أولاً وللطلاب في
              كل مكان.
            </p>
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-navy-foreground">المنصة</p>
            <ul className="space-y-2.5 text-[13px] font-semibold text-navy-foreground/70">
              <li>
                <a href="#grades" className="transition-colors hover:text-sun">
                  الصفوف الدراسية
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-sun">
                  المميزات
                </a>
              </li>
              <li>
                <a href="#about" className="transition-colors hover:text-sun">
                  عن المدرس
                </a>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-sun">
                  تسجيل الدخول
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-navy-foreground">المراحل الدراسية</p>
            <ul className="space-y-2.5 text-[13px] font-semibold text-navy-foreground/70">
              {GRADES.map((g) => (
                <li key={g.name}>
                  <Link to="/login" className="transition-colors hover:text-sun">
                    {g.short}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-navy-foreground">التواصل</p>
            <ul className="space-y-2.5 text-[13px] font-semibold text-navy-foreground/70">
              <li>
                <a
                  href={CONTACT.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-sun"
                >
                  واتساب الدعم
                </a>
              </li>
              <li>
                <a href={CONTACT.tel} className="ltr inline-block transition-colors hover:text-sun">
                  {CONTACT.phoneDisplay}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-page flex flex-col items-center justify-between gap-2 py-4 text-center text-xs font-semibold text-navy-foreground/55 sm:flex-row sm:text-start">
            <p>© {new Date().getFullYear()} Eng Mousa — منصة م. موسى بخيت. جميع الحقوق محفوظة.</p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" /> محتوى تعليمي مجاني لكل الطلاب
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}


/** Rail of year cards: swipeable on mobile, grid on desktop, with the centred year marked active. */
function YearRail() {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);

  const onScroll = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const centre = rail.scrollLeft + rail.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    Array.from(rail.children).forEach((child, i) => {
      const el = child as HTMLElement;
      const childCentre = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(childCentre - centre);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setActive(best);
  }, []);


  const goTo = (i: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const el = rail.children[i] as HTMLElement | undefined;
    if (!el) return;
    rail.scrollTo({ left: el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={railRef}
        onScroll={onScroll}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-[max(1rem,calc((100vw-1180px)/2))] pb-2 pt-1 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-[var(--gutter)] lg:grid-cols-3"
        style={{ scrollbarWidth: "none" }}
      >
        {GRADES.map((g, i) => (
          <Link
            key={g.name}
            to="/login"
            style={{ "--tint": (g as any).tint } as CSSProperties}
            className={`grade-card group relative flex h-[268px] w-[84vw] max-w-[330px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[26px] p-5 shadow-card transition-[transform,opacity,box-shadow] duration-500 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] md:h-[262px] md:w-auto md:max-w-none md:scale-100 md:opacity-100 ${g.bg} ${
              active === i
                ? "scale-100 opacity-100 shadow-float md:-translate-y-0.5"
                : "scale-[0.93] opacity-70 md:scale-100 md:opacity-100"
            }`}
          >
            <span
              className="pointer-events-none absolute inset-0 grid-lines text-white opacity-[0.16]"
              aria-hidden
            />
            <span
              className="pointer-events-none absolute inset-0"
              aria-hidden
              style={{
                background:
                  "radial-gradient(56% 50% at 32% 84%, color-mix(in oklab, var(--tint), white 30%) 0%, transparent 72%)",
              }}
            />
            <span
              className="grade-numeral pointer-events-none absolute right-[1%] top-[17%] select-none text-[108px] font-bold leading-[0.78] tracking-tighter md:right-[3%] md:top-[15%] md:text-[124px]"
              style={{
                WebkitTextStroke: "2px color-mix(in oklab, var(--tint), white 55%)",
                color: "color-mix(in oklab, var(--tint), white 10%)",
              }}
              aria-hidden
            >
              {g.numeral}
            </span>

            <span
              className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-end justify-start pl-[1%] md:pl-[4%]"
              aria-hidden
              dir="ltr"
            >
              <img
                src={g.img}
                alt=""
                loading="lazy"
                className="grade-portrait h-[78%] w-auto max-w-[40%] object-contain object-bottom md:h-full md:max-w-none"
                style={{ filter: "saturate(0.92) contrast(1.03) brightness(0.98)" }}
              />
            </span>

            {/* تدرّج بلون الكارت فوق جسم الشخص، عشان يبان جوه اللون مش ملزوق عليه */}
            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%]"
              aria-hidden
              style={{
                background:
                  "linear-gradient(to top, color-mix(in oklab, var(--tint), black 12%) 0%, color-mix(in oklab, var(--tint), transparent 72%) 46%, transparent 100%)",
                mixBlendMode: "soft-light",
              }}
            />
            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/30 via-black/8 to-transparent"
              aria-hidden
            />

            <div className="relative z-10 flex items-start justify-between gap-2">
              <span className="chip border border-white/20 bg-white/10 text-[10px] font-bold text-white/85 backdrop-blur">
                المستوى {g.numeral}
              </span>
              <span className="grid size-9 place-items-center rounded-full border border-white/20 bg-white/10 text-white/80 backdrop-blur">
                <g.icon className="size-4" />
              </span>
            </div>

            <div className="relative z-10 mt-auto max-w-[52%] md:max-w-[54%]">
              <h3 className="text-[17px] font-bold text-white md:text-xl">{g.short}</h3>
              <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold text-white/70 md:text-[12px]">
                {g.stage} · {g.text.split(":")[0]}
              </p>
              <span className="grade-cta mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-[12px] font-bold text-navy group-active:scale-95">
                ادخل الصف <ArrowLeft className="grade-cta-arrow size-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* segmented position indicator */}
      <div className="container-page mt-4 flex items-center justify-center gap-1.5 md:hidden">
        {GRADES.map((g, i) => (
          <button
            key={g.name}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`اذهب إلى ${g.short}`}
            aria-current={active === i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              active === i ? "w-7 bg-primary" : "w-1.5 bg-border"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function SectionHead({
  kicker,
  title,
  sub,
}: {
  kicker: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="mb-9 max-w-2xl md:mb-12">
      <p className="text-[12.5px] font-bold text-primary">{kicker}</p>
      <h2 className="display-2 mt-2 text-navy">{title}</h2>
      {sub && <p className="lead mt-3">{sub}</p>}
    </div>
  );
}
