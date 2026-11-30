# Design

The decisions behind PIAno, and why.

## One file, no network

A privacy impact assessment describes systems, data flows and weaknesses before
they are fixed. That is information an organization should not have to send to
a service to get a template filled in. PIAno is one HTML file that runs from
disk with a content security policy of `default-src 'none'`, so the browser
refuses every request the page could make. The build test fails if the built
file contains a URL, `fetch`, `XMLHttpRequest`, `WebSocket`, `eval` or
`innerHTML`.

The cost is that there is no shared workspace. One person drives, and the file
moves by download and import.

## Core and interface

`src/core.js` holds every rule: screening, scope, progress, risk levels,
readiness, hashing, approval, verification, the report, the CSV files, the zip,
and import sanitizing. It has no DOM and runs the same in the page, in Node's
test runner, and in `verify.mjs`, which loads it from the built `piano.html`
rather than from `src/`, so the verifier checks with the code the page shipped
with.

The interface in `src/ui/` is plain functions that build elements with a small
`h()` helper, one file per view. Every string goes into a text node. `build.mjs`
concatenates the sources into one script and inlines the packs as JSON.

## Two languages, not one translated

Every string a user reads exists in English and French: the interface in
`src/ui/i18n.js`, the report in `src/core.js`, and the packs as `{ en, fr }`
objects. The interface language and the report language are separate settings,
because the person filling in the assessment and the reader of the report are
often not the same. The French uses the terms of the Quebec act and of the
Commission d'accès à l'information (renseignements personnels, responsable de la
protection des renseignements personnels, incident de confidentialité), and the
references use the French forms (art., par., ann.).

The page's `lang` attribute follows the interface so screen readers change
voice. Errors raised in the core are in English and are mapped to French at the
edge.

## Paraphrase and cite

The packs ask questions in plain words and cite the section. They do not copy
the text of the Acts. Plain questions are easier to answer than statute, the
citations let a reader check the source, and the official texts carry licences
that do not allow reproduction in a project like this one. Every question is
written so that Yes is the compliant answer and carries the risk to record when
the answer is No, which is what makes one-click risks possible.

## Screening decides scope, and fails toward assessing

A framework drops out only when screening rules it out. A blank or Not sure
answer keeps it in scope. An assessment that wrongly includes a law costs a few
extra answers. One that wrongly leaves it out is a gap nobody sees. A framework
that does not apply still appears in the report with that result, so the
reader knows it was considered.

## Readiness advises, approval decides

The readiness list shows what is still open: unanswered questions, gaps
without a risk or a note, high remaining risks without an owner, destinations
without a conclusion. It does not block approval. A privacy officer may approve
with conditions while items are open, and the approval dialog lists them so the
choice is made knowingly. Approval needs only a decision and the privacy
officer's name.

## Versions, not a lock

An approved assessment is not frozen. Projects change, and an assessment that
cannot follow them is copied into a new file and the history is lost. Instead
the content hash is compared with the latest version on every render: any
change shows Changed since version N, in the interface and in the report, until
a new version is approved. Versions form a hash chain from a start value tied
to the assessment id, so a version cannot be edited, removed or moved without
verification noticing.

The report language, the last saved time and the version list are left out of
the content hash. Changing the report language is not a change to the
assessment.

## Tamper evident, honestly

The hashes live in the same file they protect, so they show consistency, not
authenticity. PIAno says so in the interface, the report, the bundle's
`VERIFY.txt` and [RECORD.md](RECORD.md), and gives the version hash a copy
button so it can be recorded somewhere the file's editor does not control.
There are no signatures: a signing key in a browser file would promise more
than it could keep.

## Imports are rebuilt

An assessment or a pack from disk is never used as it is. It is rejected if it
contains `__proto__`, `constructor` or `prototype` keys or nests deeper than 24
levels, then copied field by field with type checks, length limits and allowed
values, and unknown keys are dropped. A pack inside an assessment is validated
again. Text with control characters or direction overrides is refused in packs,
because a pack's text is shown as if it came from the tool.

## Output

The report is generated as HTML text with every value escaped, shown in an
iframe with `sandbox="allow-same-origin allow-modals"` and no `allow-scripts`,
and printed from there. CSV cells that start with `=`, `+`, `-`, `@`, a tab or
a carriage return are prefixed with an apostrophe. The bundle is a stored zip
written by the core, with a CRC32 for each file, so no compression library is
needed.

## The look

The interface takes its look from a piano, in black and white. The header is
black lacquer in both themes, and the open tab stands out in ivory: in the
ivory theme it runs into the page like a folder tab. The themes are ivory and
ebony. A keyboard strip under the header and a row of small keys for answered
questions were tried in 0.5.0 and taken out: they were ornament, and the
answered count already says the same thing. No meaning rests on hue alone: a pressed answer
inverts like a key and keeps a small dot for Yes, Partly or No, status chips
use the same dots next to their words, and the risk matrices are shaded in
grays from ivory to ebony. Headings use the system's serif (Palatino on
Windows, Iowan Old Style on macOS) because the page loads no fonts. Every text
pair holds at least 4.5 to 1 in both themes.

## Storage

Assessments are saved to `localStorage` under `piano.a.<id>`, with an index
under `piano.index`, imported packs under `piano.packs`, and the theme and
language preferences. If storage is refused, PIAno keeps working in memory and
says so. A `storage` event for the open assessment means another tab changed
it, and PIAno warns that one copy will overwrite the other unless it is kept
open in one place.
