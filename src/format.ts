import type { ParsedCookie } from "./parser.ts";

export function effectiveExpiry(cookie: ParsedCookie, now: Date): Date | null {
  const { maxAge, expires } = cookie.attributes;
  if (maxAge !== null) return new Date(now.getTime() + maxAge * 1000);
  return expires;
}

export function expiryLabel(cookie: ParsedCookie, now: Date): string {
  const when = effectiveExpiry(cookie, now);
  if (when === null) return "session";
  if (when.getTime() <= now.getTime()) return "expired";
  return when.toISOString().slice(0, 19).replace("T", " ");
}

function flagList(cookie: ParsedCookie): string {
  const flags: string[] = [];
  const attributes = cookie.attributes;
  if (attributes.secure) flags.push("Secure");
  if (attributes.httpOnly) flags.push("HttpOnly");
  if (attributes.sameSite) flags.push(`SameSite=${attributes.sameSite}`);
  if (attributes.partitioned) flags.push("Partitioned");
  if (attributes.priority) flags.push(`Priority=${attributes.priority}`);
  return flags.join(",") || "-";
}

export function formatTable(cookies: ParsedCookie[], now: Date): string {
  const rows: string[][] = [["NAME", "VALUE", "DOMAIN", "PATH", "EXPIRES", "FLAGS"]];
  for (const cookie of cookies) {
    rows.push([
      cookie.name || "(none)",
      cookie.value || "(empty)",
      cookie.attributes.domain ?? "-",
      cookie.attributes.path ?? "-",
      expiryLabel(cookie, now),
      flagList(cookie),
    ]);
  }
  const widths = rows[0].map((_, index) =>
    Math.max(...rows.map((row) => row[index].length)),
  );
  return rows
    .map((row) => row.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd())
    .join("\n");
}

export function formatJson(cookies: ParsedCookie[], now: Date): string {
  return JSON.stringify(
    cookies.map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
      domain: cookie.attributes.domain,
      path: cookie.attributes.path,
      expires: expiryLabel(cookie, now),
      flags: flagList(cookie),
      problems: cookie.problems,
    })),
    null,
    2,
  );
}
