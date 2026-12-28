import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Arabic-Indic digits, so numbers read like the rest of the copy. */
export function toArabicDigits(value: number | string | null | undefined): string {
  if (value == null) return "";
  return String(value).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩".charAt(Number(d)));
}

/** Number that counts up once, on entry. Cheap: one rAF loop, no library. */
export function CountUp({
  to,
  duration = 900,
  suffix = "",
  className,
  arabicDigits = true,
}: {
  to: number;
  duration?: number;
  suffix?: string;
  className?: string;
  arabicDigits?: boolean;
}) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    // A zero has nothing to animate, and a tile that starts empty reads as a missing
    // number: paint the final value straight away.
    if (to === 0) {
      setValue(0);
      return;
    }
    if (prefersReducedMotion()) {
      setValue(to);
      return;
    }
    // Already on screen at mount: run now instead of waiting for the observer, which
    // may never fire for a tile that is inside the first viewport.
    const box = node.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) {
      started.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(Math.round(to * eased));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      return;
    }
    const run = () => {
      if (started.current) return;
      started.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(Math.round(to * eased));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && run()),
      { threshold: 0.35 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [to, duration]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {arabicDigits ? num(value) : value}
      {suffix}
    </span>
  );
}

/** Progress ring that fills on entry, with the value set inside it. */
export function ProgressRing({
  value,
  size = 108,
  stroke = 9,
  children,
  className,
  tone = "primary",
  track,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  className?: string;
  tone?: "primary" | "sun" | "ink";
  track?: string;
}) {
  const [shown, setShown] = useState(0);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(clamped);
      return;
    }
    const id = window.setTimeout(() => setShown(clamped), 120);
    return () => window.clearTimeout(id);
  }, [clamped]);

  const colour =
    tone === "sun" ? "var(--color-sun)" : tone === "ink" ? "var(--color-navy)" : "var(--color-primary)";

  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={track ?? "currentColor"}
          strokeWidth={stroke}
          className={track ? undefined : "text-border"}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colour}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (shown / 100) * circumference}
          style={{ transition: "stroke-dashoffset 1100ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** One number formatter for the whole product: Arabic-Indic digits, always. */
export function num(value: number | string | null | undefined): string {
  if (value == null || value === "") return "٠";
  const n = Number(value);
  if (Number.isNaN(n)) return "٠";
  return toArabicDigits(n);
}

/** خانتين بالأرقام العربية للعدادات والساعات: ٠٥:٣٢ */
export function digits2(value: number): string {
  return toArabicDigits(String(Math.max(0, Math.floor(value))).padStart(2, "0"));
}

/** Percentages always read ٢٩٪، والصفر منها «صفر٪». */
export function pct(value: number | null | undefined): string {
  return `${num(Math.round(Number(value ?? 0)))}٪`;
}

/** نفس النسبة في مكان أضيق: بتقرا ٢٩٪ أو صفر٪، ومفيش شرطة مكان رقم. */
export function pctLabel(value: number | null | undefined): string {
  return `${num(Math.round(Number(value ?? 0)))}٪`;
}

/** Dates always read ٢٧/١٢/٢٠٢٦. */
export function fmtDate(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${toArabicDigits(day)}/${toArabicDigits(month)}/${toArabicDigits(d.getFullYear())}`;
}

/** Arabic plural forms for a count: 1, 2, 3-10, 11+. */
export function arPlural(
  n: number,
  forms: { one: string; two: string; few: string; many: string },
): string {
  const v = Math.abs(n);
  if (v === 1) return forms.one;
  if (v === 2) return forms.two;
  if (v >= 3 && v <= 10) return forms.few;
  return forms.many;
}

/** قيمة إحصائية: شرطة لما مفيش رقم، ورقم عربي كبير لما فيه. */
export function stat(value: number | string | null | undefined): string {
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return num(n);
}

/**
 * عبارة عددية بالعربي الصح، من غير "١ دروس" ولا "٢ محاولتان":
 * ١ -> "محاولة واحدة"، ٢ -> "محاولتان"، ٥ -> "٥ محاولات"، ١٥ -> "١٥ محاولة".
 */
const AR_WORDS_M = ["صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
const AR_WORDS_F = ["صفر", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست", "سبع", "ثمان", "تسع", "عشر"];

/** عدد بالكلمة لحد عشرة، عشان «٥» ما تتقريش كإنها صفر. */
export function countWord(n: number | null | undefined, gender: "m" | "f" = "m"): string {
  const v = Math.abs(Number(n ?? 0));
  if (v > 10) return num(v);
  // الأعداد ٣-١٠ بتاخد عكس جنس المعدود: «ثلاثة طلاب» و«ثلاث محاولات».
  return (gender === "f" ? AR_WORDS_F[v] : AR_WORDS_M[v]) as string;
}

export function counted(
  n: number | null | undefined,
  forms: { one: string; two: string; few: string; many: string; zero?: string },
  gender: "m" | "f" = "m",
): string {
  const v = Math.abs(Number(n ?? 0));
  if (v === 0) return forms.zero ?? `بدون ${forms.many}`;
  if (v === 1) return forms.one;
  if (v === 2) return forms.two;
  if (v >= 3 && v <= 10) return `${countWord(v, gender)} ${forms.few}`;
  return `${num(v)} ${forms.many}`;
}
