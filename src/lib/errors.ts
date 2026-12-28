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

/** السبب الفعلي للخطأ، من نص الخطأ أو كود قاعدة البيانات. */
export type ErrorCause =
  | "duplicate"
  | "related"
  | "required"
  | "session"
  | "permission"
  | "network"
  | "tooLarge"
  | "unknown";

/** كلام الفورم نفسه: عنوان بيقول ايه اللي فشل، ونصيحة بتقول يعمل ايه. */
export type ErrorWords = { title: string; hint: string };

/**
 * كل فورم بيكتب نصيحته بنفسه. السبب اللي الفورم ماعندهوش كلام ليه بياخد
 * السطر المحايد بتاع الفورم ده، مش نصيحة مستعارة من فورم تاني.
 */
export type FormErrorCopy = {
  neutral: ErrorWords;
  causes?: Partial<Record<ErrorCause, ErrorWords>>;
};

export function errorCause(err: unknown): ErrorCause {
  const raw = (() => {
    if (err == null) return "";
    if (typeof err === "string") return err;
    const e: any = err;
    return [e?.message, e?.details, e?.hint, e?.code].filter(Boolean).join(" ");
  })();
  const text = raw.toLowerCase();

  if (/duplicate key|unique|already registered|23505/.test(text)) return "duplicate";
  if (/foreign key|violates|23503/.test(text)) return "related";
  if (/null value|not-null|23502/.test(text)) return "required";
  if (/jwt|token|session|401|pgrst301/.test(text)) return "session";
  if (/permission|policy|rls|403|42501/.test(text)) return "permission";
  if (/failed to fetch|network|timeout|abort/.test(text)) return "network";
  if (/payload|too large|413/.test(text)) return "tooLarge";
  return "unknown";
}

/**
 * تفصيل الخطأ للعرض جوه الفورم: بياخد كلام الفورم اللي هو فيه، ويرجع
 * العنوان والنصيحة بتوعه، وكود قاعدة البيانات لو موجود عشان لو احتاج يبعته للمطور.
 */
export function errorDetail(
  err: unknown,
  copy: FormErrorCopy,
): { title: string; hint: string; code?: string | undefined } {
  const cause = errorCause(err);
  const words = copy.causes?.[cause] ?? copy.neutral;
  const code = (err as any)?.code ? String((err as any).code) : undefined;
  return { title: words.title, hint: words.hint, code };
}

// أسباب مش خاصة بفورم معين: الشبكة، الجلسة، الصلاحية. الفورم بيختار يستخدمها
// أو لأ، ولو استخدمها بتبقى نصيحتها نفسها في أي مكان.
const NETWORK: ErrorWords = {
  title: "الاتصال بالإنترنت اتقطع",
  hint: "اتأكد إنك متصل، وبعدين اضغط «جرّب تاني» — البيانات اللي كتبتها لسه موجودة.",
};
const SESSION: ErrorWords = {
  title: "الجلسة انتهت",
  hint: "اعمل تحديث للصفحة وادخل تاني، وبعدين كمّل من نفس المكان.",
};
const PERMISSION: ErrorWords = {
  title: "مالكش صلاحية للخطوة دي",
  hint: "اتأكد إنك داخل بحساب المدرس أو المسؤول، ولو المشكلة فضلت كلّم الدعم.",
};

/** فورم الطالب: كلامه زي ما هو. */
export const copyStudentForm: FormErrorCopy = {
  neutral: {
    title: "الحفظ ما تمّش",
    hint: "جرّب تاني. لو اتكرر، ابعت كود الخطأ ده للمطور عشان يشوف السبب.",
  },
  causes: {
    duplicate: {
      title: "الاسم أو العنوان مستخدم بالفعل",
      hint: "غيّره وجرّب تاني. لو بتضيف طالب وعنده حساب قبل كده، دوّر عليه في القايمة بدل ما تعمله من جديد.",
    },
    related: {
      title: "العنصر ده مرتبط بحاجة تانية",
      hint: "امسح أو غيّر العناصر المرتبطة الأول (زي الدروس أو النتائج)، وبعدين جرّب تاني.",
    },
    required: {
      title: "فيه حقل مطلوب فاضي",
      hint: "راجع الخانات المعلّمة «مطلوب» وكمّلها، وبعدين احفظ.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: NETWORK,
    tooLarge: {
      title: "الملف أكبر من المسموح",
      hint: "اضغط الملف أو قسّمه لجزئين، وبعدين ارفعه تاني.",
    },
  },
};

/** فورم الإعلان: كلامه بيخص الإعلان. */
export const copyAnnouncementForm: FormErrorCopy = {
  neutral: {
    title: "الإعلان ما اتنشرش",
    hint: "الإعلان زي ما كتبته لسه في الديالوج، مفيش حاجة اتنشرت. اضغط «نشر» تاني، ولو اتكرر ابعت كود الخطأ ده للمطور.",
  },
  causes: {
    duplicate: {
      title: "العنوان ده مستخدم قبل كده",
      hint: "فيه إعلان تاني بنفس العنوان. غيّر عنوان الإعلان وجرّب تاني.",
    },
    related: {
      title: "الصف اللي اخترته مش موجود",
      hint: "ارجع اختار الصف تاني، أو سيب الإعلان لكل الطلاب.",
    },
    required: {
      title: "فيه حقل مطلوب فاضي",
      hint: "عنوان الإعلان ونصه مطلوبين. كمّلهم وبعدين انشر.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: NETWORK,
    tooLarge: {
      title: "نص الإعلان أطول من المسموح",
      hint: "قصّر النص شوية أو قسّمه على إعلانين، وبعدين انشر.",
    },
  },
};

/** فورم الكتاب: كلامه بيخص الكتاب والملف. */
export const copyBookForm: FormErrorCopy = {
  neutral: {
    title: "الكتاب ما اترفعش",
    hint: "الملف اللي اخترته لسه في الديالوج، مفيش حاجة اترفعت. اضغط «رفع وحفظ الملف» تاني، ولو اتكرر ابعت كود الخطأ ده للمطور.",
  },
  causes: {
    duplicate: {
      title: "العنوان ده مستخدم قبل كده",
      hint: "فيه كتاب تاني بنفس العنوان. غيّر عنوان الكتاب وجرّب تاني.",
    },
    related: {
      title: "الصف أو الترم مش موجودين",
      hint: "ارجع اختار الصف والترم تاني، وبعدين ارفع الملف.",
    },
    required: {
      title: "فيه حقل مطلوب فاضي",
      hint: "العنوان والملف مطلوبين. اختار الملف واكتب العنوان، وبعدين ارفع.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: {
      title: "الاتصال بالإنترنت اتقطع",
      hint: "الرفع وقف في النص. اتأكد إنك متصل، وبعدين اضغط «رفع وحفظ الملف» تاني.",
    },
    tooLarge: {
      title: "الملف أكبر من المسموح",
      hint: "اضغط الملف أو قسّمه لجزئين، وبعدين ارفعه تاني.",
    },
  },
};

/** ديالوج «اختبار جديد»: الكلام بيخص الاختبار، مش الطالب. */
export const copyAssessmentCreate: FormErrorCopy = {
  neutral: {
    title: "الاختبار ما اتعملش",
    hint: "مفيش اختبار اتسجل. جرّب تاني، ولو اتكرر ابعت كود الخطأ ده للمطور.",
  },
  causes: {
    duplicate: {
      title: "العنوان ده مستخدم قبل كده",
      hint: "فيه اختبار بنفس العنوان في نفس الدرس أو الوحدة. غيّر العنوان، أو افتح الاختبار الموجود من القايمة وكمّل عليه.",
    },
    related: {
      title: "الترم أو الوحدة أو الدرس مش موجودين",
      hint: "اللي اخترتهم من فوق اتغيروا. اختار الترم والوحدة والدرس تاني، وبعدين جرّب.",
    },
    required: {
      title: "فيه حقل مطلوب فاضي",
      hint: "العنوان والترم مطلوبين، والوحدة والدرس حسب نوع الاختبار. كمّل الناقص وبعدين جرّب.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: NETWORK,
  },
};

/** صفحة إعداد الاختبار: حفظ الإعدادات ونشر الاختبار. */
export const copyAssessmentPage: FormErrorCopy = {
  neutral: {
    title: "الإعدادات ما اتحفظتش",
    hint: "التغييرات اللي عملتها لسه على الشاشة ومش محفوظة. اضغط «حفظ الإعدادات» تاني، ولو اتكرر ابعت كود الخطأ ده للمطور.",
  },
  causes: {
    duplicate: {
      title: "العنوان ده مستخدم قبل كده",
      hint: "فيه اختبار تاني بنفس العنوان في نفس الدرس أو الوحدة. غيّر عنوان الاختبار ده، وبعدين احفظ.",
    },
    related: {
      title: "الاختبار ده مش موجود",
      hint: "ممكن يكون اتحذف في تاب تاني. اعمل تحديث للصفحة وارجع للاختبارات.",
    },
    required: {
      title: "فيه حقل مطلوب فاضي",
      hint: "العنوان لازم يفضل موجود. راجع الخانات المعلّمة «مطلوب» وكمّلها، وبعدين احفظ.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: NETWORK,
  },
};

/** محرر السؤال: الخطأ بيخص السؤال اللي في إيده، والكلام بيطمنه إن شغله لسه مكانه. */
export const copyQuestionEditor: FormErrorCopy = {
  neutral: {
    title: "السؤال ما اتحفظش",
    hint: "السؤال زي ما كتبته لسه على الشاشة، مفيش حاجة ضاعت. اضغط «حفظ تعديلات السؤال» تاني.",
  },
  causes: {
    required: {
      title: "فيه حقل مطلوب فاضي",
      hint: "نص السؤال والدرجة لازم يكونوا موجودين. كمّلهم وبعدين احفظ.",
    },
    related: {
      title: "الاختبار ده مش موجود",
      hint: "ممكن الصفحة بقت قديمة. اعمل تحديث للصفحة، وبعدين افتح الاختبار من القايمة.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: NETWORK,
  },
};

/** شاشة التصحيح: الخطأ بيخص درجة سؤال، والكلام بيطمنه إن اللي كتبه لسه مكانه. */
export const copyGradeForm: FormErrorCopy = {
  neutral: {
    title: "الدرجة ما اتحفظتش",
    hint: "الدرجة اللي كتبتها لسه في الخانة. اضغط «حفظ» تاني، ولو اتكرر ابعت كود الخطأ ده للمطور.",
  },
  causes: {
    related: {
      title: "الإجابة دي مش موجودة",
      hint: "ممكن المحاولة اتغيرت في تاب تاني. اقفل الشاشة وافتح المحاولة من القايمة تاني.",
    },
    required: {
      title: "الدرجة مش مظبوطة",
      hint: "اكتب رقم من صفر لحد الدرجة الكاملة للسؤال.",
    },
    session: SESSION,
    permission: PERMISSION,
    network: NETWORK,
  },
};
