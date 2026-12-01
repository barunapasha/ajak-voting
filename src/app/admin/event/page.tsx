import { getSession } from "@/lib/supabase/server";
import { Events } from "../sections";

export const revalidate = 0;

export default async function AdminEvents() {
  const { supabase } = await getSession();
  return <Events supabase={supabase} />;
}
