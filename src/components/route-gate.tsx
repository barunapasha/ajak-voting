"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Hides site chrome on routes that don't want it: exact paths, or whole sections by prefix (e.g. everything under /admin).
export function RouteGate({ hideExact = [], hidePrefix = [], children }: { hideExact?: string[]; hidePrefix?: string[]; children: ReactNode }) {
  const path = usePathname();
  const hidden = hideExact.includes(path) || hidePrefix.some((p) => path === p || path.startsWith(`${p}/`));
  return hidden ? null : <>{children}</>;
}
