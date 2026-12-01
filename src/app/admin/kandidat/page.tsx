import { getSession } from "@/lib/supabase/server";
import { Candidates } from "../sections";

export const revalidate = 0;

export default async function AdminCandidates({
  searchParams,
}: {
  searchParams: Promise<{ event?: string; edit?: string }>;
}) {
  const { supabase } = await getSession();
  const sp = await searchParams;
  return <Candidates supabase={supabase} eventId={sp.event} editId={sp.edit} />;
}
