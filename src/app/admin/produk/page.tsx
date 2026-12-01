import { getSession } from "@/lib/supabase/server";
import { Products } from "../sections";

export const revalidate = 0;

export default async function AdminProducts({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { supabase } = await getSession();
  return <Products supabase={supabase} editId={(await searchParams).edit} />;
}
