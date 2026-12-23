import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const P = Object.assign({}, require('../src/core.js'), require('../src/document.js'));
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const frameworks = ['law25-systems', 'law25-transfers', 'phipa', 'pipeda'].map((id) => P.validateFramework(json('frameworks/' + id + '.json')).framework);
const t0 = Date.UTC(2026, 11, 23, 15, 0, 0);
const sample = (lang) => P.sampleAssessment(json('library/sample.json'), frameworks, lang || 'en', t0);
const blank = () => P.newAssessment({ frameworks, id: 'pia-blank', now: t0, name: 'Blank' });
const titles = (m) => m.sections.map((s) => s.title);
const run = (text, b, i) => ({ text, b: !!b, i: !!i });

test('markup becomes paragraphs, lists, subheadings and bold or italic runs', () => {
  assert.deepEqual(P.parseMarkup('One\ntwo\n\nThree'), [{ type: 'p', runs: [run('One'), { br: true }, run('two')] }, { type: 'p', runs: [run('Three')] }]);
  assert.deepEqual(P.parseMarkup('- a\r\n* b\n\n1. c\n2) d\n### e'), [
    { type: 'ul', items: [[run('a')], [run('b')]] }, { type: 'ol', items: [[run('c')], [run('d')]] }, { type: 'h', runs: [run('e')] }
  ]);
  assert.deepEqual(P.parseMarkup('a **b _c_** d')[0].runs, [run('a '), run('b ', true), run('c', true, true), run(' d')]);
  assert.equal(P.plainText('**Keep** it\n\n- one\n- _two_'), 'Keep it\n- one\n- two');
  assert.deepEqual([P.parseMarkup(''), P.parseMarkup(null), P.parseMarkup('\n\n')], [[], [], []]);
});

test('ordinary text with stars, underscores and numbers is left alone', () => {
  for (const s of ['2 ** 3 ** 4', 'first_name and last_name', '**open', '****', 'a * b', '2026. A year', '-5 degrees', '#hash', '_', 'snake_case_name']) {
    assert.deepEqual(P.parseMarkup(s), [{ type: 'p', runs: [run(s)] }], s);
  }
  const started = Date.now();
  P.parseMarkup('**a _b '.repeat(3000));
  P.parseMarkup('**a**_b_ '.repeat(3000));
  assert.ok(Date.now() - started < 1000, 'the parser must stay linear');
});

test('paragraphs become lists or subheadings and back again', () => {
  const t = (markup, kind) => P.toggleBlocks(markup, kind, '|');
  assert.equal(t('One\n\nTwo|', 'ul'), 'One\n\n- Two|');
  assert.equal(t('- One\n- Two|', 'ul'), '- One\n\nTwo|');
  assert.equal(t('- One\n- |Two\n- Three|\n- Four', 'ol'), '- One\n\n1. |Two\n2. Three|\n\n- Four');
  assert.equal(t('|One\n\nTwo\n\nThree|', 'ul'), '- |One\n- Two\n- Three|');
  assert.equal(t('line| one\nline two', 'ul'), '- line| one\n- line two');
  assert.equal(t('Title|\n\nText', 'h'), '### Title|\n\nText');
  assert.equal(t('### Title|', 'h'), 'Title|');
  assert.equal(t('|One\n\n|Two', 'ul'), '- |One|\n\nTwo', 'a triple click ends at the start of the next paragraph');
  assert.equal(t('|\n\nOne\n\nTwo\n\n|', 'ol'), '1. |One\n2. Two|', 'select all can start and end outside the text');
  assert.equal(t('|', 'ul'), '- |');
  assert.equal(t('No mark', 'ul'), 'No mark');
});

test('the document holds the sections in order, numbered, without the empty ones', () => {
  const m = P.buildDocument(sample(), 'en');
  assert.deepEqual(titles(m), ['Summary and recommendation', 'Project', 'People consulted', 'Proportionality', 'Frameworks', 'Data inventory', 'Requirements', 'Communications outside Quebec', 'Risks', 'Risk matrix', 'Decision', 'Approvals', 'Approved versions', 'Integrity', 'Notes on the frameworks']);
  assert.deepEqual(m.sections.map((s) => s.number), m.sections.map((_, i) => i + 1));
  assert.equal(P.sectionTitle(m, m.sections[1]), '2. Project');
  const draft = P.buildDocument(blank(), 'en');
  assert.equal(titles(draft).includes('Approved versions'), false);
  assert.equal(titles(draft).includes('Risk matrix'), false);
  const editing = P.buildDocument(blank(), 'en', { isEditing: true });
  assert.equal(editing.sections.length, P.DOC_SECTIONS.length);
  assert.equal(editing.sections.find((s) => s.id === 'history').isEmpty, true);
});

test('sections left out are named in the document, repeated views are not', () => {
  const a = sample();
  assert.equal(P.buildDocument(a, 'en').closing.some((x) => /Left out/.test(x)), false);
  P.includeSection(a, 'risks', false);
  P.includeSection(a, 'matrix', false);
  P.includeSection(a, 'x1', false);
  assert.ok(P.buildDocument(a, 'en').closing[0].includes('Left out of this document: People consulted, Risks.'));
  assert.ok(P.buildDocument(a, 'fr').closing[0].startsWith('Sections omises de ce document : '));
});

test('a column nobody filled in is left out, and every width adds up', () => {
  const a = sample();
  const table = (id) => P.buildDocument(a, 'en').sections.find((s) => s.id === id).blocks.find((b) => b.type === 'table');
  assert.ok(table('data').heads.includes('Shared with'));
  a.data.forEach((x) => { x.recipients = ''; });
  assert.equal(table('data').heads.includes('Shared with'), false);
  for (const id of ['data', 'risks', 'frameworks']) {
    const t = table(id);
    assert.equal(t.heads.length, t.widths.length);
    assert.ok(t.rows.every((r) => r.length === t.heads.length), id);
    assert.ok(Math.abs(t.widths.reduce((n, w) => n + w, 0) - 100) < 0.6, id + ' ' + t.widths.reduce((n, w) => n + w, 0));
    assert.ok(t.widths.every((w) => w > 4), id);
  }
});

test('requirements can show every answer, the gaps or the totals', () => {
  const a = sample();
  const questions = () => P.buildDocument(a, 'en').sections.find((s) => s.id === 'requirements').blocks.filter((b) => b.type === 'table').reduce((n, b) => n + b.rows.length, 0);
  const all = P.counts(a).answers;
  assert.equal(questions(), all.yes + all.partly + all.no + all.na);
  P.editLayout(a, (l) => { l.answers = 'gaps'; });
  assert.equal(questions(), all.partly + all.no);
  assert.match(P.renderReportHtml(a, 'en'), /Only the requirements answered Partly or No, or not answered, are listed/);
  P.editLayout(a, (l) => { l.answers = 'totals'; });
  assert.equal(questions(), 0);
  assert.match(P.renderReportHtml(a, 'en'), /16 Yes, 3 Partly, 1 No, 1 N\.A\., 0 not answered/);
});

test('reports escape typed text and follow the chosen language', () => {
  const evil = '<script>alert(1)</script>"><img src=x onerror=alert(2)>';
  const a = sample();
  a.project.name = evil;
  a.project.description = evil + '\n- ' + evil;
  a.risks[0].measures = '**' + evil + '**';
  a.risks[0].title = evil;
  P.addData(a, { element: evil, purpose: evil, source: evil });
  a.answers['law25-systems'].consult.note = evil;
  P.setDocumentText(a, 'title', evil);
  P.setDocumentText(a, 'marking', evil);
  P.setDocumentText(a, 'heading:risks', evil);
  P.setDocumentText(a, 'note:data', evil);
  P.addSection(a, { title: evil, text: evil });
  for (const lang of ['en', 'fr']) {
    const html = P.renderReportHtml(a, lang);
    assert.equal(/<script|<img/.test(html), false);
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('Content-Security-Policy'));
    assert.equal(/(^|[^\\])</.test(P.renderReportMarkdown(a, lang)), false);
  }
  const fr = P.renderReportHtml(sample('fr'), 'fr');
  for (const text of ['lang="fr"', 'Évaluation des facteurs relatifs à la vie privée', 'Approuvée, version 1', 'art. 3.3', 'Personnes consultées', 'Table des matières', 'Source : Formulaire']) assert.ok(fr.includes(text), text);
  const en = P.renderReportHtml(blank(), 'en');
  for (const text of ['Privacy impact assessment', 'Draft, not approved']) assert.ok(en.includes(text), text);
});

test('the report names risk owners as owners, and drafts do not claim a failed check', () => {
  const html = P.renderReportHtml(sample(), 'en');
  assert.match(html, /<th scope="col">Owner<\/th>/);
  assert.equal(/Integrity checks failed/.test(P.renderReportHtml(blank(), 'en')), false);
  const edited = sample();
  edited.revisions[0].by = 'Someone else';
  assert.match(P.renderReportHtml(edited, 'en'), /Integrity checks failed: chain/);
});

test('markdown keeps lists, bold text and headings', () => {
  const md = P.renderReportMarkdown(sample(), 'en');
  assert.match(md, /^# Loyalty app \(sample\)$/m);
  assert.match(md, /^## 2\. Project$/m);
  assert.match(md, /^- the plastic card and the paper sign-up form$/m);
  assert.match(md, /^1\. Running the points program/m);
  assert.match(md, /\*\*stolen passwords\*\*/);
  assert.match(md, /^\| Risk \| Before measures \| Measures \| Owner \| After measures \| Status \|$/m);
});

test('an approved document gives the approval date, and a changed one says when it changed', () => {
  const a = sample();
  P.editLayout(a, (l) => { l.numbered = false; });
  a.updatedAt = '2027-02-03T10:00:00.000Z';
  const rows = () => P.buildDocument(a, 'en').cover.map((r) => r.join(': '));
  assert.ok(rows().includes('Status: Approved, version 1, 2026-12-23'));
  assert.equal(rows().some((r) => /Last changed/.test(r)), false);
  a.project.org = 'Other';
  assert.ok(rows().includes('Last changed: 2027-02-03'));
});

test('a colour too light to read is used for the rule but not for headings', () => {
  assert.deepEqual(P.accentOf({ accent: '' }), { line: '121213', text: '121213' });
  assert.deepEqual(P.accentOf({ accent: '1f4e79' }), { line: '1f4e79', text: '1f4e79' });
  assert.deepEqual(P.accentOf({ accent: 'ffd400' }), { line: 'ffd400', text: '121213' });
});
