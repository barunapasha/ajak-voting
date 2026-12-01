"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function RouteGate({
  hideExact = [],
  hidePrefix = [],
  children,
}: {
  hideExact?: string[];
  hidePrefix?: string[];
  children: ReactNode;
}) {
  const path = usePathname();
  const hidden =
    hideExact.includes(path) ||
    hidePrefix.some((p) => path === p || path.startsWith(`${p}/`));
  return hidden ? null : <>{children}</>;
}
