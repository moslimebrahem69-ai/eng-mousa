import type { ReactElement } from "react";

/**
 * Renders a lesson body.
 *
 * The body arrives as plain text in `lessons.description`, with lines of HTML
 * and CSS mixed into the Arabic prose. Prose stays RTL; a run of code lines is
 * shown as one block that is monospace and isolated LTR, and any Arabic inside
 * a code line is wrapped in <bdi> so it keeps its own direction instead of
 * jumping to the wrong end of the line.
 */

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

function isCodeLine(line: string) {
  const t = line.trim();
  if (!t) return false;
  if (/^<\/?[a-z][\w-]*(\s|>|\/>)/i.test(t)) return true; // <div ...> or </div>
  if (/^[.#]?[a-zA-Z][\w-]*\s*\{/.test(t)) return true; // selector {
  if (/^[a-z-]+\s*:\s*[^;]+;?$/i.test(t)) return true; // property: value;
  if (/^[{}]$/.test(t)) return true;
  if (/^<!DOCTYPE|^<!--|^-->$/i.test(t)) return true;
  if (/^(\s{2,}|\t)/.test(line)) return true; // indented code
  return false;
}

function CodeLine({ line }: { line: string }) {
  // Split the line into Arabic and non-Arabic runs; each Arabic run is isolated.
  const parts: { text: string; arabic: boolean }[] = [];
  let buf = "";
  let mode = false;
  for (const ch of line) {
    const isAr = ARABIC.test(ch);
    if (isAr !== mode && buf) {
      parts.push({ text: buf, arabic: mode });
      buf = "";
    }
    mode = isAr;
    buf += ch;
  }
  if (buf) parts.push({ text: buf, arabic: mode });
  return (
    <>
      {parts.map((p, i) =>
        p.arabic ? (
          <bdi key={i} dir="rtl" className="font-sans">
            {p.text}
          </bdi>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function CodeBlock({ lines }: { lines: string[] }) {
  return (
    <pre
      dir="ltr"
      className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#0b1f26] p-3 text-left"
      style={{ unicodeBidi: "isolate" }}
    >
      <code
        dir="ltr"
        className="block whitespace-pre font-mono text-[12.5px] leading-[1.9] text-[#d7e6ea]"
        style={{ unicodeBidi: "isolate" }}
      >
        {lines.map((l, i) => (
          <div key={i} className="min-h-[1.9em]">
            <CodeLine line={l} />
          </div>
        ))}
      </code>
    </pre>
  );
}

/* العناوين جوه الشرح: السطور اللي زي "المطلوب: ..." أو "خطوات الحل" كانت بتطلع
   بنفس شكل باقي الكلام، فالدرس بيبقى كتلة واحدة مفيش فيها حاجة تتقري بسرعة. */
const AR_LABEL = /^([\u0600-\u06FF][\u0600-\u06FF\s]{1,24})\s*:\s*(\S.*)$/;
const HEADING_START =
  /^(أهداف|الهدف|المطلوب|نشاط|تدريب|ملاحظة|ملحوظة|خطوات|مثال|الكود|الواجب|تطبيق|تمهيد|مقدمة|الخلاصة|ملخص|تعريف|سؤال|إجابة|الحل|الناتج|النتيجة)\b/;

function headingKind(line: string): "h" | "label" | null {
  const t = line.trim();
  if (!t || t.length > 80) return null;
  if (AR_LABEL.test(t)) return "label";
  if (t.length <= 45 && !t.endsWith(".") && (t.endsWith(":") || HEADING_START.test(t))) return "h";
  return null;
}

function ProseBlock({ lines }: { lines: string[] }) {
  const out: ReactElement[] = [];
  let buf: string[] = [];
  const flush = () => {
    if (!buf.length) return;
    out.push(
      <p key={`p${out.length}`} className="mb-2.5 whitespace-pre-line text-[15px] leading-[2] text-ink/90">
        {buf.join("\n")}
      </p>,
    );
    buf = [];
  };
  lines.forEach((raw, i) => {
    const t = raw.trim();
    if (!t) {
      buf.push(raw);
      return;
    }
    const kind = headingKind(raw);
    if (kind === "h") {
      flush();
      out.push(
        <h3 key={`h${i}`} className="mb-1.5 mt-4 text-[14.5px] font-bold text-primary-deep">
          {t}
        </h3>,
      );
      return;
    }
    if (kind === "label") {
      flush();
      const m = t.match(AR_LABEL)!;
      out.push(
        <p key={`l${i}`} className="mb-2.5 text-[15px] leading-[2] text-ink/90">
          <span className="font-bold text-primary-deep">{(m[1] ?? "").trim()}:</span> {m[2] ?? ""}
        </p>,
      );
      return;
    }
    buf.push(raw);
  });
  flush();
  return <>{out}</>;
}

export function LessonBody({ text, className }: { text: string; className?: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ({ kind: "p"; lines: string[] } | { kind: "code"; lines: string[] })[] = [];
  let buf: string[] = [];
  let inCode = false;

  const flush = () => {
    if (buf.length) {
      blocks.push({ kind: inCode ? "code" : "p", lines: buf });
      buf = [];
    }
  };

  for (const line of lines) {
    const code = isCodeLine(line);
    if (code !== inCode && buf.length) {
      // A blank line inside a code block does not end it.
      if (!(inCode && line.trim() === "")) flush();
    }
    if (code) inCode = true;
    else if (inCode && line.trim() !== "") inCode = false;
    buf.push(line);
  }
  flush();

  return (
    <div className={className}>
      {blocks.map((b, i) =>
        b.kind === "code" ? (
          <CodeBlock key={i} lines={b.lines} />
        ) : (
          <ProseBlock key={i} lines={b.lines} />
        ),
      )}
    </div>
  );
}
