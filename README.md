<p align="center">
  <img src="docs/logo.svg" width="96" alt="PIAno logo">
</p>

<h1 align="center">PIAno</h1>

<p align="center">
  <b>Privacy impact assessments, one key at a time.</b><br>
  Quebec Law 25, PIPEDA and Ontario PHIPA from one offline HTML file, in English and French:<br>
  guided steps, the questions each law asks, risks, a decision, and a report you build on the page and finish in Word.
</p>

<p align="center">
  <a href="https://github.com/dboudreau00/PIAno/actions/workflows/ci.yml"><img src="https://github.com/dboudreau00/PIAno/actions/workflows/ci.yml/badge.svg" alt="ci"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/dboudreau00/PIAno" alt="license"></a>
  <img src="https://img.shields.io/badge/dependencies-none-22c55e" alt="no dependencies">
  <img src="https://img.shields.io/badge/network-none-22c55e" alt="no network">
  <img src="https://img.shields.io/badge/langues-EN%20%7C%20FR-121213" alt="English and French">
</p>

<p align="center">
  <img src="docs/screenshots/09-document.png" width="900" alt="The PIAno Document tab: the sections of the report on the left, the report itself as a page you can type on, and the Word, PDF and Excel exports with the page setup on the right">
</p>

<p align="center"><a href="README.fr.md">Lire en français</a></p>

## Contents

- [Why](#why)
- [What it does](#what-it-does)
- [Quick start](#quick-start)
- [A tour](#a-tour)
- [How an assessment runs](#how-an-assessment-runs)
- [Building the document](#building-the-document)
- [Frameworks](#frameworks)
- [What you get out](#what-you-get-out)
- [Approvals and the record](#approvals-and-the-record)
- [Verifying](#verifying)
- [Your own frameworks](#your-own-frameworks)
- [Privacy and security](#privacy-and-security)
- [Accessibility and browsers](#accessibility-and-browsers)
- [Limits](#limits)
- [Questions](#questions)
- [Development](#development)
- [Contributing, security and licence](#contributing-security-and-licence)

## Why

Since September 2023, an enterprise covered by Quebec's private sector act has
to assess the privacy factors of every project that acquires, develops or
overhauls a system holding personal information, and every communication of
personal information outside Quebec. PIPEDA and Ontario's PHIPA do not require
an assessment for every project, but an assessment is how an organization shows
that a new use of personal information meets them.

What usually exists is a Word template: forty questions nobody can map back to a
section, a risk table pasted from the last project, and an approval that is a
name typed at the bottom. Nobody can say which version the privacy officer
signed, or whether the answers changed after they did.

PIAno makes the assessment the record. You work through it in one HTML file, in
English or French, and what comes out is a Word report in either language, a
risk register, a data inventory, and a hash-chained history of every approved
version that someone else can check.

## What it does

**Steps that show what is left.** Each tab leads to the next, a check marks the
ones that are complete, and the list before approval opens whatever is still
missing. A finished sample, one click from the home page, shows what a complete
assessment looks like.

**Screening first.** Each framework starts with two or three questions that
decide whether it applies. Quebec Law 25 for new systems applies only when all
three of its questions are Yes. The others apply when any one is. A framework
that does not apply drops out of the requirements, and the report says why.

**The questions each law asks, with the section.** Fifty-two questions across
four frameworks, each with its reference (s. 3.3, Sch. 1, 4.7, O. Reg. 329/04,
s. 6(3)), a plain explanation, and the risk to record when the answer is No.
Answer Yes, Partly, No or N.A., add a note, and turn any gap into a risk with
one click. Show only the unanswered questions or only the gaps, or jump to the
next one that is open.

**A data inventory that does the proportionality work.** Choose the usual kinds
of personal information from a list or add your own, then type in the table: the
category, whether it is sensitive, its purpose, source, retention, location, who
has access and who it is shared with. Record the number of people concerned, the
medium and where the information is kept: the factors the depth of a Law 25
assessment has to match.

**Communications outside Quebec, one destination at a time.** For each recipient
record the purposes, the information sent, its sensitivity, the protection
measures including contractual ones, the legal framework at the destination,
whether a written agreement is in place, and the conclusion: adequate or not.
These are the four factors and the two conditions of s. 17.

**Risks before and after measures.** Rate likelihood and impact from 1 to 3,
record the measures, an owner, a due date and the rating after measures. Two
3 by 3 matrices show where the risks sit before and after. Common risks, with
the measures that usually go with them, can be picked from a list and edited.

**A conclusion and an approval.** Write the summary, choose Proceed, Proceed
with conditions or Do not proceed, set the conditions and the next review date,
and name the project owner and the privacy officer. A readiness list shows what
is still open (unanswered questions, gaps without a risk or a note, high risks
without an owner, destinations without a conclusion) before you approve.

**A document you build, then keep editing.** The report is a page you type on.
Reorder, rename, hide or add sections, write between the tables, and set the
cover, logo and page size. Export it to Word with real headings, lists, contents
and repeating table headers, or print it, or take the registers to Excel.

**Versions you can verify.** Approving hashes the whole assessment into a new
version that is chained to the one before it. Change anything afterwards and
PIAno shows Changed since version N until a new version is approved. The Verify
page, or `node verify.mjs`, recomputes every hash from the file alone.

**English and French, separately.** The interface follows the browser language
until you choose, and the report language is chosen on its own, so a team that
works in English can hand the Commission d'accès à l'information a French
report. The questions, the help, the references and the report are written in
both languages.

## Quick start

1. Get `piano.html` from the root of this repository. Each tagged release also
   attaches it with `verify.mjs` and a `SHA256SUMS` file.
2. Open it in a browser. There is nothing to install and no server.
3. Press Open the sample to look around a finished assessment. To start your
   own, name the project, keep the frameworks you need ticked, and press Create
   assessment.

Assessments are saved in the browser as you go. Back up all, on the home page,
puts every one of them in a single file, and Import assessment brings them back
on any machine.

## A tour

The interface takes its look from a piano. The header is black lacquer in both
themes, and the open tab stands out in ivory. Pressed answers invert like keys,
with a small dot for Yes, Partly or No. Framework packs are drawn as keys, and
the risk matrices are shaded from ivory to ebony. There are two themes, ivory
and ebony, and apart from those dots, and the colours a document needs, the page
is black and white.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-home.png" width="430" alt="Home"><br>Home: the frameworks to include, the sample, and the assessments saved on this device, with import and backup</td>
    <td width="50%"><img src="docs/screenshots/02-project.png" width="430" alt="Project"><br>Project: the description, purposes, owner, privacy officer and the frameworks in this assessment</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/03-screening.png" width="430" alt="Screening"><br>Screening: a few questions per framework decide whether it applies</td>
    <td><img src="docs/screenshots/04-data.png" width="430" alt="Data"><br>Data: proportionality factors and an inventory you type in like a table</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/16-pick-list.png" width="430" alt="Choosing from a list"><br>Common kinds of information to choose from, with a search</td>
    <td><img src="docs/screenshots/05-requirements.png" width="430" alt="Requirements"><br>Requirements: every question in scope, with its section, help, answer, note and risk, and filters for what is open</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-transfers.png" width="430" alt="Transfers"><br>Transfers: each destination outside Quebec with the four factors and a conclusion</td>
    <td><img src="docs/screenshots/07-risks.png" width="430" alt="Risks"><br>Risks: matrices before and after measures, and each risk with its owner and due date</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/08-conclusion.png" width="430" alt="Conclusion"><br>Conclusion: the decision, the approvals, and a list that opens whatever is still missing</td>
    <td><img src="docs/screenshots/11-verify.png" width="430" alt="Verify"><br>Verify: every check passes, including a hash recorded elsewhere</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/15-add-section.png" width="430" alt="Adding a section"><br>Adding a section to the document, blank or with a starting point</td>
    <td><img src="docs/screenshots/17-document-fr.png" width="430" alt="The document in French"><br>The document in French. The interface and the report each have their own language</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/10-requirements-fr.png" width="430" alt="French interface"><br>The questions in French, with the articles as the French text of each law cites them</td>
    <td><img src="docs/screenshots/12-document-ebony.png" width="430" alt="Ebony theme"><br>The ebony theme. The page stays white, as it will print. The theme follows the operating system until you choose</td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/13-phone-document.png" width="220" alt="Phone width"><br>Phone width: every view works without sideways scrolling</p>

The screenshots come from a scripted run in headless Chromium with the sample,
whose names and data are fictional
(`PIANO_SHOTS=docs/screenshots node test/e2e.mjs`). The pages of the Word file
further down are that sample, as exported.

## How an assessment runs

```mermaid
flowchart LR
  A["Project<br/>purposes, people"] --> B["Screening<br/>which laws apply"]
  B --> C["Data<br/>inventory and<br/>proportionality"]
  C --> D["Requirements<br/>and transfers"]
  D -->|gaps| E["Risks<br/>before and after"]
  E --> F["Conclusion<br/>decision and approval"]
  F -->|version n| G["Document<br/>build, export<br/>and verify"]
  G -.->|a change| F
```

1. **Project.** Describe the project and its purposes, name the owner and the
   privacy officer, and add or remove frameworks.
2. **Screening.** Answer the screening questions. Each framework shows Applies,
   Does not apply or Not determined yet.
3. **Data.** Record the proportionality factors and list the personal
   information the project handles.
4. **Requirements.** Answer the questions of every framework that applies. A No
   or a Partly becomes a risk with one click, or carries a note.
5. **Transfers.** For Law 25, assess each destination outside Quebec.
6. **Risks.** Rate each risk before and after measures and give it an owner.
7. **Conclusion.** Decide, set the conditions and the next review, and approve.
   The new version is chained to the last.
8. **Document.** Arrange the report, write what the tables do not say, and
   export it to Word, PDF or Excel in English or French.

## Building the document

The Document tab shows the report as a page. It is built from the assessment, so
the tables are always current, and everything around them is yours to change.

<p align="center"><img src="docs/screenshots/14-editing.png" width="860" alt="Editing the summary on the page, with the formatting toolbar above it"><br>Click any text to edit it. The toolbar sets bold, italic, subheadings and lists</p>

- **Write on the page.** The summary, description, purposes and conditions are
  the same text as on the other tabs. Every section also takes an introduction of
  its own, and text pasted from Word or a web page keeps its lists and bold.
- **Arrange the sections.** Drag them or use the arrows, untick the ones a reader
  does not need, and rename any heading by typing over it. Full has the whole
  assessment. Short is a few pages for the people who decide: the summary, the
  project, the action plan, the decision and the approvals.
- **Add sections.** Start from a blank one, or from People consulted, How the
  information flows, Alternatives considered, Security measures or Appendix. Each
  opens where it usually belongs, with a reminder of what to write.
- **Set up the page.** Language, Letter or A4, cover, contents, numbered headings,
  signature lines, landscape pages for wide tables, a colour, a logo and a marking
  such as Confidential. Use for new assessments keeps those choices, with the
  organization and privacy officer, for the next one.

<p align="center"><img src="docs/screenshots/18-word.png" width="900" alt="Four pages of the exported Word file: the cover, the summary, the risks and the decision with signature lines"><br>The Word file, as Word lays it out</p>

The Word file is meant to be worked on. Section headings are Heading 1, so the
navigation pane, the numbering and one change of style reach all of them. Lists
are Word lists, table headers repeat on every page, spelling is checked in the
language of the report, and the footer carries the approval status and page
numbers. The contents are links. To add page numbers to them, click the contents
and choose Update Table: a file that did it by itself would make Word stop and
ask on opening.

A document says what it leaves out. If you hide the risks before sending the
report, its last line names them as left out.

## Frameworks

| Framework | Law | Obligation | Applies when | Questions |
|---|---|---|---|---|
| Quebec Law 25: new or changed systems | CQLR c P-39.1, s. 3.3 and related | Required | All 3 screening answers are Yes | 21 |
| Quebec Law 25: communications outside Quebec | CQLR c P-39.1, s. 17 | Required | Either screening answer is Yes | 8 |
| PIPEDA: federal private sector | SC 2000, c 5, s. 5(3) and Sch. 1 | Recommended | Either screening answer is Yes | 12 |
| Ontario PHIPA: personal health information | SO 2004, c 3, Sched A and O. Reg. 329/04 | Recommended | Either screening answer is Yes | 11 |

A framework stays in scope until screening rules it out. An unanswered or Not
sure answer leaves it Not determined yet, and its questions stay in the
requirements, so an unclear case is assessed rather than skipped. The packs paraphrase each law
in plain words and cite the sections. They do not reproduce the text of the
Acts, they are not legal advice, and each pack says to confirm the current rules
with counsel. What each pack covers is in [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md).

## What you get out

| File | What it is |
|---|---|
| `report.docx` | The document as you built it, for Word, in the language you chose |
| `registers.xlsx` | Data inventory, requirements, transfers and risks, one Excel sheet each, with filters and real dates |
| `report.html` | The same document as a page, print-ready, with every value you typed escaped |
| `report.md` | The same document as Markdown |
| `risks.csv` | One row per risk, for import into another tool: ratings before and after, measures, owner, due date, status, source requirement |
| `data-inventory.csv` | One row per element of personal information |
| `record.json` | The approval record of the current version and its SHA-256 |
| `assessment.json` | The whole assessment, to reopen, move or verify |
| `VERIFY.txt` | How to check the bundle |

The Document tab downloads each file, or all of them as one `.zip`, and prints
the report or saves it as a PDF. A record exists only for an approved version.
CSV cells that a spreadsheet would read as a formula are prefixed so they stay
text.

## Approvals and the record

Approving creates a version: its number, the time, the decision, the privacy
officer's name, a SHA-256 of the full content of the assessment, the hash of the
version before it, and its own hash.

```mermaid
flowchart TD
  G["start of the chain<br/>sha256 of piano/1: and the assessment id"] --> V1["version 1<br/>decision, approver, content hash"]
  V1 --> V2["version 2"] --> VN["version n: the head"]
  VN --> R["approval record<br/>frameworks, applicability, counts"]
  R --> H["record SHA-256<br/>copy it to a ticket or your register"]
```

Verification recomputes, from the file alone:

- every framework pack hash, so an edited question is found;
- the version chain, so an edited, removed or reordered version is found;
- the content hash of the last version, so anything changed after approval is found.

The content hash covers everything you entered, including the text and headings
typed in the document, and the framework packs. It leaves out the version history
itself, the last saved time, the report language and the layout of the document,
so switching the report to French or moving a section does not reopen an
approval. Files approved in earlier versions still verify.

**What the approval does not do.** This is tamper evidence, not tamper
proofing. Someone who can rewrite the file can also rewrite every hash in it.
The chain is worth something when the version hash is kept somewhere else, such
as the ticket, the register or the minutes where the decision was recorded, and
checked against it later. The hash covers the assessment, not a Word file made
from it, which anyone can edit. Timestamps come from the device clock, and the
names are what was typed. The details are in [docs/RECORD.md](docs/RECORD.md).

## Verifying

In the page, open Verify, paste the hash you recorded elsewhere if you have one,
and choose `assessment.json` or `record.json`. Nothing is uploaded.

From a terminal, with Node 20 or later and `piano.html` next to the script:

```
node verify.mjs assessment.json
node verify.mjs --expect=<hash recorded elsewhere> assessment.json
node verify.mjs record.json
```

The script loads its logic from `piano.html`, so it checks with the same code
the page runs. It exits 0 when every check passes, 1 when one fails, and 2 on a
usage error. A recorded hash that matches an older version, not the latest,
fails and says which version it matches.

## Your own frameworks

A framework pack is one JSON file: a title, a summary and a disclaimer in both
languages, screening questions with a rule (`all` or `any`), and sections of
questions with a reference, help and a risk for each. Choose it on the home page
under Import a framework file. It is validated first, every problem is listed
with its path, unknown keys are dropped, and text with control or direction
characters is refused. Imported packs are kept on this device and marked Custom
pack, and each assessment carries a copy of every pack it uses, with its hash.
The format is in [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md).

## Privacy and security

- **No network.** The page carries a content security policy that blocks every
  request, and the build test fails if the file contains a web address or any call
  that could make one. The only addresses in it are the XML names that SVG and
  Office files have to carry, and nothing requests them.
- **Your data stays in your browser.** Assessments live in the browser's local
  storage until you delete them. If the browser stops saving, PIAno keeps your
  latest changes in the page, says so, and offers a copy to download. An
  assessment open in two tabs stays the same in both.
- **Typed text is never treated as markup.** The interface writes text nodes, the
  report escapes every value, and the report prints from a frame that cannot run
  scripts. Pasted text is read for its words, lists and bold, and nothing else of
  it is kept.
- **Imported files are rebuilt, not trusted.** Assessments, frameworks and backups
  are copied field by field with size and nesting limits, and keys such as
  `__proto__` are refused. A logo is redrawn as a small PNG.
- **What you put in is yours to protect.** An assessment describes personal
  information. It should not contain any. Use the data inventory for the kinds
  of information, not for real records.

How to report a vulnerability is in [SECURITY.md](SECURITY.md).

## Accessibility and browsers

Every control has an accessible name in both languages, the tabs work with the
arrow keys, focus moves to the new view after navigation, the page language
changes with the interface so screen readers switch voice, the interface follows
the system's reduced motion setting, and the light and dark themes keep text
contrast above 4.5 to 1. Phone and tablet widths are tested for sideways
scrolling.

Every browser test runs in Chromium, Firefox and WebKit, the engine Safari is
built on. Safari itself has not been tried. PIAno uses nothing newer than the
`dialog` element and `replaceChildren`.

## Limits

- One person at one screen. There is no live sharing between devices.
- Saved assessments live in one browser's storage. Some browsers give a local
  file separate storage or none, so back up what matters.
- The Word file is a copy. Changes made in Word do not come back to the
  assessment, and text you want in the approved version belongs in PIAno.
- The Word and Excel files are tested in Microsoft Word and Excel. Other editors
  have not been tried.
- The clock and the timestamps are the device's, and approvals carry the names
  that were typed. PIAno does not sign anything.
- The packs ask the questions. PIAno records the answers. It does not decide
  whether the project complies.
- Not legal advice. The packs paraphrase the law as it stood in November 2026.

## Questions

**Does it need the internet?** No. Open the file on a laptop with the network
off and everything works.

**Where is my data?** In the browser's local storage on the machine you used,
and in any file you download. Nothing is sent anywhere.

**Which framework do I need?** Screening decides. An enterprise in Quebec
launching a new system needs the first Law 25 pack, and the second as soon as a
provider or a recipient is outside Quebec, which includes most cloud services.
Keep every pack in the assessment and let screening drop the ones that do not
apply: the report then shows they were considered.

**Can I change an assessment after approving it?** Yes. It shows as Changed
since version N, the report says so, and approving again creates version N+1
chained to the last. Earlier versions stay in the history.

**How do I move an assessment to another machine?** Download it (the arrow on
the home page, or Assessment (.json) on the Document tab), then Import assessment
on the other machine. Back up all does it for every assessment at once.

**Can someone without PIAno edit the report?** Yes. Send them the Word file. The
assessment and its approval stay with you.

**How do I reuse an assessment for a similar project?** Duplicate it on the home
page. The copy keeps the answers, inventory, risks and layout, and starts as a
draft with no decision and no approval.

**Can I add BC PIPA, Alberta PIPA or the Quebec public sector act?** Not in this
release. Write a pack: the format is documented, and an imported pack works like
a built-in one.

## Development

```
node build.mjs            # builds piano.html from src/, frameworks/ and library/
node build.mjs --check    # fails if piano.html is out of date
node --test "test/*.test.mjs"
node test/e2e.mjs         # a headless browser drives every flow in both languages
```

There are no dependencies. The unit and build tests need Node 20 or later. The
browser run needs `playwright-core` and a browser it can launch; set
`PIANO_PLAYWRIGHT` to its folder if it is not installed where Node can find it.
`PIANO_BROWSER` picks `chromium`, `firefox` or `webkit`, and `PIANO_FLOWS` runs
some of the flows (`assessment`, `builder`, `safety`, `access`), so they can run
side by side.

```
piano.html             the app, built and committed
verify.mjs             command-line verifier
build.mjs              inlines the sources into piano.html
src/core.js            logic with no DOM: screening, hashing, approvals, layout, import checks
src/document.js        the document as a list of sections, and its HTML and Markdown
src/office.js          the Word and Excel files
src/ui/                the interface, one file per view, and the English and French strings
src/style.css          styles
frameworks/            the four framework packs
library/               common information, common risks and the sample, in both languages
test/                  unit, framework, build and browser tests
docs/                  design notes, the framework format, the record format, screenshots
```

The design decisions are in [docs/DESIGN.md](docs/DESIGN.md).

## Contributing, security and licence

Contributions are welcome, including French corrections and new framework packs:
see [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately as
described in [SECURITY.md](SECURITY.md). PIAno is released under the MIT
licence: see [LICENSE](LICENSE).
