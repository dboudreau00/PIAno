# Security

## Reporting

Use GitHub private vulnerability reporting on this repository (Security tab,
Report a vulnerability). Please do not open a public issue for a vulnerability.

## In scope

- Anything that lets the contents of an assessment, a framework pack, a pasted
  text, a logo or an imported file run as code in the page, in a report or in an
  exported Word or Excel file.
- Anything that sends data off the device.
- A way to change an approved assessment so that verification still passes
  while the old hashes are left in place.
- CSV or Excel output that a spreadsheet would read as a formula.
- A flaw in `verify.mjs` that makes it accept a file it should reject.

## Out of scope

- A person who can edit the file recomputing every hash in it. PIAno is tamper
  evident, not tamper proof, and [docs/RECORD.md](docs/RECORD.md) says how to
  close that gap by recording the version hash elsewhere.
- A wrong device clock, or a name typed for someone else.
- Browsers that give local files no storage.
- Whether a pack states the law correctly. That is a content issue: open a
  normal issue.

## Design

The page has a content security policy that blocks every network request, uses
no `innerHTML`, prints the report from a sandboxed frame without scripts, and
rebuilds every imported file field by field. The design notes are in
[docs/DESIGN.md](docs/DESIGN.md).
