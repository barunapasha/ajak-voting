import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SignIn2 } from "@/components/ui/clean-minimal-sign-in";
import { getSession } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  // already signed in: no point showing the form
  const { user } = await getSession();
  if (user) redirect(safeNext((await searchParams).next));
  return (
    <Suspense>
      <SignIn2 />
    </Suspense>
  );
}
