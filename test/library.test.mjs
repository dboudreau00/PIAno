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
const elements = json('library/elements.json');
const risks = json('library/risks.json');
const sample = json('library/sample.json');
const frameworks = ['law25-systems', 'law25-transfers', 'phipa', 'pipeda'].map((id) => P.validateFramework(json('frameworks/' + id + '.json')).framework);

function pairs(v, at, out) {
  if (Array.isArray(v)) v.forEach((x, i) => pairs(x, at + '[' + i + ']', out));
  else if (v && typeof v === 'object') {
    if ('en' in v || 'fr' in v) out.push([at, v]);
    else for (const [k, x] of Object.entries(v)) pairs(x, at + '.' + k, out);
  }
  return out;
}

test('every library text exists in English and French', () => {
  const all = pairs({ elements, risks, sample }, 'library', []);
  assert.ok(all.length > 120);
  for (const [at, v] of all) {
    assert.deepEqual(Object.keys(v).sort(), ['en', 'fr'], at);
    assert.equal(!v.en.trim(), !v.fr.trim(), at + ' is missing a language');
    assert.equal(/programme/i.test(v.en), false, at);
  }
});

test('common information has known categories, unique ids and names', () => {
  assert.equal(new Set(elements.map((x) => x.id)).size, elements.length);
  for (const lang of ['en', 'fr']) assert.equal(new Set(elements.map((x) => P.fold(x.name[lang]))).size, elements.length, lang);
  for (const x of elements) {
    assert.ok(P.CATEGORIES.includes(x.category), x.id);
    assert.equal(typeof x.sensitive, 'boolean', x.id);
    if (['government-id', 'health', 'biometric'].includes(x.category)) assert.equal(x.sensitive, true, x.id);
  }
  for (const c of P.CATEGORIES) assert.ok(elements.some((x) => x.category === c), c + ' has no entry');
});

test('common risks come with measures that read as a list', () => {
  const items = risks.flatMap((g) => g.items);
  assert.equal(new Set(items.map((x) => x.id)).size, items.length);
  const a = P.newAssessment({ frameworks, id: 'pia-library', now: Date.UTC(2026, 11, 23) });
  for (const x of items) {
    for (const lang of ['en', 'fr']) {
      const [list] = P.parseMarkup(x.measures[lang]);
      assert.equal(list.type, 'ul', x.id);
      assert.ok(list.items.length >= 2, x.id);
      assert.match(x.risk[lang], /\.$/, x.id);
      P.addRisk(a, { title: x.risk[lang], measures: x.measures[lang] });
    }
    assert.equal(P.parseMarkup(x.measures.en)[0].items.length, P.parseMarkup(x.measures.fr)[0].items.length, x.id);
  }
});

test('the sample is complete, approved and verifiable in both languages', () => {
  for (const lang of ['en', 'fr']) {
    const a = P.sampleAssessment(sample, frameworks, lang, Date.UTC(2026, 11, 23, 15));
    assert.deepEqual(P.readiness(a).filter((r) => !r.ok), [], lang);
    assert.equal(P.status(a), 'approved');
    assert.equal(P.verifyAssessment(a).ok, true);
    assert.equal(P.applicability(a, 'phipa'), 'not-applicable');
    assert.deepEqual(P.sanitizeAssessment(JSON.parse(JSON.stringify(a))).assessment, a);
    for (const r of a.risks.filter((x) => x.source)) assert.ok(P.sourceLabel(a, r.source, lang), r.source);
    const known = Object.fromEntries(a.frameworks.map((f) => [f.id, new Set(P.items(f.data).map((it) => it.id))]));
    for (const [fw, answers] of Object.entries(sample.answers)) for (const id of Object.keys(answers)) assert.ok(known[fw].has(id), fw + ' has no question ' + id);
  }
});
