# Contributing

Open an issue before a large change. Small fixes, including corrections to the
French, can go straight to a pull request.

## Build and test

```
node build.mjs
node --test "test/*.test.mjs"
node test/e2e.mjs
```

`piano.html` is built from `src/` and `frameworks/` and is committed. Run
`node build.mjs` after any change to those and commit the result, or the build
test fails. The browser run needs `playwright-core` and a Chromium, with
`PIANO_PLAYWRIGHT` pointing at the package folder.

## Rules

- No dependencies, no network, no build tooling beyond Node.
- Code is ASCII, except the French strings in `src/ui/i18n.js`, the report
  strings in `src/core.js`, the packs and the tests. No em or en dashes, curly
  quotes, or hidden or combining characters anywhere: the build test checks.
- Every string a user reads exists in English and French. English uses the
  spelling program.
- Interface text goes through text nodes. Do not assign `innerHTML`.
- Anything that goes into the report is escaped. Anything that goes into a CSV
  cell goes through `csvCell`.
- A change to what is hashed changes the schema version. The schema names end
  in `/1` on purpose.
- Core logic stays free of the DOM so it can be tested in Node.
- Keep comments to what a reader needs to use the code.

## Framework packs

Paraphrase the law in your own words and cite the section. Do not paste the
text of an Act: the official texts carry their own licences. Write each question
so that Yes is the compliant answer, end it with a question mark, and give the
risk to record when the answer is No. Say in `disclaimer` that the pack is not
legal advice. The format is in [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md), and the
framework tests check every pack in `frameworks/`.
