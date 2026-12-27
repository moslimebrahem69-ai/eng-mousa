import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export type Me = {
  id: string;
  full_name: string;
  username: string;
  grade_id: number | null;
  group_name: string | null;
  status: string;
  roles: string[];
  isStaff: boolean;
  isAdmin: boolean;
  gradeName: string | null;
};

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async (): Promise<Me | null> => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase.from("profiles").select("*, grades(name)").eq("id", u.user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", u.user.id),
      ]);
      if (!p) return null;
      let gradeName: string | null = (p as any).grades?.name ?? null;
      // الصف ممكن ييجي من غير العلاقة المضمّنة، فبنسأل عنه لوحده بدل ما نعرض "لم يتم تحديد الصف".
      if (!gradeName && (p as any).grade_id != null) {
        const { data: g } = await supabase
          .from("grades")
          .select("name")
          .eq("id", (p as any).grade_id)
          .maybeSingle();
        gradeName = (g as any)?.name ?? null;
      }
      const roles = (r ?? []).map((x) => x.role as string);
      return {
        ...p,
        roles,
        isStaff: roles.includes("admin") || roles.includes("teacher"),
        isAdmin: roles.includes("admin"),
        gradeName,
      };
    },
    staleTime: 60_000,
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };
}

