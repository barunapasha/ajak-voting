import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) =>
              store.set(name, value, options),
            );
          } catch {
            // called from a Server Component; middleware refreshes the session instead
          }
        },
      },
    },
  );
}

export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null, balance: 0 };
  const [{ data: profile }, { data: bal }] = await Promise.all([
    supabase
      .from("profiles")
      .select("name,is_admin")
      .eq("id", user.id)
      .single(),
    supabase
      .from("my_balance")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  return { supabase, user, profile, balance: bal?.balance ?? 0 };
});
