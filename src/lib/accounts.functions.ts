import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  isValidUsername,
  normalizeAccessCode,
  normalizeUsername,
  usernameToEmail,
} from "./identity";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomCode(len = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const accountInput = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z
    .string()
    .transform(normalizeUsername)
    .refine(isValidUsername, "اسم المستخدم غير صالح"),
  password: z.string().min(6).max(72),
});

async function createAccount(
  admin: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"],
  input: z.infer<typeof accountInput> & {
    role: "admin" | "teacher" | "student";
    gradeId?: number | null | undefined;
    groupName?: string | null | undefined;
    phone?: string | null | undefined;
    parentPhone?: string | null | undefined;
  },
) {
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("username", input.username)
    .maybeSingle();
  if (existing) throw new Error("اسم المستخدم مستخدم بالفعل");
  const { data, error } = await admin.auth.admin.createUser({
    email: usernameToEmail(input.username),
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName },
  });
  if (error || !data.user) throw new Error(error?.message ?? "تعذر إنشاء الحساب");
  const id = data.user.id;
  const { error: pErr } = await admin.from("profiles").insert({
    id,
    full_name: input.fullName,
    username: input.username,
    phone: input.phone ?? null,
    parent_phone: input.parentPhone ?? null,
    grade_id: input.role === "student" ? (input.gradeId ?? null) : null,
    group_name: input.groupName ?? null,
  });
  if (pErr) {
    await admin.auth.admin.deleteUser(id);
    throw new Error(pErr.message);
  }
  await admin.from("user_roles").insert({ user_id: id, role: input.role });
  return id;
}

async function assertRole(ctx: { supabase: any; userId: string }, roles: ("admin" | "teacher")[]) {
  for (const r of roles) {
    const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: r });
    if (data) return;
  }
  throw new Error("غير مصرح لك بهذا الإجراء");
}

/** First-run: create the very first admin. Refuses once any admin exists. */
export const bootstrapAdmin = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    accountInput.extend({ setupToken: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    // الصفحة دي مفتوحة على النت، فلازم كود سري من إعدادات البيئة قبل ما نعمل أول أدمن.
    const expected = process.env["SETUP_TOKEN"];
    if (!expected) {
      throw new Error("الإعداد مقفول: حط متغير SETUP_TOKEN في Environment Variables الأول.");
    }
    if (data.setupToken.trim() !== expected.trim()) {
      throw new Error("كود الإعداد غير صحيح.");
    }
    const { setupToken: _setupToken, ...account } = data;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");
    if ((count ?? 0) > 0) throw new Error("تم إعداد حساب المسؤول بالفعل");
    await createAccount(supabaseAdmin, { ...account, role: "admin" });
    return { ok: true };
  });

/** Public: a student creates their own account (always role "student"). */
export const selfSignup = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    accountInput
      .extend({
        fullName: z
          .string()
          .trim()
          .min(2)
          .max(100)
          .refine(
            (v) => /^[\u0600-\u06FF\s]+$/.test(v) && v.split(/\s+/).length >= 4,
            "يجب كتابة الاسم رباعياً وصحيحاً باللغة العربية.",
          ),
        phone: z
          .string()
          .trim()
          .regex(/^01[0125][0-9]{8}$/, "رقم الهاتف غير صحيح. يجب أن يتكون من 11 رقماً ويبدأ بـ 01.")
          .optional()
          .or(z.literal("")),
        parentPhone: z
          .string()
          .trim()
          .regex(/^01[0125][0-9]{8}$/, "رقم ولي الأمر غير صحيح. يجب أن يتكون من 11 رقماً.")
          .optional()
          .or(z.literal("")),
        gradeId: z.number().int().min(4).max(9),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Confirm the grade the student picked actually exists.
    const { count } = await supabaseAdmin
      .from("grades")
      .select("id", { count: "exact", head: true })
      .eq("id", data.gradeId);
    if ((count ?? 0) === 0) throw new Error("الصف الدراسي غير صحيح");
    await createAccount(supabaseAdmin, {
      ...data,
      role: "student",
      phone: data.phone,
      parentPhone: data.parentPhone || null,
    });
    return { ok: true };
  });

export const createStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    accountInput
      .extend({
        gradeId: z.number().int().min(4).max(9),
        groupName: z.string().max(60).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertRole(context, ["admin", "teacher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = await createAccount(supabaseAdmin, { ...data, role: "student" });
    return { id };
  });

export const createStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => accountInput.extend({ role: z.enum(["admin", "teacher"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertRole(context, ["admin"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = await createAccount(supabaseAdmin, data);
    return { id };
  });

async function assertCanManage(context: { supabase: any; userId: string }, targetId: string) {
  await assertRole(context, ["admin", "teacher"]);
  const { data: isAdmin } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (isAdmin) return;
  const { data: targetRoles, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", targetId)
    .in("role", ["admin", "teacher"])
    .limit(1);
  if (error) throw new Error(error.message);
  if (targetRoles?.length) throw new Error("غير مصرح لك بإدارة حسابات المعلمين");
}

export const resetPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ userId: z.string().uuid(), password: z.string().min(6).max(72) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertCanManage(context, data.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      password: data.password,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setAccountStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertCanManage(context, data.userId);
    if (data.userId === context.userId) throw new Error("لا يمكنك إيقاف حسابك");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("profiles")
      .update({ status: data.active ? "active" : "inactive" })
      .eq("id", data.userId);
    await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: data.active ? "none" : "876000h",
    });
    return { ok: true };
  });

export const generateAccessCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ studentId: z.string().uuid(), days: z.number().int().min(1).max(365) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertCanManage(context, data.studentId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const code = randomCode(8);
    const { error } = await supabaseAdmin.from("access_codes").insert({
      student_id: data.studentId,
      code_hash: await sha256(code),
      code_hint: code.slice(-3),
      expires_at: new Date(Date.now() + data.days * 86400000).toISOString(),
      created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    // Shown once to the teacher; only the hash is stored.
    return { code: `${code.slice(0, 4)}-${code.slice(4)}` };
  });

/** Public: exchange a valid access code for a one-time sign-in token. */
export const redeemAccessCode = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().min(4).max(20) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const hash = await sha256(normalizeAccessCode(data.code));
    const { data: row } = await supabaseAdmin
      .from("access_codes")
      .select("*")
      .eq("code_hash", hash)
      .maybeSingle();
    const invalid = new Error("الكود غير صحيح أو انتهت صلاحيته. اطلب كود جديد من المدرس.");
    if (!row || row.revoked) throw invalid;
    if (row.expires_at && new Date(row.expires_at) < new Date()) throw invalid;
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("username, status")
      .eq("id", row.student_id)
      .single();
    if (!profile || profile.status !== "active")
      throw new Error("الحساب موقوف حالياً. تواصل مع المدرس.");
    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: usernameToEmail(profile.username),
    });
    if (error || !link.properties?.hashed_token) throw new Error("تعذر تسجيل الدخول بالكود حالياً");
    await supabaseAdmin
      .from("access_codes")
      .update({
        redeemed_at: row.redeemed_at ?? new Date().toISOString(),
        last_used_at: new Date().toISOString(),
        use_count: row.use_count + 1,
        // الكود بيتحرق بعد أول استخدام ناجح، عشان لو حد شافه ميستخدمهوش تاني
        revoked: true,
      })
      .eq("id", row.id);
    return { tokenHash: link.properties.hashed_token, firstTime: !row.redeemed_at };
  });

