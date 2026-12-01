import { getSession } from "@/lib/supabase/server";
import { Events } from "../sections";

export const revalidate = 0;

// create/edit happen in a modal on this page, so no ?edit param
export default async function AdminEvents() {
  const { supabase } = await getSession();
  return <Events supabase={supabase} />;
}
