import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { readZip } from './zip-read.mjs';

const require = createRequire(import.meta.url);
const P = require('../src/core.js');
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const { chromium } = require(process.env.PIANO_PLAYWRIGHT || 'playwright-core');
const shots = process.env.PIANO_SHOTS || '';
const out = process.env.PIANO_OUT || path.join(root, '.e2e-out');
fs.mkdirSync(out, { recursive: true });
if (shots) fs.mkdirSync(shots, { recursive: true });
const url = pathToFileURL(path.join(root, 'piano.html')).href;

const problems = [];
let page;
let count = 0;

async function step(name, fn) {
  count++;
  try {
    await fn();
    console.log('  ok    ' + name);
  } catch (e) {
    console.log('  FAIL  ' + name + '\n        ' + String(e && e.message).split('\n').slice(0, 8).join('\n        '));
    if (page) await page.screenshot({ path: path.join(out, 'fail-' + count + '.png') }).catch(() => {});
    problems.push(name);
    throw e;
  }
}

async function shot(name, opts) {
  if (!shots) return;
  await page.evaluate(() => {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    if (document.activeElement && document.activeElement.matches('input, textarea, select')) document.activeElement.blur();
  });
  if (opts && opts.fullPage) await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.screenshot(Object.assign({ path: path.join(shots, name + '.png') }, opts || {}));
}

async function clean(label) {
  const text = await page.evaluate(() => document.body.innerText);
  const hit = text.match(/.{0,30}\b(null|undefined|NaN)\b.{0,30}|\[object/);
  assert.equal(hit, null, label + ' shows stray text: ' + (hit && hit[0]));
}

function watch(p, label) {
  p.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    // Playwright's fake clock injects an init script into the sandboxed report frame, and only in the run that installs it
    if (label === 'A' && /Blocked script execution in 'about:srcdoc'/.test(m.text())) return;
    problems.push(label + ' console ' + m.type() + ': ' + m.text());
  });
  p.on('pageerror', (e) => problems.push(label + ' page error: ' + e.message));
  p.on('request', (r) => {
    if (!/^(file|data|blob|about):/.test(r.url())) problems.push(label + ' network request: ' + r.url());
  });
}

const tab = (name) => page.getByRole('tab', { name: new RegExp('^' + name) });
const card = (title) => page.locator('section.card', { has: page.locator('h2', { hasText: title }) });
const organization = (p) => p.getByLabel('Organization', { exact: true });
const savedOrganization = () => page.evaluate(() => JSON.parse(localStorage.getItem('piano.a.' + JSON.parse(localStorage.getItem('piano.index'))[0].id)).project.org);

const browser = await chromium.launch({ headless: true });
const viewport = shots ? { width: 1440, height: 900 } : { width: 1360, height: 860 };
const ctxOpts = { viewport, deviceScaleFactor: shots ? 2 : 1, acceptDownloads: true, timezoneId: 'UTC', locale: 'en-CA', colorScheme: 'dark' };
let assessmentFile = '';
let recordFile = '';

console.log('Main flow');
{
  const context = await browser.newContext(ctxOpts);
  page = await context.newPage();
  watch(page, 'A');
  await page.clock.install({ time: new Date('2026-11-29T14:00:00Z') });

  await step('home lists the four frameworks and loads cleanly', async () => {
    await page.goto(url);
    await page.getByRole('heading', { name: 'New assessment' }).waitFor();
    assert.equal(await page.title(), 'PIAno');
    assert.equal(await page.locator('.pack').count(), 4);
    assert.equal(await page.locator('.pack input:checked').count(), 4);
    assert.equal(await page.locator('meta[http-equiv="Content-Security-Policy"]').count(), 1);
    await clean('home');
  });

  await step('an assessment needs a name, then opens on the Project tab', async () => {
    await page.getByRole('button', { name: 'Create assessment' }).click();
    await page.locator('.toast.error', { hasText: 'Name the project first' }).waitFor();
    await page.locator('#new-name').fill('Patient portal');
    await page.locator('#new-name').press('Enter');
    await tab('Project').waitFor();
    assert.equal(await page.getByLabel('Project name').inputValue(), 'Patient portal');
    assert.equal(await tab('Project').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#frameworks .fwrow').count(), 4);
  });

  await step('the project details can be filled in', async () => {
    await page.getByLabel('Organization', { exact: true }).fill('Harbourline Health');
    await page.getByLabel('Project owner', { exact: true }).fill('Avery Chen');
    await page.getByLabel('Privacy officer', { exact: true }).fill('Nadia Roy');
    await page.getByLabel('Planned launch').fill('2027-03-01');
    await page.getByLabel('Description', { exact: true }).fill('A web portal where patients book appointments, read visit summaries and update their contact details. It replaces phone booking.');
    await page.getByLabel('Purposes', { exact: true }).fill('Booking and confirming appointments, and giving patients their visit summaries.');
    await clean('project');
    await shot('02-project', { fullPage: true });
  });

  await step('screening decides which frameworks apply', async () => {
    await tab('Screening').click();
    const sys = card('Quebec Law 25: new or changed systems');
    for (let i = 0; i < 3; i++) await sys.locator('.req').nth(i).getByRole('button', { name: 'Yes', exact: true }).click();
    assert.match(await sys.locator('.card-head').innerText(), /Applies/);
    const tr = card('Quebec Law 25: communications outside Quebec');
    await tr.locator('.req').nth(0).getByRole('button', { name: 'Yes', exact: true }).click();
    await tr.locator('.req').nth(1).getByRole('button', { name: 'Not sure', exact: true }).click();
    assert.match(await tr.locator('.card-head').innerText(), /Applies/);
    const pi = card('PIPEDA: federal private sector');
    await pi.locator('.req').nth(0).getByRole('button', { name: 'No', exact: true }).click();
    await pi.locator('.req').nth(1).getByRole('button', { name: 'No', exact: true }).click();
    assert.match(await pi.locator('.card-head').innerText(), /Does not apply/);
    const ph = card('Ontario PHIPA: personal health information');
    await ph.locator('.req').nth(0).getByRole('button', { name: 'Yes', exact: true }).click();
    assert.match(await ph.locator('.card-head').innerText(), /Applies/);
    await clean('screening');
    await shot('03-screening');
  });

  await step('the data inventory takes proportionality and items', async () => {
    await tab('Data').click();
    await page.getByLabel('People concerned (approximate number)').fill('40000');
    await page.getByLabel('Medium', { exact: true }).selectOption('electronic');
    await page.getByLabel('Where the information is kept and who has it').fill('Hosted database in Montreal, nightly backups in Toronto. Clinic staff and the support team.');
    const items = [
      ['Full name', 'identity', false, 'Identify the patient', 'Kept while the file is active'],
      ['Health card number', 'government-id', true, 'Confirm coverage', '10 years after the last visit'],
      ['Email address', 'contact', false, 'Send confirmations', 'Until the account is closed'],
      ['Visit summary', 'health', true, 'Give the patient their summary', '10 years after the last visit']
    ];
    for (const [el, cat, sens, purpose, retention] of items) {
      await page.locator('#d-element').fill(el);
      await page.getByLabel('Category', { exact: true }).selectOption(cat);
      if (sens) await page.getByLabel('Sensitive', { exact: true }).check();
      await page.getByLabel('Purposes', { exact: true }).fill(purpose);
      await page.getByLabel('Retention', { exact: true }).fill(retention);
      await page.getByLabel('Location', { exact: true }).fill('Portal database');
      await page.getByRole('button', { name: 'Add information' }).click();
    }
    assert.equal(await page.locator('#inventory tbody tr').count(), 4);
    assert.match(await page.locator('#inventory .card-head').innerText(), /4 items, 2 sensitive/);
    await clean('data');
    await shot('04-data', { fullPage: true });
  });

  await step('requirements in scope can be answered and gaps raised as risks', async () => {
    await tab('Requirements').click();
    const reqs = page.locator('#main .req');
    const n = await reqs.count();
    assert.equal(n, 21 + 8 + 11);
    assert.match(await page.locator('#main').innerText(), /Not applicable after screening: PIPEDA/);
    for (let k = 0; k < n; k++) {
      const pick = k % 9 === 4 ? 'No' : k % 6 === 2 ? 'Partly' : k % 11 === 7 ? 'N.A.' : 'Yes';
      await reqs.nth(k).getByRole('button', { name: pick, exact: true }).click();
      if (pick === 'Partly') await reqs.nth(k).locator('input').fill('Planned before launch');
      if (pick === 'No') await reqs.nth(k).getByRole('button', { name: 'Add as a risk' }).click();
    }
    assert.match(await page.locator('#pg-law25-systems').innerText(), /21 of 21 answered/);
    assert.ok((await page.locator('#main .req .chip', { hasText: /Risk r\d+ listed/ }).count()) >= 4);
    assert.match(await tab('Requirements').innerText(), /40\/40/);
    await clean('requirements');
    await page.locator('#main .req').nth(3).scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('05-requirements');
  });

  await step('transfers record each destination and its conclusion', async () => {
    await tab('Transfers').click();
    for (const [rec, dest] of [['Cedarline Cloud', 'United States'], ['Atlas Billing', 'Ontario']]) {
      await page.getByLabel('Recipient', { exact: true }).fill(rec);
      await page.getByLabel('Destination (country or province)').fill(dest);
      await page.getByRole('button', { name: 'Add destination' }).click();
    }
    const cards = page.locator('#main article.card');
    assert.equal(await cards.count(), 2);
    const first = cards.nth(0);
    await first.getByLabel('Purposes', { exact: true }).fill('Hosting and backups');
    await first.getByLabel('Information sent').fill('All portal data');
    await first.getByLabel('Sensitivity', { exact: true }).selectOption('high');
    await first.getByLabel('Protection measures, including contractual ones').fill('Encryption at rest with keys held in Quebec, contract limiting use to hosting, deletion at the end of the contract, breach notice within 24 hours.');
    await first.getByLabel('Legal framework at the destination').fill('United States law can compel access to data held by a US provider. Keys held in Quebec limit what could be produced.');
    await first.getByLabel('Written agreement in place').check();
    await first.getByRole('group', { name: /Conclusion, Cedarline/ }).getByRole('button', { name: 'Adequate', exact: true }).click();
    const second = cards.nth(1);
    await second.getByLabel('Purposes', { exact: true }).fill('Billing provincial health insurance');
    await second.getByRole('group', { name: /Conclusion, Atlas/ }).getByRole('button', { name: 'Adequate', exact: true }).click();
    await clean('transfers');
    await shot('06-transfers', { fullPage: true });
  });

  await step('risks are rated before and after measures and fill the matrix', async () => {
    await tab('Risks').click();
    const cards = page.locator('#main article.risk');
    const n = await cards.count();
    assert.ok(n >= 4, String(n));
    for (let k = 0; k < n; k++) {
      const id = 'r' + (k + 1);
      await cards.nth(k).getByLabel('Likelihood, ' + id, { exact: true }).selectOption(String(1 + ((k + 1) % 3)));
      await cards.nth(k).getByLabel('Impact, ' + id, { exact: true }).selectOption(String(1 + (k % 3)));
      await cards.nth(k).getByLabel('After measures, Likelihood, ' + id).selectOption('1');
      await cards.nth(k).getByLabel('After measures, Impact, ' + id).selectOption(String(1 + (k % 2)));
      await cards.nth(k).getByLabel('Owner ' + id).fill(k % 2 ? 'Avery Chen' : 'Nadia Roy');
      await cards.nth(k).getByLabel('Measures ' + id).fill('Add the control to the launch checklist and test it before go-live.');
    }
    await page.locator('#r-title').fill('Staff read summaries of patients they do not treat');
    await page.getByLabel('Likelihood', { exact: true }).selectOption('2');
    await page.getByLabel('Impact', { exact: true }).selectOption('3');
    await page.getByRole('button', { name: 'Add risk' }).click();
    assert.equal(await cards.count(), n + 1);
    assert.equal(await page.locator('#matrix .mx-cell').count(), 18);
    const counted = await page.locator('#matrix .matrix-wrap').first().locator('.mx-cell').evaluateAll((els) => els.reduce((s, e) => s + (Number(e.textContent) || 0), 0));
    assert.equal(counted, n + 1);
    await clean('risks');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('07-risks');
  });

  await step('the conclusion is approved as version 1', async () => {
    await tab('Conclusion').click();
    await page.getByLabel('Summary and recommendation').fill('The portal can go ahead once the Partly items are closed and access to visit summaries is limited to treating staff.');
    await page.getByRole('group', { name: 'Decision' }).getByRole('button', { name: 'Proceed with conditions' }).click();
    await page.getByLabel('Conditions', { exact: true }).fill('Close every Partly item before launch. Review access logs monthly for the first quarter.');
    await page.getByLabel('Next review').fill('2027-11-30');
    await page.getByLabel('Project owner', { exact: true }).fill('Avery Chen');
    await page.getByLabel('Privacy officer', { exact: true }).fill('Nadia Roy');
    await page.getByLabel('Privacy officer, Date').fill('2026-11-29');
    await page.getByRole('button', { name: 'Approve version 1' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Approve', exact: true }).click();
    await page.getByText(/Version 1 approved on 2026-11-29/).waitFor();
    assert.match(await page.locator('.ex').innerText(), /Approved/);
    assert.equal(await page.getByRole('button', { name: 'Approve version 2' }).isDisabled(), true);
    await clean('conclusion');
    await shot('08-conclusion', { fullPage: true });
  });

  await step('the report previews in both languages and exports a verifiable bundle', async () => {
    await tab('Report').click();
    const frame = page.locator('#report-frame');
    assert.equal(await frame.getAttribute('sandbox'), 'allow-same-origin allow-modals');
    assert.ok((await frame.getAttribute('srcdoc')).includes('Approved, version 1'));
    await page.evaluate(() => { document.getElementById('report-frame').contentWindow.print = () => { window.__printed = true; }; });
    await page.getByRole('button', { name: 'Print or save as PDF' }).click();
    assert.equal(await page.evaluate(() => window.__printed), true);
    await shot('09-report');
    await page.locator('#report-lang').selectOption('fr');
    const fr = await page.locator('#report-frame').getAttribute('srcdoc');
    assert.ok(fr.includes('Approuvée, version 1') && fr.includes('Exigences') && fr.includes('lang="fr"'));
    assert.match(await page.locator('.ex').innerText(), /Approved/);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Bundle (.zip)' }).click()]);
    const zipPath = path.join(out, 'bundle.zip');
    await dl.saveAs(zipPath);
    const files = readZip(new Uint8Array(fs.readFileSync(zipPath)));
    const names = Object.keys(files).map((k) => k.split('/').pop()).sort();
    assert.deepEqual(names, ['VERIFY.txt', 'assessment.json', 'data-inventory.csv', 'record.json', 'registers.xlsx', 'report.docx', 'report.html', 'report.md', 'risks.csv']);
    const a = JSON.parse(new TextDecoder().decode(files['patient-portal-pia/assessment.json']));
    const r = P.sanitizeAssessment(a);
    assert.equal(r.ok, true, r.errors.join());
    assert.equal(P.verifyAssessment(r.assessment).ok, true);
    assert.ok(new TextDecoder().decode(files['patient-portal-pia/report.html']).includes('Approuvée'));
    const rec = JSON.parse(new TextDecoder().decode(files['patient-portal-pia/record.json']));
    assert.equal(P.sha256Hex(P.canonical(rec.record)), rec.sha256);
    assert.equal(rec.record.version.n, 1);
    assessmentFile = path.join(out, 'assessment.json');
    fs.writeFileSync(assessmentFile, JSON.stringify(a, null, 2));
    recordFile = path.join(out, 'record.json');
    fs.writeFileSync(recordFile, JSON.stringify(rec, null, 2));
    await page.locator('#report-lang').selectOption('en');
  });

  await step('a change after approval shows until version 2 is approved', async () => {
    await tab('Project').click();
    await page.getByLabel('Purposes', { exact: true }).fill('Booking and confirming appointments, giving patients their visit summaries, and sending reminders.');
    await page.waitForTimeout(400);
    await page.clock.fastForward(1000);
    await tab('Conclusion').click();
    await page.getByText(/Changed since version 1/).first().waitFor();
    await page.getByRole('button', { name: 'Approve version 2' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Approve', exact: true }).click();
    await page.getByText(/Version 2 approved on/).waitFor();
    assert.equal(await page.locator('table.tbl tbody tr').count(), 2);
  });

  await step('the interface switches to French', async () => {
    await page.getByRole('button', { name: 'Passer au français' }).click();
    await page.getByRole('tab', { name: /^Exigences/ }).click();
    assert.match(await page.locator('#main').innerText(), /Sans objet après le tri préliminaire/);
    assert.match(await page.locator('#main').innerText(), /Le responsable de la protection des renseignements personnels a-t-il été consulté/);
    assert.equal(await page.locator('html').getAttribute('lang'), 'fr');
    await clean('french');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('10-requirements-fr');
    await page.getByRole('tab', { name: /^Renseignements/ }).click();
    await page.locator('#d-element').fill('');
    await page.getByRole('button', { name: 'Ajouter le renseignement' }).click();
    await page.locator('.toast.error', { hasText: 'Nommez le renseignement.' }).waitFor();
    await page.getByRole('button', { name: 'Switch to English' }).click();
  });

  await step('verify accepts the exported assessment and record and rejects edits', async () => {
    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    const rec = JSON.parse(fs.readFileSync(recordFile, 'utf8'));
    await page.getByLabel('Hash recorded elsewhere (optional)').fill(rec.record.version.hash);
    await page.locator('.drop input[type=file]').setInputFiles(assessmentFile);
    await page.getByRole('heading', { name: 'All checks passed' }).waitFor();
    assert.match(await page.locator('.checks').innerText(), /Matches the hash you recorded/);
    await shot('11-verify');
    const edited = JSON.parse(fs.readFileSync(assessmentFile, 'utf8'));
    edited.conclusion.decision = 'proceed';
    const bad = path.join(out, 'assessment-edited.json');
    fs.writeFileSync(bad, JSON.stringify(edited));
    await page.locator('.drop input[type=file]').setInputFiles(bad);
    await page.getByRole('heading', { name: 'Some checks failed' }).waitFor();
    assert.match(await page.locator('.ck.bad').first().innerText(), /Content matches the last approved version/);
    await page.getByLabel('Hash recorded elsewhere (optional)').fill('');
    await page.locator('.drop input[type=file]').setInputFiles(recordFile);
    await page.getByRole('heading', { name: 'The approval record matches its hash' }).waitFor();
  });

  await step('the assessment survives a reload and the light theme is remembered', async () => {
    await page.reload();
    await page.getByRole('heading', { name: 'Assessments on this device' }).waitFor();
    assert.match(await page.locator('table.tbl tbody tr').innerText(), /Patient portal[\s\S]*Approved/);
    await shot('01-home');
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await page.locator('table.tbl tbody tr').getByRole('button', { name: 'Open', exact: true }).click();
    await page.getByRole('tab', { name: /^Report/ }).waitFor();
    assert.equal(await page.getByRole('tab', { name: /^Report/ }).getAttribute('aria-selected'), 'true');
    await tab('Risks').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('12-risks-light');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.getByRole('heading', { name: 'Assessments on this device' }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('13-phone-home');
    await page.setViewportSize(viewport);
  });

  await context.close();
}

console.log('Independent flows');
{
  const context = await browser.newContext(Object.assign({}, ctxOpts, { viewport: { width: 1360, height: 860 } }));
  page = await context.newPage();
  watch(page, 'B');
  await page.goto(url);

  await step('hostile text is shown as text and never runs', async () => {
    const evil = '<img src=x onerror="window.__pwned=1"><script>window.__pwned=2</script>';
    await page.locator('#new-name').fill(evil);
    await page.getByRole('button', { name: 'Create assessment' }).click();
    await page.getByLabel('Description', { exact: true }).fill(evil);
    await tab('Data').click();
    await page.locator('#d-element').fill(evil);
    await page.getByRole('button', { name: 'Add information' }).click();
    await tab('Risks').click();
    await page.locator('#r-title').fill(evil);
    await page.getByRole('button', { name: 'Add risk' }).click();
    await tab('Report').click();
    const doc = await page.locator('#report-frame').getAttribute('srcdoc');
    assert.equal(doc.includes('<img src=x'), false);
    assert.ok(doc.includes('&lt;img src=x'));
    assert.equal(await page.evaluate(() => window.__pwned), undefined);
    assert.equal(await page.locator('#main img, #main script').count(), 0);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Risks (.csv)' }).click()]);
    const p = path.join(out, 'hostile-risks.csv');
    await dl.saveAs(p);
    assert.ok(fs.readFileSync(p, 'utf8').includes('<img src=x'));
  });

  await step('framework import accepts a valid pack and refuses a bad one', async () => {
    await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
    const base = JSON.parse(fs.readFileSync(path.join(root, 'frameworks', 'pipeda.json'), 'utf8'));
    const ok = Object.assign({}, base, { id: 'bc-pipa', title: { en: 'BC PIPA (test pack)', fr: 'LPRP de la C.-B. (cadre test)' } });
    fs.writeFileSync(path.join(out, 'pack-ok.json'), JSON.stringify(ok));
    fs.writeFileSync(path.join(out, 'pack-bad.json'), '{"__proto__":{"x":1},"schema":"piano.framework/1","id":"Bad Id"}');
    fs.writeFileSync(path.join(out, 'pack-notjson.json'), 'nope');
    const picker = page.locator('.sub-row input[type=file]');
    await picker.setInputFiles(path.join(out, 'pack-bad.json'));
    await page.locator('dialog[open]').getByText('That framework file has problems').waitFor();
    await page.locator('dialog[open]').getByRole('button', { name: 'Close' }).click();
    await picker.setInputFiles(path.join(out, 'pack-notjson.json'));
    await page.locator('.toast.error', { hasText: 'not valid JSON' }).waitFor();
    await picker.setInputFiles(path.join(out, 'pack-ok.json'));
    await page.locator('.pack', { hasText: 'BC PIPA (test pack)' }).waitFor();
    assert.equal(await page.locator('.pack').count(), 5);
    assert.match(await page.locator('.pack', { hasText: 'BC PIPA' }).innerText(), /Custom pack/);
    for (const id of ['law25-systems', 'law25-transfers', 'pipeda', 'phipa']) await page.locator('#pick-' + id).uncheck();
    await page.locator('#new-name').fill('Custom only');
    await page.getByRole('button', { name: 'Create assessment' }).click();
    assert.equal(await page.locator('#frameworks .fwrow').count(), 1);
    assert.match(await page.locator('#frameworks').innerText(), /BC PIPA \(test pack\)[\s\S]*Custom pack/);
  });

  await step('frameworks can be added and removed on the Project tab', async () => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    assert.equal(await page.locator('#frameworks .fwrow').count(), 2);
    await page.locator('#frameworks .fwrow').nth(1).getByRole('button', { name: /^Remove/ }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Remove', exact: true }).click();
    assert.equal(await page.locator('#frameworks .fwrow').count(), 1);
    await tab('Transfers').click();
    await page.getByRole('button', { name: 'Add that framework' }).click();
    await page.getByLabel('Recipient', { exact: true }).waitFor();
  });

  await step('an assessment can be exported, deleted and imported back', async () => {
    await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
    const rows = page.locator('table.tbl tbody tr');
    const before = await rows.count();
    const row = rows.filter({ hasText: 'Custom only' });
    const [dl] = await Promise.all([page.waitForEvent('download'), row.getByRole('button', { name: /^Download/ }).click()]);
    const file = path.join(out, 'custom.assessment.json');
    await dl.saveAs(file);
    await row.getByRole('button', { name: /^Delete/ }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Delete' }).click();
    await page.waitForFunction((n) => document.querySelectorAll('table.tbl tbody tr').length === n, before - 1);
    await page.locator('section.card', { hasText: 'Assessments on this device' }).locator('input[type=file]').setInputFiles(file);
    await tab('Project').waitFor();
    assert.equal(await page.getByLabel('Project name').inputValue(), 'Custom only');
  });

  await step('a second tab changing the same assessment raises a warning', async () => {
    const id = await page.evaluate(() => JSON.parse(localStorage.getItem('piano.index'))[0].id);
    await page.evaluate((x) => window.dispatchEvent(new StorageEvent('storage', { key: 'piano.a.' + x, newValue: '{}' })), id);
    await page.locator('.toast.error', { hasText: 'another tab' }).waitFor();
  });

  await step('a second tab follows the first, and closing a tab never brings old text back', async () => {
    await tab('Project').click();
    await organization(page).fill('Typed first');
    await page.waitForTimeout(400);
    const first = page;
    page = await context.newPage();
    watch(page, 'second tab');
    await page.goto(url);
    await page.getByRole('button', { name: 'Open', exact: true }).first().click();
    await organization(page).fill('Typed second');
    await page.waitForTimeout(400);
    assert.equal(await organization(first).inputValue(), 'Typed second');
    await first.close({ runBeforeUnload: true });
    await page.waitForTimeout(500);
    assert.equal(await savedOrganization(), 'Typed second');
  });

  await step('when the browser cannot save, the work stays and a copy is offered', async () => {
    await page.evaluate(() => {
      Storage.prototype.__setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    });
    await organization(page).fill('Typed while full');
    await page.locator('.notice', { hasText: 'not saving your latest changes' }).waitFor();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.notice').getByRole('button', { name: 'Download a copy' }).click()]);
    const file = path.join(out, 'copy.assessment.json');
    await dl.saveAs(file);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).project.org, 'Typed while full');
    await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
    await page.getByRole('button', { name: 'Open', exact: true }).first().click();
    assert.equal(await organization(page).inputValue(), 'Typed while full');
    await page.evaluate(() => { Storage.prototype.setItem = Storage.prototype.__setItem; });
    await organization(page).fill('Saved again');
    await page.locator('.notice').waitFor({ state: 'hidden' });
    assert.equal(await savedOrganization(), 'Saved again');
  });

  await step('a click or a Tab key right after typing is never lost', async () => {
    // Work is saved and the bars redrawn 250 ms after the last key, here between the press and the release
    const typeAndPress = async (target) => {
      await organization(page).click();
      await page.keyboard.type('x');
      await page.waitForTimeout(100);
      const box = await target.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(260);
      await page.mouse.up();
      await page.waitForTimeout(400);
    };
    await typeAndPress(tab('Data'));
    assert.equal(await tab('Data').getAttribute('aria-selected'), 'true');
    await tab('Project').click();
    await page.getByLabel('Project name').focus();
    await page.keyboard.type('x');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    const name = await focused();
    assert.match(name, /^Switch to (dark|light) theme$/);
    await page.waitForTimeout(400);
    assert.equal(await focused(), name);
    await typeAndPress(page.locator('.brand'));
    await page.getByRole('heading', { name: 'New assessment' }).waitFor();
    await page.getByRole('button', { name: 'Open', exact: true }).first().click();
    await tab('Project').waitFor();
  });

  await step('every control has an accessible name in both languages', async () => {
    const check = () => page.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll('button, input, select, textarea, iframe')) {
        if (el.type === 'file' || el.closest('[hidden]')) continue;
        const name = el.getAttribute('aria-label') || (el.labels && el.labels.length ? 'label' : '') || el.textContent.trim() || el.getAttribute('title') || el.getAttribute('placeholder');
        if (!name) bad.push(el.outerHTML.slice(0, 140));
      }
      return bad;
    });
    for (const round of ['en', 'fr']) {
      if (round === 'fr') await page.getByRole('button', { name: 'Passer au français' }).click();
      for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
        await page.locator('[role=tab]').nth(k).click();
        assert.deepEqual(await check(), [], round + ' tab ' + k);
      }
      await page.locator('.top .btn').nth(1).click();
      assert.deepEqual(await check(), [], round + ' verify');
      await page.locator('.brand').click();
      assert.deepEqual(await check(), [], round + ' home');
      await page.locator('table.tbl tbody tr').first().locator('.btn').first().click();
      await page.locator('[role=tab]').first().waitFor();
    }
    await page.getByRole('button', { name: 'Switch to English' }).click();
  });

  await step('phone and tablet widths have no sideways scrolling', async () => {
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    for (const size of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
      await page.setViewportSize(size);
      for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
        await page.locator('[role=tab]').nth(k).click();
        assert.ok((await wide()) <= 0, 'tab ' + k + ' scrolls sideways at ' + size.width + 'px by ' + (await wide()));
      }
      await page.locator('.brand').click();
      assert.ok((await wide()) <= 0, 'home at ' + size.width);
      await page.locator('table.tbl tbody tr').first().locator('.btn').first().click();
      await page.locator('[role=tab]').first().waitFor();
    }
    await page.setViewportSize({ width: 1360, height: 860 });
  });

  await context.close();
}

await browser.close();

const unique = Array.from(new Set(problems));
if (unique.length) {
  console.log('\nProblems:\n  ' + unique.join('\n  '));
  process.exit(1);
}
console.log('\nAll ' + count + ' steps passed with no console errors, page errors or network requests.');
