import test from "node:test";
import assert from "node:assert/strict";

import { parseSetCookie, parseHeaderFile } from "../src/parser.ts";
import { effectiveExpiry, expiryLabel, formatTable } from "../src/format.ts";

const NOW = new Date("2025-03-14T09:00:00Z");

test("reads the name/value pair and flags", () => {
  const cookie = parseSetCookie("sid=abc123; Path=/app; Secure; HttpOnly");
  assert.equal(cookie.name, "sid");
  assert.equal(cookie.value, "abc123");
  assert.equal(cookie.attributes.path, "/app");
  assert.equal(cookie.attributes.secure, true);
  assert.equal(cookie.attributes.httpOnly, true);
  assert.deepEqual(cookie.problems, []);
});

test("keeps the comma inside an expires date", () => {
  const cookie = parseSetCookie("t=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT");
  assert.equal(cookie.attributes.expires?.toISOString(), "2026-10-21T07:28:00.000Z");
});

test("max-age wins over expires when both are present", () => {
  const cookie = parseSetCookie(
    "t=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Max-Age=60",
  );
  assert.equal(effectiveExpiry(cookie, NOW)?.toISOString(), "2025-03-14T09:01:00.000Z");
});

test("negative max-age is reported as expired", () => {
  const cookie = parseSetCookie("t=1; Max-Age=-5");
  assert.equal(expiryLabel(cookie, NOW), "expired");
});

test("max-age zero is already expired", () => {
  const cookie = parseSetCookie("t=1; Max-Age=0");
  assert.equal(expiryLabel(cookie, NOW), "expired");
});

test("session cookies have no expiry", () => {
  const cookie = parseSetCookie("t=1");
  assert.equal(expiryLabel(cookie, NOW), "session");
});

test("unknown attributes are kept in extras", () => {
  const cookie = parseSetCookie("t=1; Priority=High; X-Trace=on");
  assert.equal(cookie.attributes.priority, "high");
  assert.equal(cookie.attributes.extras["x-trace"], "on");
});

test("bad values become problems instead of throws", () => {
  const cookie = parseSetCookie("t=1; SameSite=maybe; Max-Age=soon");
  assert.equal(cookie.attributes.sameSite, null);
  assert.equal(cookie.problems.length, 2);
});

test("header files skip blanks and comments", () => {
  const cookies = parseHeaderFile("# captured\n\nsid=1; Secure\nuid=2; Path=/\n");
  assert.deepEqual(cookies.map((cookie) => cookie.name), ["sid", "uid"]);
});

test("table output pads every column", () => {
  const cookies = parseHeaderFile("sid=1\nlong_name=2; Secure\n");
  const lines = formatTable(cookies, NOW).split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^NAME\s+VALUE/);
  assert.match(lines[2], /long_name/);
});
