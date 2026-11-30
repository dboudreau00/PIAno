# Changelog

## 0.5.1 - 2026-11-29

- Removed the keyboard strip under the header and the row of small keys on the
  Requirements tab. The answered count stays. In the ivory theme the open tab
  now runs into the page.

## 0.5.0 - 2026-11-29

The piano look. Assessment, framework and record formats are unchanged, so
files from 0.4.4 open and verify as before.

- A piano look: a black lacquer header with a keyboard along its edge, the
  open tab drawn as a lit key, a serif wordmark and headings, and ivory and
  ebony themes in place of the teal ones.
- Pressed answers and decisions invert like keys, with a small dot for Yes,
  Partly or No; status chips carry the same dots.
- Framework packs are drawn as keys, each framework on the Requirements tab
  fills a row of small keys as its questions are answered, and the risk
  matrices are shaded in grays with cells shaped like keys.
- The report uses the same serif headings and ivory table heads.
- New favicon and logo in black and ivory. Text contrast stays at 4.5 to 1 or
  more in both themes.

## 0.4.4 - 2026-11-29

First public release.

- Privacy impact assessments from one offline HTML file, in English and French,
  with the interface and the report language chosen separately.
- Four framework packs: Quebec Law 25 for new or changed systems (21
  questions), Quebec Law 25 for communications outside Quebec (8), PIPEDA (12)
  and Ontario PHIPA (11), each with screening questions, section references,
  help and a suggested risk per question.
- Project details, screening with Applies, Does not apply and Not determined
  yet, a data inventory with the proportionality factors, an assessment per
  destination outside Quebec, and risks rated before and after measures on two
  3 by 3 matrices.
- A conclusion with a decision, conditions, a next review date, approvals and a
  readiness list.
- Approved versions chained by SHA-256, a content hash that excludes the report
  language, and Changed since version N when anything moves after approval.
- Exports: report in HTML and Markdown, risks and data inventory in CSV, the
  approval record, the assessment, and all of them as one zip.
- Verify page and `verify.mjs`, which check the framework hashes, the version
  chain, the content of the last version and a hash recorded elsewhere.
- Framework import with field by field validation, custom packs kept on the
  device and carried in each assessment.
- Content security policy with no network, text nodes only, a report preview
  that cannot run scripts, and imports rebuilt field by field.
