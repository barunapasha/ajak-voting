import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

// Email links land here: verify, set the session cookie, continue signed in.
// token_hash works on any device; code (default Supabase template) only in the browser that signed up.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const token_hash = p.get("token_hash");
  const type = p.get("type") as EmailOtpType | null;
  const code = p.get("code");
  const next = safeNext(p.get("next"));
  const supabase = await createClient();
  let ok = false;
  if (token_hash && type)
    ok = !(await supabase.auth.verifyOtp({ token_hash, type })).error;
  else if (code)
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  if (ok) redirect(next);
  // a code means Supabase already confirmed the email; exchange only fails in another browser
  if (code && next !== "/reset")
    redirect(`/login?confirmed=1&next=${encodeURIComponent(next)}`);
  redirect("/login?error=link");
}
