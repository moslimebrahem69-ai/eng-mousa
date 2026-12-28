import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isValidUsername, normalizeUsername, usernameToEmail } from "./identity";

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
  const rollback = async () => {
    await admin.from("profiles").delete().eq("id", id);
    await admin.auth.admin.deleteUser(id);
  };
  const { error: rErr } = await admin.from("user_roles").insert({ user_id: id, role: input.role });
  if (rErr) {
    await rollback();
    throw new Error("تعذر تجهيز صلاحية الحساب، فما اتعملش الحساب. جرّب تاني.");
  }
  // A blocked insert can come back without an error, so confirm the row is really there.
  const { count: roleCount } = await admin
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("user_id", id)
    .eq("role", input.role);
  if ((roleCount ?? 0) === 0) {
    await rollback();
    throw new Error("تعذر تجهيز صلاحية الحساب، فما اتعملش الحساب. جرّب تاني.");
  }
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
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertRole(context, ["admin", "teacher"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = await createAccount(supabaseAdmin, {
      ...data,
      role: "student",
      phone: data.phone || null,
      parentPhone: data.parentPhone || null,
    });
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

export const resolveLoginEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ identifier: z.string().trim().min(1).max(160) }).parse(d))
  .handler(async ({ data }) => {
    const raw = data.identifier.trim();
    if (raw.includes("@")) return { email: raw.toLowerCase(), reason: null as null | string };

    const username = normalizeUsername(raw);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const found = new Set<string>();

    // 1) the app's own username index
    const { data: rows } = await supabaseAdmin
      .from("profiles")
      .select("id, username")
      .ilike("username", username);
    for (const row of rows ?? []) {
      const { data: got } = await supabaseAdmin.auth.admin.getUserById(row.id);
      if (got?.user?.email) found.add(got.user.email.toLowerCase());
    }

    // 2) accounts whose address local part matches, even without a profile username
    if (found.size !== 1) {
      for (let page = 1; page <= 20; page++) {
        const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage: 200,
        });
        if (listError) break;
        for (const u of list.users) {
          if (u.email && (u.email.split("@")[0] ?? "").toLowerCase() === username) {
            found.add(u.email.toLowerCase());
          }
        }
        if (list.users.length < 200) break;
      }
    }

    const emails = [...found];
    if (emails.length === 1) return { email: emails[0], reason: null as null | string };
    if (emails.length > 1) return { email: null as string | null, reason: "ambiguous" };
    return { email: null as string | null, reason: "not_found" };
  });
