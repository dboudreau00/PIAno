import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readZip } from './zip-read.mjs';

const require = createRequire(import.meta.url);
const P = require('../src/core.js');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pack = (id) => P.validateFramework(JSON.parse(readFileSync(path.join(root, 'frameworks', id + '.json'), 'utf8'))).framework;
const t0 = Date.UTC(2026, 10, 29, 14, 0, 0);
const c = (...x) => String.fromCharCode(...x);

const MINI = {
  schema: 'piano.framework/1', id: 'mini', version: '1.0.0', obligation: 'required', rule: 'all',
  title: { en: 'Mini', fr: 'Mini' }, law: { en: 'Test Act', fr: 'Loi test' }, summary: { en: 'A test.', fr: 'Un test.' },
  screening: [{ id: 'a', q: { en: 'A?', fr: 'A?' } }, { id: 'b', q: { en: 'B?', fr: 'B?' } }],
  sections: [{ id: 's1', title: { en: 'One', fr: 'Un' }, items: [
    { id: 'i1', ref: { en: 's. 1', fr: 'art. 1' }, q: { en: 'First?', fr: 'Premier?' }, risk: { en: 'Risk one', fr: 'Risque un' } },
    { id: 'i2', ref: { en: 's. 2', fr: 'art. 2' }, q: { en: 'Second?', fr: 'Deuxième?' }, risk: { en: 'Risk two', fr: 'Risque deux' } }
  ] }]
};

function mini() {
  const v = P.validateFramework(JSON.parse(JSON.stringify(MINI)));
  assert.equal(v.ok, true, v.errors.join('\n'));
  return v.framework;
}

function assessment() {
  const a = P.newAssessment({ frameworks: [mini()], id: 'pia-0001', now: t0, name: 'Loyalty app' });
  a.project.description = 'A loyalty app.';
  a.screening.mini.a = 'yes';
  a.screening.mini.b = 'yes';
  return a;
}

function approvable() {
  const a = assessment();
  a.answers.mini.i1.status = 'yes';
  a.answers.mini.i2.status = 'no';
  P.riskFromItem(a, 'mini', 'i2', 'en');
  P.addData(a, { element: 'Email', category: 'contact', purpose: 'Login' });
  a.conclusion.decision = 'conditions';
  a.approvals[1].name = 'Nadia Roy';
  return a;
}

test('sha256 matches node:crypto, including French text', () => {
  for (const s of ['', 'abc', 'a'.repeat(64), 'x'.repeat(1000), 'R' + c(0xe9) + 'sum' + c(0xe9) + ' ' + c(0xe0) + ' l' + c(0x2019) + 'Ontario']) {
    assert.equal(P.sha256Hex(s), createHash('sha256').update(s, 'utf8').digest('hex'));
  }
});

test('framework validation accepts a good pack and lists every problem in a bad one', () => {
  assert.equal(P.validateFramework(MINI).ok, true);
  const bad = JSON.parse(JSON.stringify(MINI));
  bad.id = 'Bad Id';
  bad.obligation = 'maybe';
  bad.rule = 'some';
  bad.title.fr = '';
  bad.sections[0].items[1].id = 'i1';
  bad.sections[0].items[0].q.en = 'ok' + c(0x202e) + 'evil';
  delete bad.sections[0].items[0].risk;
  const r = P.validateFramework(bad);
  assert.equal(r.ok, false);
  const all = r.errors.join('\n');
  for (const needle of ['id:', 'obligation:', 'rule:', 'title.fr', 'items[1].id', 'items[0].q.en', 'items[0].risk']) assert.ok(all.includes(needle), needle + ' missing from\n' + all);
  const polluted = P.validateFramework(JSON.parse('{"__proto__":{"x":1},"schema":"piano.framework/1"}'));
  assert.equal(polluted.ok, false);
  assert.match(polluted.errors[0], /not allowed/);
  assert.equal({}.x, undefined);
  const valid = JSON.parse(JSON.stringify(MINI));
  valid.sections[0].items[0].constructor = { prototype: { x: 1 } };
  assert.equal(P.validateFramework(valid).ok, false);
  let deep = {};
  const top = deep;
  for (let i = 0; i < 30; i++) { deep.n = {}; deep = deep.n; }
  assert.equal(P.validateFramework(Object.assign({}, MINI, { extra: top })).ok, false);
});

test('applicability follows the all and any rules', () => {
  const a = P.newAssessment({ frameworks: [mini()], id: 'pia-0002', now: t0 });
  assert.equal(P.applicability(a, 'mini'), 'unknown');
  a.screening.mini.a = 'yes';
  assert.equal(P.applicability(a, 'mini'), 'unknown');
  a.screening.mini.b = 'yes';
  assert.equal(P.applicability(a, 'mini'), 'applies');
  a.screening.mini.b = 'no';
  assert.equal(P.applicability(a, 'mini'), 'not-applicable');
  const any = JSON.parse(JSON.stringify(MINI));
  any.id = 'any';
  any.rule = 'any';
  const b = P.newAssessment({ frameworks: [P.validateFramework(any).framework], id: 'pia-0003', now: t0 });
  b.screening.any.a = 'no';
  assert.equal(P.applicability(b, 'any'), 'unknown');
  b.screening.any.b = 'yes';
  assert.equal(P.applicability(b, 'any'), 'applies');
  b.screening.any.b = 'no';
  assert.equal(P.applicability(b, 'any'), 'not-applicable');
  b.screening.any.b = 'unsure';
  assert.equal(P.applicability(b, 'any'), 'unknown');
});

test('progress counts answers per framework', () => {
  const a = assessment();
  a.answers.mini.i1.status = 'yes';
  const p = P.progress(a).mini;
  assert.deepEqual([p.total, p.answered, p.yes, p.no], [2, 1, 1, 0]);
});

test('risk scores fall into three levels', () => {
  assert.deepEqual([1, 2, 3, 4, 6, 9].map((s) => P.riskLevel(s)), ['low', 'low', 'medium', 'medium', 'high', 'high']);
  assert.equal(P.riskLevel(0), '');
  assert.equal(P.riskScore(3, 2), 6);
});

test('entries need a name and reject unknown values', () => {
  const a = assessment();
  assert.throws(() => P.addData(a, { element: '  ' }), /Name the information/);
  const d = P.addData(a, { element: 'Health card number', category: 'nonsense', sensitive: 1 });
  assert.deepEqual([d.id, d.category, d.sensitive], ['d1', 'other', true]);
  assert.throws(() => P.addTransfer(a, { recipient: '' }), /recipient/);
  const t = P.addTransfer(a, { recipient: 'Cloud host', sensitivity: 'extreme', adequate: 'maybe' });
  assert.deepEqual([t.sensitivity, t.adequate], ['medium', '']);
  const r = P.addRisk(a, { title: 'Leak', likelihood: 7, impact: 3, due: 'soon' });
  assert.deepEqual([r.likelihood, r.impact, r.due, r.status], [2, 3, '', 'open']);
});

test('a risk can be raised from a requirement in either language, once', () => {
  const a = assessment();
  const fr = P.riskFromItem(a, 'mini', 'i2', 'fr');
  assert.equal(fr.title, 'Risque deux');
  assert.equal(fr.source, 'mini:i2');
  assert.throws(() => P.riskFromItem(a, 'mini', 'i2', 'en'), /already listed/);
  assert.throws(() => P.riskFromItem(a, 'mini', 'zz', 'en'), /No such requirement/);
  assert.equal(P.sourceLabel(a, 'mini:i2', 'fr'), 'Mini, art. 2');
});

test('readiness reports what is still missing', () => {
  const a = assessment();
  const keys = (x) => P.readiness(x).filter((r) => !r.ok).map((r) => r.key);
  assert.deepEqual(keys(a), ['data', 'answered', 'decision', 'privacy']);
  const b = approvable();
  assert.deepEqual(keys(b), []);
  b.answers.mini.i1.status = 'partly';
  assert.deepEqual(keys(b), ['gaps']);
  b.answers.mini.i1.note = 'Fixed in the next release';
  assert.deepEqual(keys(b), []);
  b.risks[0].likelihood = 3;
  b.risks[0].impact = 3;
  assert.deepEqual(keys(b), ['owners']);
});

test('approval needs a decision and the privacy officer, and chains versions', () => {
  const a = assessment();
  assert.throws(() => P.approve(a, t0), /decision/);
  a.conclusion.decision = 'proceed';
  assert.throws(() => P.approve(a, t0), /privacy officer/);
  a.approvals[1].name = 'Nadia Roy';
  assert.equal(P.status(a), 'draft');
  const v1 = P.approve(a, t0 + 1000);
  assert.equal(v1.n, 1);
  assert.equal(P.status(a), 'approved');
  assert.throws(() => P.approve(a, t0 + 2000), /Nothing has changed since version 1/);
  a.lang = 'fr';
  a.updatedAt = 'later';
  assert.equal(P.status(a), 'approved');
  a.project.purpose = 'Points for purchases';
  assert.equal(P.status(a), 'changed');
  const v2 = P.approve(a, t0 + 3000);
  assert.equal(v2.prev, v1.hash);
  assert.equal(P.verifyChain(a).ok, true);
  assert.equal(P.verifyAssessment(a).ok, true);
});

test('verification catches edits after approval and tampered history', () => {
  const a = approvable();
  P.approve(a, t0 + 1000);
  const edited = JSON.parse(JSON.stringify(a));
  edited.risks[0].title = 'Nothing to see';
  const v = P.verifyAssessment(edited);
  assert.equal(v.ok, false);
  assert.equal(v.checks.find((x) => x.key === 'content').ok, false);
  const history = JSON.parse(JSON.stringify(a));
  history.revisions[0].decision = 'proceed';
  assert.equal(P.verifyChain(history).ok, false);
  const pack = JSON.parse(JSON.stringify(a));
  pack.frameworks[0].data.sections[0].items[0].q.en = 'Easier question?';
  assert.equal(P.verifyAssessment(pack).checks.find((x) => x.key === 'frameworks').ok, false);
  const draft = assessment();
  assert.equal(P.verifyAssessment(draft).checks.find((x) => x.key === 'approved').ok, false);
});

test('a recorded hash must match the latest approved version', () => {
  const a = approvable();
  const v1 = P.approve(a, t0 + 1000);
  assert.equal(P.matchesRecorded(a, v1.hash.toUpperCase()).ok, true);
  assert.equal(P.matchesRecorded(a, v1.contentHash).ok, true);
  a.project.purpose = 'More';
  P.approve(a, t0 + 2000);
  assert.match(P.matchesRecorded(a, v1.hash).detail, /not the latest/);
  assert.equal(P.matchesRecorded(a, 'f'.repeat(64)).ok, false);
  assert.equal(P.matchesRecorded(a, 'abc').ok, false);
});

test('the record exists only for an approved, unchanged version', () => {
  const a = approvable();
  assert.throws(() => P.buildRecord(a), /Approve/);
  P.approve(a, t0 + 1000);
  const file = JSON.parse(P.recordFile(a));
  assert.equal(file.sha256, createHash('sha256').update(P.canonical(file.record)).digest('hex'));
  assert.equal(file.record.version.n, 1);
  assert.equal(file.record.counts.risks.total, 1);
  assert.equal(file.record.frameworks[0].applies, 'applies');
  a.project.org = 'Changed';
  assert.throws(() => P.buildRecord(a), /Approve/);
});

test('reports escape typed text and follow the chosen language', () => {
  const a = approvable();
  const evil = '<script>alert(1)</script>"><img src=x onerror=alert(2)>';
  a.project.name = evil;
  a.project.description = evil;
  a.risks[0].measures = evil;
  P.addData(a, { element: evil, purpose: evil });
  a.answers.mini.i1.note = evil;
  for (const lang of ['en', 'fr']) {
    const html = P.renderReportHtml(a, lang, { verify: true });
    assert.equal(html.includes('<script>alert'), false);
    assert.equal(html.includes('<img src=x'), false);
    assert.ok(html.includes('&lt;script&gt;'));
    const md = P.renderReportMarkdown(a, lang);
    assert.equal(/(^|[^\\])</.test(md), false);
  }
  const fr = P.renderReportHtml(a, 'fr');
  assert.ok(fr.includes('lang="fr"') && fr.includes('Évaluation des facteurs relatifs à la vie privée') && fr.includes('Ébauche, non approuvée'));
  assert.ok(fr.includes('art. 2: Deuxième?'));
  const en = P.renderReportHtml(a, 'en');
  assert.ok(en.includes('Privacy impact assessment') && en.includes('Risk two') && en.includes('Draft, not approved'));
});

test('csv exports neutralise formulas', () => {
  const a = approvable();
  a.risks[0].owner = '=HYPERLINK("x")';
  P.addData(a, { element: '+1 555', purpose: '@cmd' });
  const risks = P.risksCsv(a, 'en');
  assert.ok(risks.startsWith('id,risk,requirement,'));
  assert.ok(risks.includes("'=HYPERLINK"));
  const data = P.dataCsv(a);
  assert.ok(data.includes("'+1 555") && data.includes("'@cmd"));
  assert.equal(P.csvCell('a,b'), '"a,b"');
});

test('the bundle holds the reports, csv files, record and the assessment', () => {
  const a = approvable();
  P.approve(a, t0 + 1000);
  const files = readZip(P.buildBundle(a, 'fr', t0 + 2000));
  const names = Object.keys(files).map((n) => n.split('/')[1]).sort();
  assert.deepEqual(names, ['VERIFY.txt', 'assessment.json', 'data-inventory.csv', 'record.json', 'report.html', 'report.md', 'risks.csv']);
  assert.ok(Object.keys(files)[0].startsWith('loyalty-app-pia/'));
  const back = P.sanitizeAssessment(JSON.parse(new TextDecoder().decode(files['loyalty-app-pia/assessment.json'])));
  assert.equal(back.ok, true, back.errors.join());
  assert.equal(P.verifyAssessment(back.assessment).ok, true);
  const draft = readZip(P.buildBundle(assessment(), 'en', t0));
  assert.equal(Object.keys(draft).some((n) => n.endsWith('record.json')), false);
});

test('an assessment survives export and import unchanged', () => {
  const a = P.newAssessment({ frameworks: [pack('law25-systems'), pack('law25-transfers'), pack('pipeda'), pack('phipa')], id: 'pia-0009', now: t0, lang: 'fr', custom: ['phipa'] });
  a.project.name = 'Portail patients';
  a.screening['law25-transfers'].send = 'yes';
  a.answers.pipeda.consent = { status: 'partly', note: 'Formulaire à revoir' };
  P.addTransfer(a, { recipient: 'Hébergeur', country: 'États-Unis', sensitivity: 'high', agreement: true, adequate: 'yes' });
  P.addRisk(a, { title: 'Accès étranger', residualLikelihood: 1, residualImpact: 2 });
  a.conclusion.decision = 'proceed';
  a.approvals[1].name = 'Nadia Roy';
  P.approve(a, t0 + 1000);
  const back = P.sanitizeAssessment(JSON.parse(JSON.stringify(a)));
  assert.equal(back.ok, true, back.errors.join());
  assert.deepEqual(back.assessment, a);
  assert.equal(P.verifyAssessment(back.assessment).ok, true);
});

test('import refuses prototype keys, wrong schemas, bad types and oversize text', () => {
  const a = approvable();
  const clone = () => JSON.parse(JSON.stringify(a));
  assert.equal(P.sanitizeAssessment(null).ok, false);
  assert.equal(P.sanitizeAssessment({ schema: 'naughtadrill.session/1' }).ok, false);
  assert.equal(P.sanitizeAssessment(JSON.parse('{"schema":"piano.assessment/1","project":{"__proto__":{"x":1}}}')).ok, false);
  assert.equal({}.x, undefined);
  const t = clone();
  t.project.name = 42;
  assert.equal(P.sanitizeAssessment(t).ok, false);
  const big = clone();
  big.project.name = 'x'.repeat(500);
  assert.equal(P.sanitizeAssessment(big).ok, false);
  const fw = clone();
  fw.frameworks[0].data.rule = 'whatever';
  assert.equal(P.sanitizeAssessment(fw).ok, false);
  const extra = clone();
  extra.answers.mini.ghost = { status: 'yes' };
  const r = P.sanitizeAssessment(extra);
  assert.equal(r.ok, true);
  assert.equal('ghost' in r.assessment.answers.mini, false);
});

test('labels and slugs work in both languages', () => {
  assert.equal(P.label('answer', 'na', 'fr'), 'S. O.');
  assert.equal(P.label('likelihood', 3, 'fr'), 'Élevée');
  assert.equal(P.label('impact', 3, 'fr'), 'Élevé');
  assert.equal(P.label('decision', 'conditions', 'en'), 'Proceed with conditions');
  assert.equal(P.rt('approvedV', 'fr', { n: 2, date: '2026-11-29' }), 'Approuvée, version 2, 2026-11-29');
  assert.equal(P.slug('Évaluation sécurité: portail'), 'evaluation-securite-portail');
  assert.equal(P.slug(c(0x4e2d)), 'assessment');
});
