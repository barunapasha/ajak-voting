import { Suspense } from "react";
import { SignIn2 } from "@/components/ui/clean-minimal-sign-in";

export default function LoginPage() {
  return (
    <Suspense>
      <SignIn2 />
    </Suspense>
  );
}
