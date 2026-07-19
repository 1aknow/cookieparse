# cookieparse

One `Set-Cookie` header per line in, a readable table out. `cookieparse`
splits the header, resolves the effective expiry (`Max-Age` beats
`Expires`), and surfaces the flags that matter when a session refuses
to stick.

## Quick start

```
$ cat headers.txt
sid=9f2c1a; Path=/; HttpOnly; Max-Age=3600; SameSite=Lax
prefs=dark; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Domain=.shop.test

$ node --experimental-strip-types src/cli.ts headers.txt
NAME   VALUE    DOMAIN      PATH  EXPIRES              FLAGS
sid    9f2c1a   -           /     2025-03-14 10:00:00  HttpOnly,SameSite=lax
prefs  dark     shop.test   -     2026-10-21 07:28:00  -
```

Add `--json` for machine-readable output and `--strict` when a script
should fail on malformed headers.

## How it works

Each line is split on `;`. The first segment becomes the name/value
pair, the rest are attribute pairs. Attribute names are
case-insensitive; values are trimmed but otherwise untouched. `Expires`
dates go through `Date.parse`, and `Max-Age` is converted to a timestamp
relative to the moment the CLI ran. Session cookies (no `Expires`, no
`Max-Age`) print as `session`; cookies whose computed time is in the
past print as `expired`.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--json` | off | print cookies as a JSON array |
| `--strict` | off | exit 1 if any header had problems |
| `-h`, `--help` | | print usage |

Exit codes: `0` clean run, `1` problems found with `--strict`, `2`
missing or unreadable input file.

## Output format

The table has six columns: name, value, domain, path, expires, flags.
Flags are comma separated and only include what was set. Problems such
as an unreadable `Expires` value or an unknown `SameSite` go to stderr
and, in JSON mode, into a `problems` array per cookie. Unrecognised
attributes are not dropped; they land in `extras` keyed by their
lowercased name.

## Project layout

```
src/parser.ts   header string to cookie object
src/format.ts   table and JSON rendering
src/cli.ts      argument parsing and file reading
tests/          node:test coverage for both modules
```

## Development and tests

```
git clone https://github.com/1aknow/cookieparse
cd cookieparse
node --experimental-strip-types --test tests/*.test.ts
```

No dependencies and no build step. The sources are erasable TypeScript
and run under Node 22 with `--experimental-strip-types`.

## Limitations and license

One header per line; folded or multi-line headers have to be joined
before parsing. Attribute order is not preserved. Published under the
MIT license, see `LICENSE`.
