import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Role = "owner" | "staff" | "customer" | null;

export function useMyRole() {

  const q = useQuery({
    queryKey: ["my_role"],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) return { role: null as Role, userId: null as string | null };
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid);
      const roles = (data ?? []).map((r) => r.role as "owner" | "staff" | "customer");
      const role: Role = roles.includes("owner")
        ? "owner"
        : roles.includes("staff")
          ? "staff"
          : roles.includes("customer")
            ? "customer"
            : null;
      return { role, userId: uid };
    },
    staleTime: 60_000,
  });
  return { role: q.data?.role ?? null, userId: q.data?.userId ?? null, isLoading: q.isLoading };
}

