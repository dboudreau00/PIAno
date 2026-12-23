# Changelog

## 0.6.0 - 2026-12-23

A document builder, Word and Excel files, and steps that show what is left. Files
from 0.4.4 to 0.5.1 open and verify as before. A file with text typed in the
document uses the new schema `piano.assessment/2`, which earlier versions refuse.

### Added

- Document tab in place of Report: the report as a page to type on, with sections
  to reorder, rename, hide and add, introductions, a short version, a cover,
  contents, a marking, a colour, a logo, Letter or A4, and landscape pages for wide
  tables. Those choices can be kept for new assessments.
- Word export with built-in headings, lists, contents, repeating table headers,
  page numbers and the right spelling language, and an Excel workbook with a sheet
  for each register.
- Text can be bold or italic and hold lists and subheadings, on the page and on the
  other tabs. Text pasted from Word or a web page keeps its lists and bold.
- Next and Back on every step, a check on the ones that are complete, and a list
  before approval that opens what is missing.
- Common information and common risks to choose from, in English and French.
- Filters for unanswered questions and gaps, and Next unanswered.
- A finished sample, in English or French.
- Duplicate an assessment, back up all of them in one file, and restore it. The
  import buttons take an assessment, a framework or a backup.
- Undo after removing information, a destination, a risk or a section.

### Changed

- The data inventory is a table to type in. Before, an entry could only be removed
  and added again.
- The approval covers the text typed in the document. It leaves out the layout, and
  the document names the sections it leaves out.
- The report starts with the summary and an overview, lists each destination in its
  own table, and shows which risks sit in each cell of the matrix.

### Fixed

- Closing a second tab with the same assessment put its older copy back over newer
  work. A tab now writes only what changed in it, and follows the other one.
- When the browser's storage was full, reopening an assessment brought back the
  last copy that fitted. The latest one stays in use, with a notice and a copy to
  download.
- After an edit on the Conclusion tab, the approval card still said that nothing had
  changed and could not approve it.
- A click on a tab or a header button within a moment of typing could do nothing, and
  the keyboard could lose its place there.
- CSV files opened in Excel showed accents as other characters.
- The owner of a risk was headed Project owner in the report, and the report of a
  draft said that an integrity check had failed.
- Header buttons lost their text under the pointer in the ivory theme.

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
