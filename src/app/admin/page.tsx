import { getSession } from "@/lib/supabase/server";
import { Payments } from "./sections";

export const revalidate = 0;

export default async function AdminPayments() {
  const { supabase } = await getSession();
  return <Payments supabase={supabase} />;
}
