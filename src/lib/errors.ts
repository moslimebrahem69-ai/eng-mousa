/**
 * Turns anything thrown by a form or a server function into one plain Arabic line.
 * Server validators throw a serialized zod issue array, so a raw `err.message`
 * would print a JSON blob at the user.
 */
export function errorMessage(err: unknown, fallback = "حصلت مشكلة، جرّب تاني بعد شوية."): string {
  const pick = (v: any): string | null => {
    if (typeof v === "string" && v.trim()) {
      const raw = v.trim();
      // Server functions serialise zod issues into the message string.
      if (raw.startsWith("[") || raw.startsWith("{")) {
        try {
          const parsed = JSON.parse(raw);
          const fromJson = pick(parsed);
          if (fromJson) return fromJson;
        } catch {
          /* not JSON, fall through */
        }
      }
      return raw;
    }
    if (Array.isArray(v)) {
      const messages = v.map((x) => (typeof x === "string" ? x : x?.message)).filter(Boolean);
      return messages.length ? messages.join(" · ") : null;
    }
    if (v && typeof v === "object" && typeof (v as any).message === "string") {
      return (v as any).message.trim() || null;
    }
    return null;
  };

  const arabic = (m: string | null) => (m && /[\u0600-\u06FF]/.test(m) ? m : null);

  if (err == null) return fallback;
  if (typeof err === "string") return arabic(pick(err)) ?? fallback;
  const direct = pick(err);
  if (arabic(direct)) return direct as string;
  const nested = pick((err as any)?.message) ?? pick((err as any)?.issues) ?? pick((err as any)?.error);
  if (arabic(nested)) return nested as string;
  return fallback;
}

/**
 * تفصيل الخطأ للعرض جوه الديالوج: عنوان بيقول ايه اللي فشل، ونصيحة بتقول يعمل ايه.
 * بيرجع كود قاعدة البيانات لو موجود، عشان لو احتاج يبعته للمطور.
 */
export function errorDetail(err: unknown): { title: string; hint: string; code?: string | undefined } {
  const raw = (() => {
    if (err == null) return "";
    if (typeof err === "string") return err;
    const e: any = err;
    return [e?.message, e?.details, e?.hint, e?.code].filter(Boolean).join(" ");
  })();
  const text = raw.toLowerCase();
  const code = (err as any)?.code ? String((err as any).code) : undefined;

  if (/duplicate key|unique|already registered|23505/.test(text)) {
    return {
      title: "الاسم أو العنوان مستخدم بالفعل",
      hint: "غيّره وجرّب تاني. لو بتضيف طالب وعنده حساب قبل كده، دوّر عليه في القايمة بدل ما تعمله من جديد.",
      code,
    };
  }
  if (/foreign key|violates|23503/.test(text)) {
    return {
      title: "العنصر ده مرتبط بحاجة تانية",
      hint: "امسح أو غيّر العناصر المرتبطة الأول (زي الدروس أو النتائج)، وبعدين جرّب تاني.",
      code,
    };
  }
  if (/null value|not-null|23502/.test(text)) {
    return {
      title: "فيه حقل مطلوب فاضي",
      hint: "راجع الخانات المعلّمة «مطلوب» وكمّلها، وبعدين احفظ.",
      code,
    };
  }
  if (/jwt|token|session|401|pgrst301/.test(text)) {
    return {
      title: "الجلسة انتهت",
      hint: "اعمل تحديث للصفحة وادخل تاني، وبعدين كمّل من نفس المكان.",
      code,
    };
  }
  if (/permission|policy|rls|403|42501/.test(text)) {
    return {
      title: "مالكش صلاحية للخطوة دي",
      hint: "اتأكد إنك داخل بحساب المدرس أو المسؤول، ولو المشكلة فضلت كلّم الدعم.",
      code,
    };
  }
  if (/failed to fetch|network|timeout|abort/.test(text)) {
    return {
      title: "الاتصال بالإنترنت اتقطع",
      hint: "اتأكد إنك متصل، وبعدين اضغط «جرّب تاني» — البيانات اللي كتبتها لسه موجودة.",
      code,
    };
  }
  if (/payload|too large|413/.test(text)) {
    return {
      title: "الملف أكبر من المسموح",
      hint: "اضغط الملف أو قسّمه لجزئين، وبعدين ارفعه تاني.",
      code,
    };
  }
  return {
    title: "الحفظ ما تمّش",
    hint: "جرّب تاني. لو اتكرر، ابعت كود الخطأ ده للمطور عشان يشوف السبب.",
    code,
  };
}
