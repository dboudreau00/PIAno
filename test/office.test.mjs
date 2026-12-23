import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readZip } from './zip-read.mjs';
import { parseXml } from './xml-read.mjs';

const require = createRequire(import.meta.url);
const P = Object.assign({}, require('../src/core.js'), require('../src/document.js'), require('../src/office.js'));
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const frameworks = ['law25-systems', 'law25-transfers', 'phipa', 'pipeda'].map((id) => P.validateFramework(json('frameworks/' + id + '.json')).framework);
const t0 = Date.UTC(2026, 11, 23, 15, 0, 0);
const sample = (lang) => P.sampleAssessment(json('library/sample.json'), frameworks, lang || 'en', t0);
const decode = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
const ch = String.fromCharCode;

function png(width, height) {
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    data.copy(out, 8);
    out.writeUInt32BE(P.crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  const rows = Buffer.alloc((width + 1) * height);
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}

// Every part is well formed, listed in the content types, and every relationship points at a part that exists
function openPackage(bytes) {
  const files = readZip(bytes);
  const parts = {};
  for (const [name, data] of Object.entries(files)) if (/\.(xml|rels)$/.test(name)) parts[name] = parseXml(decode(data), name);
  const types = parts['[Content_Types].xml'];
  const listed = types.all('Override').map((x) => x.attrs.PartName.slice(1));
  const defaults = types.all('Default').map((x) => x.attrs.Extension);
  for (const name of listed) assert.ok(files[name], 'content type for a missing part ' + name);
  for (const name of Object.keys(files)) assert.ok(name === '[Content_Types].xml' || listed.includes(name) || (defaults.includes(name.split('.').pop()) && name !== 'word/document.xml'), name + ' has no content type');
  for (const name of Object.keys(files).filter((n) => n.endsWith('.rels'))) {
    const base = path.posix.join(path.posix.dirname(name), '..');
    for (const r of parts[name].all('Relationship')) assert.ok(files[path.posix.join(base, r.attrs.Target)], name + ' points to ' + r.attrs.Target);
  }
  return { files, parts, text: (name) => decode(files[name]) };
}

test('the word file is a complete package with real styles, lists and contents', () => {
  const { parts, text } = openPackage(P.renderDocx(sample(), 'en', t0));
  const doc = parts['word/document.xml'];
  const styles = new Set(parts['word/styles.xml'].all('w:style').map((x) => x.attrs['w:styleId']));
  for (const x of doc.all('w:pStyle').concat(doc.all('w:tblStyle'), doc.all('w:rStyle'))) assert.ok(styles.has(x.attrs['w:val']), 'undefined style ' + x.attrs['w:val']);
  const numbers = new Set(parts['word/numbering.xml'].all('w:num').map((x) => x.attrs['w:numId']));
  for (const x of doc.all('w:numId').concat(parts['word/styles.xml'].all('w:numId'))) assert.ok(numbers.has(x.attrs['w:val']), 'undefined list ' + x.attrs['w:val']);
  const headings = doc.all('w:p').filter((p) => p.all('w:pStyle').some((s) => s.attrs['w:val'] === 'Heading1')).map((p) => p.text());
  assert.deepEqual(headings.slice(0, 3), ['Summary and recommendation', 'Project', 'People consulted']);
  const anchors = doc.all('w:hyperlink').map((x) => x.attrs['w:anchor']);
  const marks = doc.all('w:bookmarkStart').map((x) => x.attrs['w:name']);
  assert.equal(new Set(marks).size, marks.length);
  assert.ok(anchors.length > 15 && anchors.every((x) => marks.includes(x)));
  assert.ok(text('word/document.xml').includes('TOC \\o'));
  assert.equal(text('word/settings.xml').includes('updateFields'), false, 'Word would ask a question on opening');
  assert.ok(doc.all('w:tblHeader').length > 10);
  assert.ok(text('word/footer1.xml').includes('NUMPAGES') && text('word/footer1.xml').includes('Approved, version 1, 2026-12-23'));
  assert.match(text('docProps/core.xml'), /<dc:title>Loyalty app \(sample\)<\/dc:title>.*<dc:creator>Avery Chen<\/dc:creator>/);
});

test('every table row fills its grid and every cell ends with a paragraph', () => {
  const a = sample();
  P.editLayout(a, (l) => { l.landscape = true; });
  const doc = openPackage(P.renderDocx(a, 'fr', t0)).parts['word/document.xml'];
  for (const table of doc.all('w:tbl')) {
    const grid = table.all('w:gridCol').map((x) => Number(x.attrs['w:w']));
    assert.equal(grid.reduce((n, w) => n + w, 0), Number(table.all('w:tblW')[0].attrs['w:w']));
    for (const row of table.all('w:tr')) {
      const cells = row.children.filter((x) => x.name === 'w:tc');
      assert.deepEqual(cells.map((x) => Number(x.all('w:tcW')[0].attrs['w:w'])), grid);
      for (const cell of cells) assert.equal(cell.children.at(-1).name, 'w:p');
    }
  }
  const sizes = doc.all('w:pgSz').map((x) => x.attrs['w:orient'] || 'portrait');
  assert.deepEqual(sizes, ['portrait', 'landscape', 'portrait', 'landscape', 'portrait']);
});

test('the word file carries the language, the page size and the choices made', () => {
  const a = sample('fr');
  P.editLayout(a, (l) => { l.page = 'a4'; l.cover = false; l.contents = false; l.numbered = false; l.signatures = false; l.accent = '1f4e79'; });
  const { text } = openPackage(P.renderDocx(a, 'fr', t0));
  const doc = text('word/document.xml');
  assert.ok(text('word/styles.xml').includes('w:lang w:val="fr-CA"'));
  assert.ok(doc.includes('w:w="11906" w:h="16838"'));
  assert.equal(/titlePg|TOC \\o|>Signature</.test(doc), false);
  assert.equal(/<w:numId w:val="1"\/>/.test(text('word/styles.xml')), false);
  assert.ok(text('word/styles.xml').includes('1F4E79'));
  assert.ok(doc.includes('Approuv') && doc.includes('Exigences'));
});

test('hostile text stays text in word and excel', () => {
  const a = sample();
  const evil = '</w:t></w:r><w:p>&amp;"\'<!--' + ch(1) + ch(11) + ch(0xfffe) + ch(0xd800) + ' =HYPERLINK("x")';
  a.project.name = evil;
  a.project.owner = evil;
  a.project.description = evil + '\n- ' + evil + '\n1. ' + evil;
  a.risks[0].title = '=1+1';
  a.risks[0].measures = evil;
  P.setDocumentText(a, 'marking', evil);
  P.addSection(a, { title: evil, text: evil });
  const word = openPackage(P.renderDocx(a, 'en', t0));
  assert.ok(word.text('word/document.xml').includes('&lt;/w:t&gt;'));
  const book = openPackage(P.renderXlsx(a, 'en', t0));
  const cell = book.parts['xl/worksheets/sheet5.xml'].all('c').find((x) => x.attrs.r === 'B2');
  assert.deepEqual([cell.attrs.t, cell.text()], ['inlineStr', '=1+1']);
  assert.equal(Object.values(book.parts).some((x) => x.all('f').length), false, 'no formulas');
});

test('a logo is embedded at its own proportions', () => {
  const a = sample();
  P.editLayout(a, (l) => { l.logo = png(480, 120); });
  assert.ok(P.layoutOf(a).logo);
  const { files, parts } = openPackage(P.renderDocx(a, 'en', t0));
  assert.ok(files['word/media/logo.png'].length > 60);
  const extent = parts['word/document.xml'].all('wp:extent')[0].attrs;
  assert.ok(Math.abs(Number(extent.cx) / Number(extent.cy) - 4) < 0.01);
  assert.match(P.renderReportHtml(a, 'en'), /<img class="logo" src="data:image\/png;base64,/);
});

test('the workbook has one sheet per register with dates and numbers as such', () => {
  for (const [lang, names] of [['en', ['Overview', 'Data inventory', 'Requirements', 'Transfers', 'Risks']], ['fr', ["Vue d'ensemble", 'Inventaire', 'Exigences', 'Communications', 'Risques']]]) {
    const a = sample(lang);
    const { parts } = openPackage(P.renderXlsx(a, lang, t0));
    assert.deepEqual(parts['xl/workbook.xml'].all('sheet').map((x) => x.attrs.name), names);
    const risks = parts['xl/worksheets/sheet5.xml'];
    assert.equal(risks.all('row').length, a.risks.length + 1);
    const at = (ref) => risks.all('c').find((x) => x.attrs.r === ref);
    assert.equal(at('D2').text(), String(a.risks[0].likelihood));
    assert.equal(at('D2').attrs.t, undefined);
    assert.equal(new Date((Number(at('I2').text()) - 25569) * 86400000).toISOString().slice(0, 10), a.risks[0].due);
    assert.equal(at('I2').attrs.s, '2');
    assert.ok(risks.all('autoFilter')[0].attrs.ref.startsWith('A1:'));
  }
});

test('an empty assessment still exports in both formats', () => {
  const a = P.newAssessment({ frameworks: [frameworks[0]], id: 'pia-empty', now: t0 });
  openPackage(P.renderDocx(a, 'en', t0));
  openPackage(P.renderXlsx(a, 'fr', t0));
  P.applyPreset(a, 'short');
  for (const id of P.DOC_SECTIONS) P.includeSection(a, id, false);
  openPackage(P.renderDocx(a, 'en', t0));
});

test('the same assessment and time give the same bytes', () => {
  const a = sample();
  const same = (x, y) => assert.equal(Buffer.compare(Buffer.from(x), Buffer.from(y)), 0);
  same(P.renderDocx(a, 'en', t0), P.renderDocx(a, 'en', t0));
  same(P.renderXlsx(a, 'fr', t0), P.renderXlsx(a, 'fr', t0));
});

test('the bundle holds every format, the record and the assessment', () => {
  const a = sample('fr');
  const files = readZip(P.buildBundle(a, 'fr', t0));
  const folder = 'application-de-fidelite-exemple-pia/';
  assert.deepEqual(Object.keys(files).map((n) => n.replace(folder, '')).sort(), ['VERIFY.txt', 'assessment.json', 'data-inventory.csv', 'record.json', 'registers.xlsx', 'report.docx', 'report.html', 'report.md', 'risks.csv']);
  openPackage(files[folder + 'report.docx']);
  openPackage(files[folder + 'registers.xlsx']);
  const back = P.sanitizeAssessment(JSON.parse(decode(files[folder + 'assessment.json'])));
  assert.equal(back.ok, true, back.errors.join());
  assert.equal(P.verifyAssessment(back.assessment).ok, true);
  a.project.org = 'Changed';
  assert.equal(Object.keys(readZip(P.buildBundle(a, 'en', t0))).some((n) => n.endsWith('record.json')), false);
});
