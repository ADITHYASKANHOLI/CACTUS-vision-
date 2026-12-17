import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function getSupabaseServerClient(): {
  client: SupabaseClient | null;
  mode: "service_role" | "anon" | "unconfigured";
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    return { client: null, mode: "unconfigured" };
  }

  if (serviceRoleKey) {
    return {
      client: createClient(url, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      mode: "service_role",
    };
  }

  if (anonKey) {
    return {
      client: createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      mode: "anon",
    };
  }

  return { client: null, mode: "unconfigured" };
}
