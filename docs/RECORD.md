# The record

This page describes what PIAno hashes, how approved versions are chained, what
the approval record contains, and what verification can and cannot show.

## Canonical form

Every hash is SHA-256 over a canonical JSON form: object keys sorted, no
whitespace, keys whose value is `undefined` left out, strings and numbers as
`JSON.stringify` writes them, and numbers that are not finite refused. Hashes
are written as 64 lowercase hex characters.

## The assessment file

`assessment.json` has the schema `piano.assessment/1`, or `piano.assessment/2` when
text was typed in the document. The two differ only by the `document` key. Versions
of PIAno that know only the first refuse the second, instead of dropping text that
was approved.

| Key | What it holds |
|---|---|
| `id` | a random id, 4 to 64 lowercase letters, digits and hyphens |
| `tool`, `createdAt`, `updatedAt` | the tool and version that created it, and UTC times |
| `lang` | the report language, `en` or `fr` |
| `project` | name, organization, description, purposes, owner, privacy officer, planned launch, people concerned, where it is kept, medium |
| `frameworks` | for each pack: `id`, `version`, `hash` (SHA-256 of the canonical pack), `custom`, and the full pack as `data` |
| `screening` | per framework, per question: `yes`, `no`, `unsure` or empty |
| `answers` | per framework, per question: `status` (`yes`, `partly`, `no`, `na` or empty) and `note` |
| `data` | the data inventory |
| `transfers` | each destination outside Quebec |
| `risks` | each risk, with its source question when it came from one |
| `conclusion` | summary, decision (`proceed`, `conditions`, `stop`), conditions, next review date |
| `approvals` | project owner and privacy officer, with names and dates |
| `document` | in schema 2 only: the title, subtitle and marking, renamed headings, introductions, and added sections |
| `layout` | optional: the order of the sections, the ones left out, the page setup and the logo |
| `revisions` | the approved versions, oldest first |

Longer typed fields hold a small markup: a blank line between paragraphs, `- ` and
`1. ` for list items, `### ` for a subheading, `**bold**` and `_italic_`.

## Content hash

The content hash is the SHA-256 of the canonical assessment with `revisions`
set to an empty list, `updatedAt` and `lang` set to empty strings, and `layout`
left out. It covers everything that was entered, including the text typed in the
document, and every framework pack. It leaves out:

- the version history, which is chained separately;
- the last saved time, which changes on every save;
- the report language, so a French report of an English assessment does not
  reopen the approval;
- the layout, so a short version for one reader does not reopen it either. The
  document names the sections it leaves out.

## Versions

Approving needs a decision and the privacy officer's name, and refuses when
nothing has changed since the last version. It appends:

```json
{
  "n": 2,
  "at": "2026-11-29T14:00:00.000Z",
  "decision": "conditions",
  "by": "Nadia Roy",
  "contentHash": "<content hash at approval>",
  "prev": "<hash of version 1>",
  "hash": "<SHA-256 of this entry without hash>"
}
```

The first version's `prev` is the start of the chain: the SHA-256 of the text
`piano/1:` followed by the assessment id. Each `hash` is the SHA-256 of the
canonical entry without its `hash` key.

The status of an assessment is:

| Status | When |
|---|---|
| Draft | there is no version |
| Approved, version N | the content hash matches version N, the latest |
| Changed since version N | the content hash differs from version N |

## The approval record

`record.json` holds the record of the latest version and its hash, and exists
only while the assessment is approved:

```json
{
  "record": {
    "schema": "piano.record/1",
    "tool": { "name": "piano", "version": "0.6.0" },
    "assessment": { "id": "...", "name": "...", "organization": "..." },
    "version": { "n": 1, "approvedAt": "...", "decision": "...", "approvedBy": "...", "contentHash": "...", "hash": "..." },
    "frameworks": [{ "id": "law25-systems", "version": "1.0.0", "sha256": "...", "custom": false, "applies": "applies" }],
    "counts": { "dataElements": 4, "sensitive": 2, "answers": { "yes": 31, "partly": 5, "no": 4, "na": 0, "unanswered": 0 }, "risks": { "total": 5, "inherentHigh": 1, "residualHigh": 0, "open": 5 }, "transfers": { "total": 2, "adequate": 2, "notAdequate": 0, "undecided": 0 } }
  },
  "sha256": "<SHA-256 of the canonical record>"
}
```

The record carries no answers, notes or risks, only counts. It is meant to be
filed where the decision is recorded, next to the version hash.

## Verification

For an assessment file, verification:

1. rebuilds the file field by field, and refuses it if it has keys such as
   `__proto__`, nesting deeper than 24 levels, or values of the wrong type;
2. recomputes each framework pack hash;
3. walks the version chain from the start, checking each number, each `prev`
   and each `hash`;
4. recomputes the content hash and compares it with the latest version;
5. if you give a hash recorded elsewhere, checks that it is the latest version's
   `hash` or `contentHash`. A hash that matches an older version fails and says
   which one.

A draft has no version, so it fails the Approved check.

For a record file, verification recomputes the record hash and, if you give a
hash recorded elsewhere, compares it with the record hash, the version hash and
the content hash. A record cannot show that the assessment behind it is
unchanged: verify the assessment for that.

## What this shows, and what it does not

The chain shows that a file is internally consistent: no version was edited,
removed or reordered, and nothing was changed after the latest approval without
being noticed. It does not show who approved, when, or that the file is the
original. Anyone who can edit the file can recompute every hash in it.

That gap closes when the version hash leaves the file. Copy it into the ticket,
the register of assessments, or the minutes where the decision was made. Later,
verify the file with that hash: a rewritten file cannot match a hash it never
controlled.

The hashes are about the assessment file. A Word, PDF or HTML report shows them,
but it is a copy that can be edited, and it says so. To check what was approved,
verify `assessment.json`.

Times come from the device clock. Names are what was typed. PIAno does not sign
anything and does not identify anyone.
