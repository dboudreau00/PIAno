#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));

function loadCore() {
  const html = readFileSync(path.join(here, 'piano.html'), 'utf8').replace(/\r\n/g, '\n');
  for (const m of html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)) {
    if (!m[1].includes('root.PIAno = api')) continue;
    const box = { TextEncoder, self: {} };
    vm.runInNewContext(m[1], box);
    return box.self.PIAno;
  }
  throw new Error('piano.html does not contain the PIAno core');
}

const NAMES = {
  schema: 'Format',
  frameworks: 'Frameworks unchanged',
  approved: 'Approved',
  chain: 'Approval history intact',
  content: 'Content matches the last approved version'
};

const args = process.argv.slice(2);
const expectArg = args.find((a) => a.startsWith('--expect='));
const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) {
  console.error('Usage: node verify.mjs [--expect=<sha256 recorded elsewhere>] <assessment.json | record.json> ...');
  process.exit(2);
}

const P = loadCore();
const expect = expectArg ? expectArg.slice('--expect='.length) : '';
let failed = 0;
const line = (ok, text) => console.log('  ' + (ok ? 'ok    ' : 'FAIL  ') + text);

for (const f of files) {
  console.log(f);
  let obj;
  try { obj = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { line(false, 'not valid JSON'); failed++; continue; }
  let good = true;
  if (obj && obj.schema === P.ASSESSMENT_SCHEMA) {
    const r = P.sanitizeAssessment(obj);
    if (!r.ok) { r.errors.slice(0, 8).forEach((e) => line(false, e)); failed++; continue; }
    const v = P.verifyAssessment(r.assessment);
    for (const c of v.checks) line(c.ok, (NAMES[c.key] || c.key) + (c.detail ? ': ' + c.detail : ''));
    good = v.ok;
    if (expect) { const m = P.matchesRecorded(r.assessment, expect); line(m.ok, 'Matches the hash you recorded: ' + m.detail); good = good && m.ok; }
  } else if (obj && obj.record && obj.record.schema === P.RECORD_SCHEMA && typeof obj.sha256 === 'string') {
    let again = '';
    try { again = P.sha256Hex(P.canonical(obj.record)); } catch (e) { again = ''; }
    const ok = again === obj.sha256;
    line(ok, 'Record hash' + (ok ? ': ' + again : ''));
    good = ok;
    if (expect) {
      const want = expect.trim().toLowerCase();
      const v = obj.record.version || {};
      const m = ok && (want === again || want === v.hash || want === v.contentHash);
      line(m, 'Matches the hash you recorded');
      good = good && m;
    }
  } else {
    line(false, 'not a PIAno assessment or record file');
    good = false;
  }
  if (!good) failed++;
}
process.exit(failed ? 1 : 0);
