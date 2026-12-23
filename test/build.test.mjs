import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { build } from '../build.mjs';

const require = createRequire(import.meta.url);
const P = require('../src/core.js');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const html = read('piano.html');
const ch = (...codes) => codes.map((c) => String.fromCharCode(c)).join('');

test('piano.html is the current build of the sources', () => {
  assert.equal(html, build());
});

test('the version is the same everywhere', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.version, P.VERSION);
  assert.match(read('CHANGELOG.md'), new RegExp('^## ' + P.VERSION.replace(/\./g, '\\.'), 'm'));
});

test('the page makes no network requests and runs no dynamic code', () => {
  // XML namespace names that SVG and Office files must carry. They are identifiers: nothing requests them.
  const names = new Set(['http://www.w3.org/2000/svg', 'http://www.w3.org/2001/XMLSchema-instance', 'http://schemas.openxmlformats.org/', 'http://schemas.microsoft.com/office/word', 'http://purl.org/dc/elements/1.1/', 'http://purl.org/dc/terms/']);
  const urls = (html.match(/https?:\/\/[^\s"'<>)]+/g) || []).filter((u) => !names.has(u));
  assert.deepEqual(urls, []);
  for (const bad of [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /EventSource/, /sendBeacon/, /\beval\s*\(/, /new Function/, /importScripts/, /<script[^>]+src=/, /<link[^>]+href="https?:/, /\.innerHTML\s*=/, /outerHTML\s*=/, /insertAdjacentHTML/, /document\.write/, /allow-scripts/]) {
    assert.equal(bad.test(html), false, String(bad));
  }
  assert.match(html, /Content-Security-Policy[^>]+default-src 'none'/);
  assert.match(html, /form-action 'none'/);
});

const RISKY = new RegExp('[' + ch(0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x200b, 0x200c, 0x200d, 0xfeff, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069) + ch(0x300) + '-' + ch(0x36f) + ']');
const DOCS = ['README.md', 'README.fr.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', 'docs/DESIGN.md', 'docs/FRAMEWORKS.md', 'docs/RECORD.md'];
const filesIn = (dir) => readdirSync(path.join(root, dir), { withFileTypes: true }).filter((f) => f.isFile()).map((f) => dir + '/' + f.name);
const SOURCES = () => ['build.mjs', 'verify.mjs'].concat(...['src', 'src/ui', 'frameworks', 'library', 'test', 'test/fixtures'].map(filesIn));
const isContent = (f) => /^(frameworks|library|test)\//.test(f);

test('docs and sources have no dashes, curly quotes, hidden or combining characters', () => {
  for (const f of DOCS.concat(SOURCES())) {
    assert.ok(existsSync(path.join(root, f)), f + ' is missing');
    const text = read(f);
    const m = text.match(RISKY);
    assert.equal(m, null, f + ' has U+' + (m ? m[0].charCodeAt(0).toString(16) : '') + ' near ' + (m ? JSON.stringify(text.slice(Math.max(0, m.index - 20), m.index + 5)) : ''));
  }
});

test('English text uses the spelling program', () => {
  for (const f of DOCS.filter((d) => d !== 'README.fr.md').concat(SOURCES().filter((s) => s !== 'src/ui/i18n.js' && !isContent(s)))) {
    assert.equal(/programme/i.test(read(f)), false, f);
  }
  const box = {};
  vm.runInNewContext(read('src/ui/i18n.js') + '\nthis.STR = STR;', box);
  const english = Object.values(box.STR).map((pair) => pair[0]).join('\n');
  assert.ok(english.length > 2000);
  assert.equal(/programme/i.test(english), false);
});

test('code files without French text are ASCII', () => {
  const skip = new Set(['src/ui/i18n.js', 'src/core.js']);
  for (const f of SOURCES().filter((s) => !skip.has(s) && !isContent(s))) {
    const text = read(f);
    for (let i = 0; i < text.length; i++) assert.ok(text.charCodeAt(i) < 128, f + ' has a non-ASCII character near ' + JSON.stringify(text.slice(i, i + 12)));
  }
});

function approved() {
  const v = P.validateFramework(JSON.parse(read('frameworks/phipa.json')));
  assert.equal(v.ok, true, v.errors.join());
  const t0 = Date.UTC(2026, 10, 29, 14, 0, 0);
  const a = P.newAssessment({ frameworks: [v.framework], id: 'cli-test-0001', now: t0, name: 'Clinic intake' });
  a.screening.phipa.custodian = 'yes';
  a.conclusion.decision = 'proceed';
  a.approvals.find((x) => x.role === 'privacy').name = 'Nadia Roy';
  P.approve(a, t0 + 60000);
  return a;
}

function cli(...args) {
  return spawnSync(process.execPath, [path.join(root, 'verify.mjs'), ...args], { encoding: 'utf8' });
}

test('verify.mjs accepts an approved assessment and its record and rejects edits', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'piano-verify-'));
  const a = approved();
  const good = path.join(dir, 'assessment.json');
  writeFileSync(good, JSON.stringify(a));
  const ok = cli(good);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /ok +Approval history intact/);
  assert.match(ok.stdout, /ok +Content matches the last approved version: version 1/);

  const last = a.revisions[0];
  assert.equal(cli('--expect=' + last.hash, good).status, 0);
  assert.equal(cli('--expect=' + 'b'.repeat(64), good).status, 1);

  const edited = JSON.parse(JSON.stringify(a));
  edited.conclusion.decision = 'stop';
  const bad = path.join(dir, 'edited.json');
  writeFileSync(bad, JSON.stringify(edited));
  const r = cli(bad);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FAIL +Content matches the last approved version: changed since version 1/);

  const forged = JSON.parse(JSON.stringify(a));
  forged.revisions[0].by = 'Someone else';
  const forgedPath = path.join(dir, 'forged.json');
  writeFileSync(forgedPath, JSON.stringify(forged));
  assert.match(cli(forgedPath).stdout, /FAIL +Approval history intact: version 1 was changed/);

  const draft = JSON.parse(JSON.stringify(a));
  draft.revisions = [];
  const draftPath = path.join(dir, 'draft.json');
  writeFileSync(draftPath, JSON.stringify(draft));
  assert.equal(cli(draftPath).status, 1);

  const rec = path.join(dir, 'record.json');
  writeFileSync(rec, P.recordFile(a));
  assert.equal(cli(rec).status, 0);
  assert.equal(cli('--expect=' + last.hash, rec).status, 0);
  const recBad = JSON.parse(P.recordFile(a));
  recBad.record.version.decision = 'stop';
  const recBadPath = path.join(dir, 'record-bad.json');
  writeFileSync(recBadPath, JSON.stringify(recBad));
  assert.equal(cli(recBadPath).status, 1);

  const withText = JSON.parse(JSON.stringify(a));
  P.setDocumentText(withText, 'marking', 'Confidential');
  P.approve(withText, Date.UTC(2026, 11, 1));
  P.applyPreset(withText, 'short');
  const withTextPath = path.join(dir, 'with-text.json');
  writeFileSync(withTextPath, JSON.stringify(withText));
  const second = cli(withTextPath);
  assert.equal(second.status, 0, second.stdout);
  assert.match(second.stdout, /Format: piano\.assessment\/2/);
  withText.document.marking = 'Public';
  writeFileSync(withTextPath, JSON.stringify(withText));
  assert.equal(cli(withTextPath).status, 1);

  assert.equal(cli().status, 2);
  const junk = path.join(dir, 'junk.json');
  writeFileSync(junk, 'not json');
  assert.equal(cli(junk).status, 1);
  const other = path.join(dir, 'other.json');
  writeFileSync(other, '{"schema":"something/1"}');
  assert.match(cli(other).stdout, /not a PIAno assessment or record file/);
});
