#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { parseHeaderFile } from "./parser.ts";
import { formatJson, formatTable } from "./format.ts";

const USAGE = `usage: cookieparse <headers.txt> [--json] [--strict]

Reads one Set-Cookie header per line and prints a table of cookies,
their attributes and the effective expiry.`;

function main(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      json: { type: "boolean", default: false },
      strict: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help) {
    console.log(USAGE);
    return 0;
  }

  const file = positionals[0];
  if (!file) {
    console.error(USAGE);
    return 2;
  }

  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`cannot read ${file}`);
    return 2;
  }

  const cookies = parseHeaderFile(text);
  const now = new Date();
  console.log(values.json ? formatJson(cookies, now) : formatTable(cookies, now));

  const broken = cookies.filter((cookie) => cookie.problems.length > 0);
  for (const cookie of broken) {
    console.error(`${cookie.name || "(unnamed)"}: ${cookie.problems.join("; ")}`);
  }
  if (broken.length > 0 && values.strict) return 1;
  return 0;
}

process.exitCode = main(process.argv.slice(2));
