"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// homepage ends inside the hero window and login is a focused form, so neither shows the footer
const HIDDEN = new Set(["/", "/login"]);

export function FooterGate({ children }: { children: ReactNode }) {
  return HIDDEN.has(usePathname()) ? null : <>{children}</>;
}
