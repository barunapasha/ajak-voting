// local SVG data-URI avatars: users have no photos, and names must not go to a third-party avatar API
const COLORS = ["#ffd23f", "#ff8fc7", "#7ee0b5", "#2f6bff", "#ff4d2e"];
export function initialsAvatar(name: string) {
  const initials =
    name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";
  const bg =
    COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const ink = bg === "#2f6bff" || bg === "#ff4d2e" ? "#fff" : "#141414";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="16" fill="${ink}">${initials.replace(/[<>&"]/g, "")}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
