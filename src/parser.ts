export type SameSiteValue = "strict" | "lax" | "none";

export interface CookieAttributes {
  expires: Date | null;
  maxAge: number | null;
  domain: string | null;
  path: string | null;
  secure: boolean;
  httpOnly: boolean;
  sameSite: SameSiteValue | null;
  partitioned: boolean;
  priority: string | null;
  extras: Record<string, string>;
}

export interface ParsedCookie {
  name: string;
  value: string;
  attributes: CookieAttributes;
  problems: string[];
}

const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

function blankAttributes(): CookieAttributes {
  return {
    expires: null,
    maxAge: null,
    domain: null,
    path: null,
    secure: false,
    httpOnly: false,
    sameSite: null,
    partitioned: false,
    priority: null,
    extras: {},
  };
}

function parseMaxAge(raw: string, problems: string[]): number | null {
  if (!/^-?\d+$/.test(raw)) {
    problems.push(`max-age is not an integer: ${raw}`);
    return null;
  }
  return Number.parseInt(raw, 10);
}

function parseSameSite(raw: string, problems: string[]): SameSiteValue | null {
  const lowered = raw.toLowerCase();
  if (lowered === "strict" || lowered === "lax" || lowered === "none") {
    return lowered;
  }
  problems.push(`unknown samesite value: ${raw}`);
  return null;
}

export function parseSetCookie(header: string): ParsedCookie {
  const problems: string[] = [];
  const attributes = blankAttributes();
  const segments = header.split(";");
  const pair = (segments[0] ?? "").trim();
  const split = pair.indexOf("=");
  let name = "";
  let value = "";

  if (split <= 0) {
    problems.push("missing cookie name");
  } else {
    name = pair.slice(0, split).trim();
    value = pair.slice(split + 1).trim();
    if (!TOKEN.test(name)) problems.push(`invalid cookie name: ${name}`);
  }

  for (const segment of segments.slice(1)) {
    const trimmed = segment.trim();
    if (trimmed === "") continue;
    const eq = trimmed.indexOf("=");
    const key = (eq === -1 ? trimmed : trimmed.slice(0, eq)).trim().toLowerCase();
    const raw = eq === -1 ? "" : trimmed.slice(eq + 1).trim();

    switch (key) {
      case "expires": {
        const stamp = Date.parse(raw);
        if (Number.isNaN(stamp)) problems.push(`unreadable expires: ${raw}`);
        else attributes.expires = new Date(stamp);
        break;
      }
      case "max-age":
        attributes.maxAge = parseMaxAge(raw, problems);
        break;
      case "domain":
        attributes.domain = raw.replace(/^\./, "").toLowerCase() || null;
        break;
      case "path":
        attributes.path = raw || null;
        break;
      case "secure":
        attributes.secure = true;
        break;
      case "httponly":
        attributes.httpOnly = true;
        break;
      case "samesite":
        attributes.sameSite = parseSameSite(raw, problems);
        break;
      case "partitioned":
        attributes.partitioned = true;
        break;
      case "priority":
        attributes.priority = raw.toLowerCase() || null;
        break;
      default:
        attributes.extras[key] = raw;
    }
  }

  return { name, value, attributes, problems };
}

export function parseHeaderFile(text: string): ParsedCookie[] {
  const cookies: ParsedCookie[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    cookies.push(parseSetCookie(trimmed));
  }
  return cookies;
}
