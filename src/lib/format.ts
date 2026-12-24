// Always in Vietnam time: the server (Vercel, UTC) and the browser must print the same
// day, otherwise posts published near midnight cause a hydration mismatch.
const VN_DATE = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });

export function formatDateVN(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return VN_DATE.format(d);
}

// Contentful readTime is free text ("15", "15 phút"…) -> "15 phút"; "" when there is no number.
export function readMinutes(readTime: string | number | null | undefined): string {
  const n = String(readTime ?? "").match(/\d+/)?.[0];
  return n ? `${n} phút` : "";
}

// "ngocmy@gmail.com" -> "ng****@gmail.com"
export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at < 0) return email;
  const user = email.slice(0, at);
  const domain = email.slice(at);
  if (user.length <= 2) return `${user}****${domain}`;
  return `${user.slice(0, 2)}****${domain}`;
}
