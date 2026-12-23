# Contributing

Open an issue before a large change. Small fixes, including corrections to the
French, can go straight to a pull request.

## Build and test

```
node build.mjs
node --test "test/*.test.mjs"
node test/e2e.mjs
```

`piano.html` is built from `src/`, `frameworks/` and `library/` and is committed.
Run `node build.mjs` after any change to those and commit the result, or the build
test fails. The browser run needs `playwright-core` and a browser, with
`PIANO_PLAYWRIGHT` pointing at the package folder. Run it with `PIANO_BROWSER` set
to `chromium`, `firefox` and `webkit` before a change to the editor or the layout:
they differ most there. `PIANO_FLOWS=builder` runs one flow.

## Rules

- No dependencies, no network, no build tooling beyond Node.
- Code is ASCII, except the French strings in `src/ui/i18n.js`, the report
  strings in `src/core.js`, the packs, the library and the tests. No em or en dashes, curly
  quotes, or hidden or combining characters anywhere: the build test checks.
- Every string a user reads exists in English and French. English uses the
  spelling program.
- Interface text goes through text nodes. Do not assign `innerHTML`.
- Anything that goes into the report is escaped. Anything that goes into a CSV
  cell goes through `csvCell`, and anything that goes into a Word or Excel part
  goes through `xml`.
- A change to what is hashed changes the schema version, and files from earlier
  versions keep verifying: `test/fixtures/` holds files those versions approved.
- A change to the Word or Excel files is opened in Word or Excel before it is
  merged. The tests check the structure, not what the page looks like.
- No regular expression lookbehind or other syntax newer than the `dialog`
  element: one unknown construct stops the whole page in an older browser.
- Core logic stays free of the DOM so it can be tested in Node.
- Keep comments to what a reader needs to use the code.

## Framework packs

Paraphrase the law in your own words and cite the section. Do not paste the
text of an Act: the official texts carry their own licences. Write each question
so that Yes is the compliant answer, end it with a question mark, and give the
risk to record when the answer is No. Say in `disclaimer` that the pack is not
legal advice. The format is in [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md), and the
framework tests check every pack in `frameworks/`.

## Library

`library/` holds the common information, the common risks and the sample, each text
as `{ "en": "...", "fr": "..." }`. Keep entries general enough for any
organization. A risk is one sentence. Its measures are a list of two to four
short lines that someone could act on. The sample is fictional and has to stay
complete: a test approves it in both languages.
