// Only same-site paths may be used as a post-login redirect: "/wallet" ok,
// "https://evil.site", "//evil.site", "/\evil.site" (browsers treat \ as /) are rejected → "/".
export function safeNext(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  )
    return "/";
  return value;
}
