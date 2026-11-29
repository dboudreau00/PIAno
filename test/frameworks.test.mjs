import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const P = require('../src/core.js');
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'frameworks');
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const risky = (s) => [...s].filter((ch) => {
  const x = ch.charCodeAt(0);
  return x < 32 || (x >= 0x300 && x <= 0x36f) || (x >= 0x200b && x <= 0x200f) || (x >= 0x202a && x <= 0x202e) || (x >= 0x2066 && x <= 0x2069) || x === 0x2013 || x === 0x2014 || x === 0x2018 || x === 0x2019 || x === 0x201c || x === 0x201d;
});

test('four framework packs ship', () => {
  assert.deepEqual(files, ['law25-systems.json', 'law25-transfers.json', 'phipa.json', 'pipeda.json']);
});

for (const f of files) {
  const raw = readFileSync(path.join(dir, f), 'utf8');
  const pack = JSON.parse(raw);

  test(f + ' validates and is named after its id', () => {
    const r = P.validateFramework(pack);
    assert.equal(r.ok, true, r.errors.join('\n'));
    assert.equal(f, pack.id + '.json');
  });

  test(f + ' has no dashes, curly quotes, control or direction characters', () => {
    assert.deepEqual(risky(raw.replace(/\r?\n/g, '')), []);
  });

  test(f + ' is complete in both languages', () => {
    const fw = P.validateFramework(pack).framework;
    for (const it of P.items(fw)) {
      for (const k of ['q', 'risk', 'ref']) {
        assert.ok(it[k].en.trim() && it[k].fr.trim(), it.id + '.' + k);
        if (k !== 'ref') assert.notEqual(it[k].en, it[k].fr, it.id + '.' + k + ' is not translated');
      }
      assert.ok(!/^s\. /.test(it.ref.fr), it.id + ' has an English reference in French');
      assert.ok(/[?]$/.test(it.q.en) && /[?]$/.test(it.q.fr), it.id + ' is not phrased as a question');
      if (it.help.en || it.help.fr) assert.ok(it.help.en && it.help.fr, it.id + ' help is missing a language');
    }
    for (const s of fw.screening) assert.ok(/[?]$/.test(s.q.en) && /[?]$/.test(s.q.fr), s.id);
    assert.ok(fw.disclaimer.en && fw.disclaimer.fr);
    assert.equal(/programme/i.test(JSON.stringify([fw.title.en, fw.summary.en, P.items(fw).map((i) => [i.q.en, i.help.en, i.risk.en])])), false);
  });

  test(f + ' can be answered, approved and verified', () => {
    const fw = P.validateFramework(pack).framework;
    const a = P.newAssessment({ frameworks: [fw], id: 'pack-' + fw.id.slice(0, 20), now: Date.UTC(2026, 10, 29) });
    a.project.name = fw.id;
    for (const s of fw.screening) a.screening[fw.id][s.id] = 'yes';
    assert.equal(P.applicability(a, fw.id), 'applies');
    for (const it of P.items(fw)) a.answers[fw.id][it.id].status = 'yes';
    assert.equal(P.progress(a)[fw.id].answered, P.items(fw).length);
    a.conclusion.decision = 'proceed';
    a.approvals[1].name = 'Test';
    P.approve(a, Date.UTC(2026, 10, 29, 1));
    assert.equal(P.verifyAssessment(a).ok, true);
  });
}

test('item counts match the plan', () => {
  const n = Object.fromEntries(files.map((f) => [f, P.items(P.validateFramework(JSON.parse(readFileSync(path.join(dir, f), 'utf8'))).framework).length]));
  assert.deepEqual(n, { 'law25-systems.json': 21, 'law25-transfers.json': 8, 'phipa.json': 11, 'pipeda.json': 12 });
});
