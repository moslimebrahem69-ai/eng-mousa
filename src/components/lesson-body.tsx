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
          <p
            key={i}
            className="whitespace-pre-line text-[15px] leading-[2] text-navy/90"
          >
            {b.lines.join("\n")}
          </p>
        ),
      )}
    </div>
  );
}
