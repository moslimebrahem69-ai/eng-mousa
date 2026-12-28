import { useEffect, useRef } from "react";

/**
 * بيفتح العناصر اللي عليها .reveal أو .reveal-item أول ما تبان في الشاشة، مرة واحدة بس.
 * جوه أي [data-stagger] الكروت بتاخد تأخير صغير بالترتيب، فتظهر واحدة ورا التانية.
 * لو الحركة متقفلة في النظام، العناصر بتظهر على طول من غير انتظار.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(enabled = true) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    // ترتيب الكروت جوه كل مجموعة، عشان الـ stagger يبقى محسوب مش متكرر في الـ JSX
    for (const group of Array.from(root.querySelectorAll<HTMLElement>("[data-stagger]"))) {
      const items = Array.from(group.children).filter((el): el is HTMLElement =>
        el instanceof HTMLElement ? el.classList.contains("reveal-item") : false,
      );
      items.forEach((el, i) => {
        el.style.setProperty("--reveal-delay", `${Math.min(i, 8) * 65}ms`);
      });
    }

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>(".reveal, .reveal-item"),
    );
    if (targets.length === 0) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("reveal-in"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("reveal-in");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );

    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [enabled]);

  return ref;
}
