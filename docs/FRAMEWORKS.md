# Frameworks

PIAno ships four framework packs, written in English and French. Each one
paraphrases the law in plain words and cites the sections. None reproduces the
text of an Act, and none is legal advice: check the current text and your
obligations with counsel.

The packs were written against the law as it stood in November 2026.

## The packs

### Quebec Law 25: new or changed systems

`law25-systems`, required, applies when all three screening answers are Yes.

Act respecting the protection of personal information in the private sector
(CQLR c P-39.1). Section 3.3 requires an assessment of the privacy factors of
any project to acquire, develop or overhaul an information system or an
electronic service delivery system that involves personal information, with the
person in charge of the protection of personal information consulted from the
start, and a depth that matches the sensitivity, purposes, quantity,
distribution and medium of the information.

Screening: the enterprise handles personal information about people in Quebec;
the project acquires, develops or overhauls a system; that system handles
personal information.

| Section | Questions | Sections cited |
|---|---|---|
| Governance and approach | 3 | s. 3.2, 3.3 |
| Collection | 5 | s. 4, 5, 8, 8.1, 8.2, 9.1 |
| Consent and use | 5 | s. 4.1, 12, 12.1, 14 |
| Sharing and service providers | 2 | s. 17, 18.3 |
| Security and incidents | 3 | s. 3.5 to 3.8, 10, 20 |
| Retention and rights | 3 | s. 3.3, 23, 27 to 32 |

### Quebec Law 25: communications outside Quebec

`law25-transfers`, required, applies when either screening answer is Yes.

Same Act, s. 17. Before communicating personal information outside Quebec, or
entrusting someone outside Quebec with it, the enterprise assesses the
sensitivity of the information, the purposes, the protection measures including
contractual ones, and the legal framework of the destination. The information
may go only if it would receive adequate protection, under a written agreement.

Screening: information is communicated outside Quebec, including to another
province; someone outside Quebec collects, uses, communicates or keeps it on
your behalf, such as a cloud provider.

| Section | Questions | Sections cited |
|---|---|---|
| The four factors | 4 | s. 17, para. 1 (1) to (4) |
| Conclusion and agreement | 4 | s. 8, 17, para. 2, 18.3 |

The Transfers tab records the same factors for each destination, with a
conclusion of adequate or not adequate. The readiness list asks for a
conclusion on every destination when this pack applies.

### PIPEDA: federal private sector

`pipeda`, recommended, applies when either screening answer is Yes.

Personal Information Protection and Electronic Documents Act (SC 2000, c 5).
PIPEDA does not require an assessment, but one is the usual way to show that a
new use of personal information meets the ten principles of Schedule 1 and
serves purposes a reasonable person would consider appropriate (s. 5(3)).

Screening: commercial activity in a province without a substantially similar
law, or across borders; a federal work, undertaking or business.

| Section | Questions | Sections cited |
|---|---|---|
| Appropriate purposes | 1 | s. 5(3) |
| The ten principles | 10 | Sch. 1, 4.1 to 4.10; s. 6.1 |
| Breaches of security safeguards | 1 | s. 10.1, 10.3 |

### Ontario PHIPA: personal health information

`phipa`, recommended, applies when either screening answer is Yes.

Personal Health Information Protection Act, 2004 (SO 2004, c 3, Sched A) and
O. Reg. 329/04. PHIPA does not require an assessment for every project, but the
Information and Privacy Commissioner of Ontario publishes guidance on doing one,
and a health information network provider must give custodians a written
assessment of its services (O. Reg. 329/04, s. 6(3)).

Screening: a health information custodian, or its agent, handling personal
health information; a supplier of electronic services to custodians.

| Section | Questions | Sections cited |
|---|---|---|
| Information practices and consent | 5 | s. 10, 16, 17, 18, 29, 30 |
| Security and breaches | 4 | s. 12(1), 12(2), 12(3), 13, Part V |
| Electronic service providers | 2 | O. Reg. 329/04, s. 6(1), 6(3) |

## Screening rules

Each screening question takes Yes, No or Not sure.

| Rule | Applies | Does not apply | Not determined yet |
|---|---|---|---|
| `all` | every answer is Yes | any answer is No | otherwise |
| `any` | any answer is Yes | every answer is No | otherwise |

A framework is in scope unless it does not apply. Its questions show on the
Requirements tab, count toward readiness, and appear in the report. A framework
that does not apply is listed in the report with that result, so the report
shows it was considered.

## The format

A pack is one JSON file. Every text field is an object with `en` and `fr`.

```json
{
  "schema": "piano.framework/1",
  "id": "bc-pipa",
  "version": "1.0.0",
  "title": { "en": "BC PIPA", "fr": "LPRP de la C.-B." },
  "law": { "en": "Personal Information Protection Act (SBC 2003, c 63)", "fr": "..." },
  "obligation": "recommended",
  "rule": "any",
  "summary": { "en": "...", "fr": "..." },
  "screening": [
    { "id": "bc", "q": { "en": "Is your organization in British Columbia?", "fr": "..." }, "help": { "en": "...", "fr": "..." } }
  ],
  "sections": [
    {
      "id": "consent",
      "title": { "en": "Consent", "fr": "Consentement" },
      "items": [
        {
          "id": "consent",
          "ref": { "en": "s. 6", "fr": "art. 6" },
          "q": { "en": "Is consent obtained before collection?", "fr": "..." },
          "help": { "en": "...", "fr": "..." },
          "risk": { "en": "Information is collected without consent.", "fr": "..." }
        }
      ]
    }
  ],
  "disclaimer": { "en": "Not legal advice.", "fr": "Ceci n'est pas un avis juridique." }
}
```

| Field | Rules |
|---|---|
| `schema` | `piano.framework/1` |
| `id` | lowercase letters, digits and hyphens, up to 64 characters, unique among the packs in an assessment |
| `version` | three numbers, such as `1.0.0` |
| `title` | required, up to 200 characters |
| `law` | required, up to 300 characters |
| `obligation` | `required` or `recommended` |
| `rule` | `all` or `any` |
| `summary` | required, up to 1500 characters |
| `screening` | 1 to 10 questions; `id` unique, `q` required up to 600, `help` optional up to 600 |
| `sections` | up to 20, with at least one item in total; `id` unique, `title` required |
| `items` | up to 40 per section; `id` unique across the pack, `ref` up to 80, `q` up to 1000, `help` optional up to 800, `risk` required up to 400 |
| `disclaimer` | optional, up to 800 characters |

Validation lists every problem with its path, such as
`sections[1].items[0].risk.fr: is required`. Unknown keys are dropped. Text with
control characters or direction overrides is refused, as is a file with keys
such as `__proto__` or nesting deeper than 24 levels, or one larger than 2 MB.

## How packs are stored

An imported pack is kept in this browser and marked Custom pack on the home
page. Each assessment holds a full copy of every pack it uses, with the SHA-256
of its canonical form, so an assessment opens the same way on a machine that has
never seen the pack, and verification finds a pack that was edited inside the
file.
