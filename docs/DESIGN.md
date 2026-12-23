# Design

The decisions behind PIAno, and why.

## One file, no network

A privacy impact assessment describes systems, data flows and weaknesses before
they are fixed. That is information an organization should not have to send to
a service to get a template filled in. PIAno is one HTML file that runs from
disk with a content security policy of `default-src 'none'`, so the browser
refuses every request the page could make. The build test fails if the built
file contains a web address, `fetch`, `XMLHttpRequest`, `WebSocket`, `eval` or
`innerHTML`. The test names the few XML namespaces that SVG and Office files must
carry, which are identifiers and are never requested.

The cost is that there is no shared workspace. One person drives, and the file
moves by download and import.

## Core and interface

`src/core.js` holds every rule: screening, scope, progress, risk levels,
readiness, hashing, approval, verification, the layout of the document, the CSV
files, the zip, and import sanitizing. It has no DOM and runs the same in the
page, in Node's test runner, and in `verify.mjs`, which loads it from the built
`piano.html` rather than from `src/`, so the verifier checks with the code the
page shipped with. `src/document.js` and `src/office.js` turn an assessment into
documents, also without a DOM.

The interface in `src/ui/` is plain functions that build elements with a small
`h()` helper, one file per view. Every string goes into a text node. `build.mjs`
concatenates the sources into one script and inlines the packs as JSON.

A browser drops a click when the button is replaced or moves between the press and
the release. Work is saved while someone types, so the parts redrawn by a save keep
every element that would look the same (`redraw`), and what happens on leaving a
field waits until the click is over (`afterClick`).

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

## One document, five renderings

`buildDocument` in `src/document.js` describes the report once, as a list of
sections made of a few kinds of block: a heading, typed text, a table of facts, a
table. The page on the Document tab, HTML, Markdown and Word all draw that same
list, and printing uses the HTML. A section that is moved or hidden on the page is
moved or hidden everywhere, and there is no second place where a column can be
forgotten.

A column nobody filled in is left out, and the widths are worked out from the
longest word in each column, so a Word table does not break words in half.

## Word and Excel without a library

A `.docx` or `.xlsx` file is a zip of XML, and PIAno already wrote zips.
`src/office.js` writes the parts by hand, which keeps the page free of
dependencies and makes it possible to choose what matters in a file people will
go on editing: built-in heading styles, Word's own lists and numbering, repeating
header rows, a language for the spelling checker, and dates that Excel can sort.

The contents page opens without page numbers. A field marked for updating makes
Word stop on opening and ask whether to update fields that may refer to other
files, which is a poor first impression for a document sent to a regulator. The
entries are links, and Update Table adds the numbers.

## Typed text is content, layout is not

The approval has to cover every word a reader of the report could take as
approved, so titles, introductions and added sections are part of the content
hash. The order of the sections, the ones left out, the page size, the colour and
the logo are not: a privacy officer who approved an assessment has not
disapproved of it because someone made a short version for the board.

Leaving a section out can mislead all the same, so the document says which ones
are missing in its last line. The action plan and the matrix are not named, because
they only repeat the risks.

Hashing something new needs a new schema. A file with document text is
`piano.assessment/2`. A file without any stays `piano.assessment/1`, with the same
hash as before, so earlier approvals still verify and earlier versions can still
open it.

## A small markup, not HTML

Typed text is stored as a string with blank lines between paragraphs, `- ` and
`1. ` for lists, `### ` for a subheading, `**` for bold and `_` for italic. A
string is easy to hash, to limit and to check on import, it cannot carry a script,
and it reads well in the JSON. The editor shows it formatted and reads the page
back into it. What the clipboard holds goes the same way: it is parsed in an inert
document, and only its words, lists, bold and italic survive.

Lists and subheadings change the string and redraw the text instead of using the
browser's own commands, which place lists and the caret differently in each engine.

## Choose, never pre-fill

Common information and common risks are offered as lists to pick from. They are
not filled in from a project type, because an inventory nobody typed is an
inventory nobody checked. A picked risk arrives with its usual measures and a
middle rating, both there to be changed.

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
officer's name. Each open line is a link to the first thing it is waiting for.

## Versions, not a lock

An approved assessment is not frozen. Projects change, and an assessment that
cannot follow them is copied into a new file and the history is lost. Instead
the content hash is compared with the latest version on every render: any
change shows Changed since version N, in the interface and in the report, until
a new version is approved. Versions form a hash chain from a start value tied
to the assessment id, so a version cannot be edited, removed or moved without
verification noticing.

The report language, the last saved time, the version list and the layout of the
document are left out of the content hash. Changing the report language is not a
change to the assessment.

## Tamper evident, honestly

The hashes live in the same file they protect, so they show consistency, not
authenticity. PIAno says so in the interface, the report, the bundle's
`VERIFY.txt` and [RECORD.md](RECORD.md), and gives the version hash a copy
button so it can be recorded somewhere the file's editor does not control.
There are no signatures: a signing key in a browser file would promise more
than it could keep.

## Imports are rebuilt

An assessment, a pack or a backup from disk is never used as it is. It is rejected if it
contains `__proto__`, `constructor` or `prototype` keys or nests deeper than 24
levels, then copied field by field with type checks, length limits and allowed
values, and unknown keys are dropped. A pack inside an assessment is validated
again. Text with control characters or direction overrides is refused in packs,
because a pack's text is shown as if it came from the tool.

## Output

The HTML report has every value escaped and carries a content security policy of
its own. It is printed from an iframe with
`sandbox="allow-same-origin allow-modals"` and no `allow-scripts`. Text in Word
and Excel files is escaped, and characters XML does not allow are dropped. Excel
cells hold text, never formulas. CSV cells that start with `=`, `+`, `-`, `@`, a
tab or a carriage return are prefixed with an apostrophe, and the files start with
a byte order mark, without which Excel misreads accents. The bundle is a stored
zip written by the core, with a CRC32 for each file, so no compression library is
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
pair holds at least 4.5 to 1 in both themes. The page of the document stays white in
both, because that is how it prints.

## Storage

Assessments are saved to `localStorage` under `piano.a.<id>`, with an index
under `piano.index`, imported packs under `piano.packs`, the choices kept for new
assessments under `piano.defaults`, and the theme and language preferences.

A tab writes only when something changed in it. A `storage` event for the open
assessment means another tab changed it, and this one takes the new copy, so the
tab in the background follows the one in use, and closing it writes nothing old
back. If both changed at once, PIAno warns that one copy will overwrite the
other.

If storage is refused or full, PIAno keeps the latest copy in memory, reads that
one from then on, and shows a notice with a copy to download until saving works
again. A backup is one JSON file, `piano.backup/1`, with every assessment, the
imported packs and the kept choices. Restoring it checks each one like any other
import.
