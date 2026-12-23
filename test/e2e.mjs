import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { readZip } from './zip-read.mjs';
import { parseXml } from './xml-read.mjs';

const require = createRequire(import.meta.url);
const P = Object.assign({}, require('../src/core.js'), require('../src/document.js'));
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const engine = process.env.PIANO_BROWSER || 'chromium';
const only = process.env.PIANO_FLOWS ? process.env.PIANO_FLOWS.split(',') : null;
const shots = process.env.PIANO_SHOTS || '';
const out = path.join(process.env.PIANO_OUT || path.join(root, '.e2e-out'), engine + (only ? '-' + only.join('-') : ''));
const browserType = require(process.env.PIANO_PLAYWRIGHT || 'playwright-core')[engine];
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
    console.log('  FAIL  ' + name + '\n        ' + String(e && e.message).split('\n').slice(0, 10).join('\n        '));
    if (page) await page.screenshot({ path: path.join(out, 'fail-' + count + '.png') }).catch(() => {});
    problems.push(name);
    throw e;
  }
}

async function clean(label) {
  const text = await page.evaluate(() => document.body.innerText);
  const hit = text.match(/.{0,30}\b(null|undefined|NaN)\b.{0,30}|\[object/);
  assert.equal(hit, null, label + ' shows stray text: ' + (hit && hit[0]));
}

function watch(p, label) {
  p.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    // Playwright's own scripts are refused by the sandboxed print frame, and Firefox remarks on measuring it early
    if (/Blocked script execution in 'about:srcdoc'|Layout was forced before[\s\S]*about:srcdoc/.test(m.text())) return;
    problems.push(label + ' console ' + m.type() + ': ' + m.text());
  });
  p.on('pageerror', (e) => problems.push(label + ' page error: ' + e.message));
  p.on('request', (r) => {
    if (!/^(file|data|blob|about):/.test(r.url())) problems.push(label + ' network request: ' + r.url());
  });
}

const tab = (name) => page.getByRole('tab', { name: new RegExp('^' + name) });
const card = (title) => page.locator('section.card', { has: page.locator('h2', { hasText: title }) });
const button = (name) => page.getByRole('button', { name, exact: true });
const dialog = () => page.locator('dialog[open]');
const section = (id) => page.locator('#doc-' + id);
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('piano.a.' + JSON.parse(localStorage.getItem('piano.index'))[0].id)));
const settled = () => page.waitForTimeout(400);

async function save(click, name) {
  const [dl] = await Promise.all([page.waitForEvent('download'), click()]);
  const file = path.join(out, name || dl.suggestedFilename());
  await dl.saveAs(file);
  return { file, suggested: dl.suggestedFilename(), bytes: new Uint8Array(fs.readFileSync(file)) };
}

async function openHome() {
  await page.goto(url);
  await page.getByRole('heading', { name: 'New assessment' }).waitFor();
}

async function openSample() {
  await openHome();
  await button('Open the sample').click();
  await page.locator('#paper').waitFor();
}

const wordText = (bytes) => parseXml(new TextDecoder().decode(readZip(bytes)['word/document.xml']), 'document.xml');
const wordHeadings = (doc) => doc.all('w:p').filter((p) => p.all('w:pStyle').some((s) => s.attrs['w:val'] === 'Heading1')).map((p) => p.text());

const browser = await browserType.launch({ headless: true });
const viewport = { width: 1440, height: 900 };
const contextOptions = (o) => Object.assign({ viewport, acceptDownloads: true, timezoneId: 'UTC', locale: 'en-CA', colorScheme: 'dark' }, o);

const flows = {
  async assessment(context) {
    page = await context.newPage();
    watch(page, 'assessment');
    await page.clock.install({ time: new Date('2026-12-23T14:00:00Z') });
    let assessmentFile = '';
    let recordFile = '';

    await step('home lists the four frameworks and loads cleanly', async () => {
      await openHome();
      assert.equal(await page.title(), 'PIAno');
      assert.equal(await page.locator('.pack').count(), 4);
      assert.equal(await page.locator('.pack input:checked').count(), 4);
      assert.equal(await page.locator('meta[http-equiv="Content-Security-Policy"]').count(), 1);
      await clean('home');
    });

    await step('an assessment needs a name, then opens on the Project tab', async () => {
      await button('Create assessment').click();
      await page.locator('.toast.error', { hasText: 'Name the project first' }).waitFor();
      await page.locator('#new-name').fill('Loyalty app');
      await page.locator('#new-name').press('Enter');
      await tab('Project').waitFor();
      assert.equal(await page.locator('#p-name').inputValue(), 'Loyalty app');
      assert.equal(await tab('Project').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#frameworks .fwrow').count(), 4);
      assert.equal(await page.locator('.tab .i').count(), 0, 'nothing is marked complete yet');
    });

    await step('the project details can be filled in, and Next leads to screening', async () => {
      await page.getByLabel('Organization', { exact: true }).fill('Harbourline Outfitters');
      await page.getByLabel('Project owner', { exact: true }).fill('Avery Chen');
      await page.getByLabel('Privacy officer', { exact: true }).fill('Nadia Roy');
      await page.getByLabel('Planned launch').fill('2027-03-01');
      await page.getByLabel('Description', { exact: true }).click();
      await page.keyboard.type('A mobile app that replaces the plastic loyalty card.');
      await page.getByLabel('Purposes', { exact: true }).click();
      await page.keyboard.type('Running the points program and sending offers.');
      await clean('project');
      await button('Next: Screening').click();
      assert.equal(await tab('Screening').getAttribute('aria-selected'), 'true');
      assert.match(await tab('Project').innerText(), /complete/);
      const a = await stored();
      assert.deepEqual([a.project.description, a.project.purpose], ['A mobile app that replaces the plastic loyalty card.', 'Running the points program and sending offers.']);
    });

    await step('screening decides which frameworks apply', async () => {
      const answers = [['Quebec Law 25: new or changed systems', ['Yes', 'Yes', 'Yes'], /Applies/], ['Quebec Law 25: communications outside Quebec', ['Yes', 'Not sure'], /Applies/], ['Ontario PHIPA: personal health information', ['No', 'No'], /Does not apply/], ['PIPEDA: federal private sector', ['Yes', 'No'], /Applies/]];
      for (const [title, picks, result] of answers) {
        for (let i = 0; i < picks.length; i++) await card(title).locator('.req').nth(i).getByRole('button', { name: picks[i], exact: true }).click();
        assert.match(await card(title).locator('.card-head').innerText(), result);
      }
      assert.match(await tab('Screening').innerText(), /complete/);
      await clean('screening');
    });

    await step('common information is picked from a list, and every cell can be edited', async () => {
      await tab('Data').click();
      await page.getByLabel('People concerned (approximate number)').fill('120000');
      await page.getByLabel('Medium', { exact: true }).selectOption('electronic');
      await page.getByLabel('Where the information is kept and who has it').fill('Hosted database in Montreal, backups in Virginia.');
      await button('Choose from a list').click();
      assert.equal(await page.locator('#pick-add').isDisabled(), true);
      await dialog().getByLabel('Search').fill('EMAIL');
      assert.equal(await dialog().locator('.pick:visible').count(), 1);
      await dialog().getByText('Email address').click();
      await dialog().getByLabel('Search').fill('location');
      await dialog().getByText('Precise location').click();
      await dialog().getByLabel('Search').fill('zzz');
      await dialog().getByText('Nothing matches.').waitFor();
      await button('Add 2').click();
      const rows = page.locator('#inventory tbody tr');
      assert.equal(await rows.count(), 2);
      assert.match(await page.locator('#data-count').innerText(), /Listed: 2, sensitive: 1/);
      await page.locator('#d-element').fill('Purchase history');
      await page.getByLabel('Category', { exact: true }).selectOption('financial');
      await page.locator('#d-element').press('Enter');
      assert.equal(await rows.count(), 3);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'd-element');
      await page.getByLabel('Purposes, Purchase history').fill('Calculate points');
      await page.getByLabel('Retention, Purchase history').fill('24 months after the last activity on the account');
      await page.getByLabel('Information, Purchase history').fill('');
      await page.getByLabel('Information, Purchase history').blur();
      assert.equal(await page.getByLabel('Information, Purchase history').inputValue(), 'Purchase history', 'a name cannot be left empty');
      await page.getByLabel('Information, Purchase history').fill('Purchases');
      await settled();
      const item = (await stored()).data[2];
      assert.deepEqual([item.element, item.category, item.purpose], ['Purchases', 'financial', 'Calculate points']);
      await button('Choose from a list').click();
      assert.equal(await dialog().locator('.pick.is-listed').count(), 2);
      await button('Cancel').click();
      await clean('data');
    });

    await step('a removed row can be put back', async () => {
      const rows = page.locator('#inventory tbody tr');
      await button('Remove Email address').click();
      assert.equal(await rows.count(), 2);
      await page.locator('.toast', { hasText: 'Removed Email address' }).getByRole('button', { name: 'Undo' }).click();
      assert.equal(await rows.count(), 3);
      assert.equal(await rows.first().locator('textarea').first().inputValue(), 'Email address');
    });

    await step('questions can be filtered, and Next unanswered finds the open one', async () => {
      await tab('Requirements').click();
      const reqs = page.locator('#main .req');
      const n = await reqs.count();
      assert.equal(n, 21 + 8 + 12);
      assert.match(await page.locator('#main').innerText(), /Not applicable after screening: Ontario PHIPA/);
      for (let k = 0; k < n; k++) {
        if (k === 30) continue;
        const pick = k % 9 === 4 ? 'No' : k % 6 === 2 ? 'Partly' : k % 11 === 7 ? 'N.A.' : 'Yes';
        await reqs.nth(k).getByRole('button', { name: pick, exact: true }).click();
        if (pick === 'Partly') await reqs.nth(k).locator('textarea').fill('Planned before launch');
        if (pick === 'No') await reqs.nth(k).getByRole('button', { name: 'Add as a risk' }).click();
      }
      assert.match(await tab('Requirements').innerText(), /40\/41/);
      const openId = await reqs.nth(30).getAttribute('id');
      await page.locator('#filter-open').click();
      assert.equal(await reqs.count(), 1);
      await page.locator('#filter-gaps').click();
      assert.ok(await reqs.count() > 5);
      await button('Next unanswered').click();
      assert.equal(await page.evaluate(() => document.activeElement.closest('.req').id), openId);
      await page.keyboard.press('Space');
      assert.match(await tab('Requirements').innerText(), /41\/41/);
      assert.equal(await page.locator('#next-open').isDisabled(), true);
      await clean('requirements');
    });

    await step('transfers record each destination, and every field stays editable', async () => {
      await tab('Transfers').click();
      for (const [rec, dest] of [['Cedarline', 'United States'], ['Atlas Mailing', 'Ontario']]) {
        await page.getByLabel('Recipient', { exact: true }).fill(rec);
        await page.getByLabel('Destination (country or province)', { exact: true }).fill(dest);
        await button('Add destination').click();
      }
      const cards = page.locator('#main article.card');
      assert.equal(await cards.count(), 2);
      const first = cards.nth(0);
      await first.getByLabel('Recipient, t1').fill('Cedarline Cloud');
      assert.equal(await first.locator('h3').textContent(), 'Cedarline Cloud, United States');
      await first.getByLabel('Purposes', { exact: true }).fill('Backups');
      await first.getByLabel('Sensitivity', { exact: true }).selectOption('high');
      await first.getByLabel('Protection measures, including contractual ones').fill('- Encryption at rest\n- Breach notice within 24 hours');
      await first.getByLabel('Legal framework at the destination').fill('United States law can compel access.');
      await first.getByLabel('Written agreement in place').check();
      await first.getByRole('button', { name: 'Adequate', exact: true }).click();
      await clean('transfers');
    });

    await step('common risks come with measures, and ratings fill the matrix', async () => {
      await tab('Risks').click();
      const cards = page.locator('#main article.risk');
      const n = await cards.count();
      assert.ok(n >= 4, String(n));
      for (let k = 0; k < n; k++) {
        const id = 'r' + (k + 1);
        await page.getByLabel('Likelihood, ' + id, { exact: true }).selectOption(String(1 + ((k + 1) % 3)));
        await page.getByLabel('Impact, ' + id, { exact: true }).selectOption(String(1 + (k % 3)));
        await page.getByLabel('After measures, Likelihood, ' + id).selectOption('1');
        await page.getByLabel('After measures, Impact, ' + id).selectOption(String(1 + (k % 2)));
      }
      await page.locator('#pick-risks').click();
      await dialog().getByText('An account is taken over with a stolen password.').click();
      await button('Add 1').click();
      assert.equal(await cards.count(), n + 1);
      assert.match(await cards.nth(n).getByLabel(/^Measures/).inputValue(), /^- Multi-factor authentication/);
      await page.getByLabel('Likelihood, r' + (n + 1), { exact: true }).selectOption('3');
      await page.getByLabel('Impact, r' + (n + 1), { exact: true }).selectOption('3');
      const counted = await page.locator('#matrix .matrix-wrap').first().locator('.mx-cell').evaluateAll((els) => els.reduce((s, e) => s + (Number(e.textContent) || 0), 0));
      assert.equal(counted, n + 1);
      await clean('risks');
    });

    await step('the list before approval opens whatever is missing', async () => {
      await tab('Conclusion').click();
      const missing = page.locator('#ready .todo button');
      assert.deepEqual(await missing.allInnerTexts(), ['Every destination outside Quebec has a conclusion', 'Every high remaining risk has an owner', 'A decision is chosen', 'The privacy officer is named for approval']);
      await missing.nth(0).click();
      assert.equal(await page.evaluate(() => document.activeElement.closest('article').id), 'transfer-t2');
      await page.locator('#transfer-t2').getByRole('button', { name: 'Adequate', exact: true }).click();
      await tab('Conclusion').click();
      await missing.nth(0).click();
      const owner = await page.evaluate(() => document.activeElement.id);
      assert.match(owner, /^owner-r\d+$/);
      await page.keyboard.type('Avery Chen');
      await tab('Conclusion').click();
      await missing.nth(0).click();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
      assert.equal(await button('Proceed with conditions').getAttribute('aria-pressed'), 'true');
      assert.equal(await missing.count(), 1, 'the list follows the decision');
    });

    await step('the conclusion is approved as version 1', async () => {
      await page.getByLabel('Summary and recommendation').fill('The app can go ahead once the conditions are met.');
      await page.getByLabel('Conditions', { exact: true }).fill('Close every Partly item before launch.');
      await page.getByLabel('Next review').fill('2027-12-23');
      await button('Use Nadia Roy').click();
      assert.equal(await page.getByLabel('Privacy officer, Date').inputValue(), '2026-12-23');
      assert.equal(await page.locator('#ready .todo').count(), 0);
      await button('Approve version 1').click();
      await dialog().getByRole('button', { name: 'Approve', exact: true }).click();
      await page.getByText(/Version 1 approved on 2026-12-23/).waitFor();
      assert.match(await page.locator('.ex').innerText(), /Approved/);
      assert.equal(await button('Approve version 2').isDisabled(), true);
      await clean('conclusion');
    });

    await step('the document previews in both languages and exports a verifiable bundle', async () => {
      await button('Next: Document').click();
      assert.match(await page.locator('#paper').innerText(), /Approved, version 1, 2026-12-23/);
      await page.locator('#report-lang').selectOption('fr');
      const paper = await page.locator('#paper').innerText();
      for (const text of ['Approuvée, version 1', 'Finalités', 'Loi 25 (Québec)']) assert.ok(paper.includes(text), text);
      assert.match(await page.locator('.ex').innerText(), /Approved/, 'the report language does not reopen the approval');
      const zip = await save(() => button('Bundle (.zip)').click());
      const files = readZip(zip.bytes);
      const names = Object.keys(files).map((k) => k.split('/').pop()).sort();
      assert.deepEqual(names, ['VERIFY.txt', 'assessment.json', 'data-inventory.csv', 'record.json', 'registers.xlsx', 'report.docx', 'report.html', 'report.md', 'risks.csv']);
      const text = (name) => new TextDecoder().decode(files['loyalty-app-pia/' + name]);
      const a = JSON.parse(text('assessment.json'));
      const r = P.sanitizeAssessment(a);
      assert.equal(r.ok, true, r.errors.join());
      assert.equal(P.verifyAssessment(r.assessment).ok, true);
      assert.ok(text('report.html').includes('Approuvée'));
      const rec = JSON.parse(text('record.json'));
      assert.equal(P.sha256Hex(P.canonical(rec.record)), rec.sha256);
      assessmentFile = path.join(out, 'assessment.json');
      fs.writeFileSync(assessmentFile, JSON.stringify(a, null, 2));
      recordFile = path.join(out, 'record.json');
      fs.writeFileSync(recordFile, JSON.stringify(rec, null, 2));
      await page.locator('#report-lang').selectOption('en');
    });

    await step('a change after approval shows until version 2 is approved', async () => {
      await tab('Project').click();
      await page.getByLabel('Purposes', { exact: true }).fill('Running the points program, sending offers and answering questions.');
      await settled();
      await page.clock.fastForward(1000);
      await tab('Conclusion').click();
      await page.getByText(/Changed since version 1/).first().waitFor();
      await button('Approve version 2').click();
      await dialog().getByRole('button', { name: 'Approve', exact: true }).click();
      await page.getByText(/Version 2 approved on/).waitFor();
      assert.equal(await page.locator('table.tbl tbody tr').count(), 2);
    });

    await step('a change made on the Conclusion tab can be approved right there', async () => {
      assert.equal(await button('Approve version 3').isDisabled(), true);
      await button('Proceed').click();
      await page.locator('#approval', { hasText: 'Changed since version 2' }).waitFor();
      assert.equal(await button('Approve version 3').isDisabled(), false);
      await page.locator('#approver-privacy').fill('');
      await page.locator('#ready .todo', { hasText: 'The privacy officer is named' }).waitFor();
      await button('Use Nadia Roy').click();
      await button('Proceed with conditions').click();
      await page.locator('#approval', { hasText: 'Version 2 approved' }).waitFor();
      assert.equal(await button('Approve version 3').isDisabled(), true, 'going back to what was approved needs no new approval');
    });

    await step('the interface switches to French', async () => {
      await page.getByRole('button', { name: 'Passer au français' }).click();
      await tab('Exigences').click();
      assert.match(await page.locator('#main').innerText(), /Sans objet après le tri préliminaire/);
      assert.match(await page.locator('#main').innerText(), /Le responsable de la protection des renseignements personnels a-t-il été consulté/);
      assert.equal(await page.locator('html').getAttribute('lang'), 'fr');
      await clean('french');
      await tab('Renseignements').click();
      await page.locator('#d-element').fill('');
      await button('Ajouter le renseignement').click();
      await page.locator('.toast.error', { hasText: 'Nommez le renseignement.' }).waitFor();
      await page.getByRole('button', { name: 'Switch to English' }).click();
    });

    await step('verify accepts the exported assessment and record and rejects edits', async () => {
      await button('Verify').click();
      const rec = JSON.parse(fs.readFileSync(recordFile, 'utf8'));
      const picker = page.locator('.drop input[type=file]');
      await page.getByLabel('Hash recorded elsewhere (optional)').fill(rec.record.version.hash);
      await picker.setInputFiles(assessmentFile);
      await page.getByRole('heading', { name: 'All checks passed' }).waitFor();
      assert.match(await page.locator('.checks').innerText(), /Matches the hash you recorded/);
      const edited = JSON.parse(fs.readFileSync(assessmentFile, 'utf8'));
      edited.conclusion.decision = 'proceed';
      const bad = path.join(out, 'assessment-edited.json');
      fs.writeFileSync(bad, JSON.stringify(edited));
      await picker.setInputFiles(bad);
      await page.getByRole('heading', { name: 'Some checks failed' }).waitFor();
      assert.match(await page.locator('.ck.bad').first().innerText(), /Content matches the last approved version/);
      await page.getByLabel('Hash recorded elsewhere (optional)').fill('');
      await picker.setInputFiles(recordFile);
      await page.getByRole('heading', { name: 'The approval record matches its hash' }).waitFor();
    });

    await step('the assessment survives a reload and the light theme is remembered', async () => {
      await page.reload();
      await page.getByRole('heading', { name: 'Assessments on this device' }).waitFor();
      assert.match(await page.locator('table.tbl tbody tr').innerText(), /Loyalty app[\s\S]*Approved/);
      await button('Switch to light theme').click();
      await button('Open').click();
      await tab('Document').waitFor();
      assert.equal(await tab('Document').getAttribute('aria-selected'), 'true', 'an approved assessment opens on its document');
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    });
  },

  async builder(context) {
    page = await context.newPage();
    watch(page, 'builder');

    await step('the sample opens as a finished document', async () => {
      await openSample();
      const text = await page.locator('#paper').innerText();
      for (const x of ['Harbourline Outfitters', 'Approved, version 1', 'r1, r3', 'stolen passwords']) assert.ok(text.includes(x), x);
      assert.equal(await page.locator('.outline-row').count(), 16);
      assert.equal(await page.locator('.paper-section').count(), 15);
      await clean('builder');
    });

    await step('text is edited on the page and formatted from the toolbar', async () => {
      const editor = page.locator('#text-summary');
      assert.equal(await page.locator('#format-bar button').first().isDisabled(), true);
      await editor.click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('Go ahead with care');
      await page.keyboard.press('Shift+Home');
      await button('Bold').click();
      assert.equal(await button('Bold').getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('End');
      await button('Bold').click();
      await page.keyboard.press('Enter');
      await page.keyboard.type('First');
      await button('Bulleted list').click();
      await page.keyboard.press('Enter');
      await page.keyboard.type('Second');
      await settled();
      assert.equal((await stored()).conclusion.summary, '**Go ahead with care**\n\n- First\n- Second');
      await page.locator('#doc-project h3').first().click();
      await page.locator('.ex', { hasText: 'Changed since approval' }).waitFor();
      await page.locator('#doc-cover', { hasText: 'Changed since version 1 was approved' }).waitFor();
      assert.equal(await editor.locator('li').count(), 2);
      assert.equal(await editor.locator('strong').innerText(), 'Go ahead with care');
    });

    await step('lists can be undone, redone and switched off', async () => {
      const editor = page.locator('#text-summary');
      const summary = async () => { await settled(); return (await stored()).conclusion.summary; };
      await editor.locator('li').last().click();
      await page.keyboard.press('ControlOrMeta+a');
      await button('Numbered list').click();
      assert.equal(await summary(), '1. **Go ahead with care**\n2. First\n3. Second');
      assert.equal(await button('Numbered list').getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('ControlOrMeta+z');
      assert.equal(await summary(), '**Go ahead with care**\n\n- First\n- Second');
      await page.keyboard.press('ControlOrMeta+Shift+z');
      assert.equal(await summary(), '1. **Go ahead with care**\n2. First\n3. Second');
      await page.keyboard.press('ControlOrMeta+z');
      await editor.locator('li').first().click();
      await button('Bulleted list').click();
      assert.equal(await summary(), '**Go ahead with care**\n\nFirst\n\n- Second');
      await page.keyboard.press('ControlOrMeta+z');
      assert.equal(await summary(), '**Go ahead with care**\n\n- First\n- Second');
    });

    await step('a list typed by hand becomes a real list, and keyboard shortcuts work', async () => {
      const editor = page.locator('#text-conditions');
      await editor.click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('1. Sign the amendment');
      await page.locator('#doc-project h3').first().click();
      await editor.locator('ol li', { hasText: /^Sign the amendment$/ }).waitFor();
      await editor.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Heading');
      await page.keyboard.press('Control+Alt+Digit3');
      await settled();
      assert.equal((await stored()).conclusion.conditions, '1. Sign the amendment\n\n### Heading');
    });

    await step('pasting from Word or a web page keeps lists and bold, and nothing else', async () => {
      const paste = (id, html, plain) => page.evaluate(([target, h, p]) => {
        const el = document.getElementById(target);
        el.focus();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        const data = new DataTransfer();
        if (h) data.setData('text/html', h);
        data.setData('text/plain', p || '');
        const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
        // Firefox builds an empty clipboard for a synthetic event
        if (!event.clipboardData || !event.clipboardData.getData('text/plain')) Object.defineProperty(event, 'clipboardData', { value: data });
        el.dispatchEvent(event);
      }, [id, html, plain]);
      const word = '<html><head><style>p{color:red}</style></head><body><p class=MsoNormal>From <b>Word</b><script>window.__pwned=1</script></p>' +
        '<p class=MsoListParagraph style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">1.<span>&nbsp;&nbsp;</span></span>one</p>' +
        '<p class=MsoListParagraph style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">2.<span>&nbsp;&nbsp;</span></span>two <img src=x onerror="window.__pwned=2"></p></body></html>';
      await page.locator('#text-purpose').fill('');
      await paste('text-purpose', word, 'From Word one two');
      await settled();
      assert.equal((await stored()).project.purpose, 'From **Word**\n\n1. one\n2. two');
      await page.keyboard.type(' more');
      await settled();
      assert.equal((await stored()).project.purpose, 'From **Word**\n\n1. one\n2. two more', 'the caret stays after what was pasted');
      await page.locator('#text-purpose').fill('');
      await paste('text-purpose', '<b style="font-weight:normal"><p><span style="font-weight:700">Bold</span> text</p><ul><li>a<ul><li>nested</li></ul></li></ul></b>', 'x');
      await settled();
      assert.equal((await stored()).project.purpose, '**Bold** text\n\n- a\n- nested');
      await page.locator('#text-purpose').fill('');
      await paste('text-purpose', '<table><tr><th><p>Role</p></th><th><p>Name</p></th></tr><tr><td><p>Owner</p></td><td><p>Avery</p></td></tr></table>', 'x');
      await settled();
      assert.equal((await stored()).project.purpose, 'Role | Name\n\nOwner | Avery', 'a table keeps one line per row');
      await page.locator('#text-purpose').fill('');
      await paste('text-purpose', '', 'line one\nline two');
      await settled();
      assert.equal((await stored()).project.purpose, 'line one\nline two');
      assert.equal(await page.evaluate(() => window.__pwned), undefined);
      assert.equal(await page.locator('#paper img, #paper script, #paper style').count(), 0);
    });

    await step('going to another window and back keeps the place in the text', async () => {
      const at = await page.evaluate(() => {
        const el = document.getElementById('text-summary');
        el.focus();
        const text = el.querySelector('strong').firstChild;
        getSelection().collapse(text, 3);
        document.hasFocus = () => false;
        el.dispatchEvent(new FocusEvent('blur'));
        delete document.hasFocus;
        return [getSelection().anchorNode === text, getSelection().anchorOffset, document.getElementById('format-bar').firstChild.disabled];
      });
      assert.deepEqual(at, [true, 3, false]);
    });

    await step('headings are renamed everywhere, and clearing one brings the original back', async () => {
      const heading = page.getByLabel('Heading of Risks');
      await heading.fill('Key risks');
      assert.equal(await page.locator('.outline-row[data-id=risks] .outline-name').innerText(), 'Key risks');
      assert.equal(await page.locator('.paper-toc [data-title=risks]').innerText(), 'Key risks');
      await heading.press('Enter');
      await settled();
      assert.equal((await stored()).document.headings.risks, 'Key risks');
      await heading.fill('');
      await heading.blur();
      await settled();
      assert.equal(await heading.inputValue(), 'Risks');
      assert.equal((await stored()).document.headings.risks, undefined);
      await heading.fill('Key risks');
      await heading.blur();
    });

    await step('sections move by button and by dragging, and can be hidden', async () => {
      const order = () => page.locator('.outline-row').evaluateAll((els) => els.map((e) => e.dataset.id));
      const before = await order();
      const row = page.locator('.outline-row[data-id=risks]');
      await row.hover();
      await button('Move Key risks up').click();
      assert.equal((await order()).indexOf('risks'), before.indexOf('risks') - 1);
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Move Key risks up', 'focus stays on the button');
      await page.locator('.outline-row[data-id=decision]').dragTo(page.locator('.outline-row[data-id=summary]'), { targetPosition: { x: 60, y: 4 } });
      assert.equal((await order())[0], 'decision');
      assert.equal(await page.locator('.paper-section').first().getAttribute('data-id'), 'decision');
      await page.getByLabel('Include Data inventory').uncheck();
      assert.equal(await section('data').count(), 0);
      assert.match(await page.locator('#doc-closing').innerText(), /Left out of this document: Data inventory/);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'on-data');
    });

    await step('new sections and notes are added where they belong, and removal can be undone', async () => {
      await button('Add a section').click();
      await dialog().getByRole('button', { name: 'How the information flows' }).click();
      const id = await page.evaluate(() => document.activeElement.closest('.paper-section').dataset.id);
      assert.equal(await page.locator('#head-' + id).inputValue(), 'How the information flows');
      await page.keyboard.type('From the app to the loyalty database.');
      await button('Add a section').click();
      await dialog().getByRole('button', { name: 'Blank section' }).click();
      await page.keyboard.type('Glossary');
      await settled();
      assert.deepEqual((await stored()).document.sections.map((s) => s.title), ['People consulted', 'How the information flows', 'Glossary']);
      await section('risks').getByRole('button', { name: 'Add text to Key risks' }).click();
      await page.keyboard.type('Rated in December.');
      await settled();
      assert.equal((await stored()).document.notes.risks, 'Rated in December.');
      await page.locator('.outline-row', { hasText: 'Glossary' }).hover();
      await button('Remove Glossary').click();
      assert.equal(await page.locator('.outline-row', { hasText: 'Glossary' }).count(), 0);
      await page.locator('.toast', { hasText: 'Removed Glossary' }).getByRole('button', { name: 'Undo' }).click();
      assert.equal(await page.locator('.outline-row', { hasText: 'Glossary' }).count(), 1);
    });

    await step('page setup changes the page: length, answers, cover, numbers, colour, logo', async () => {
      await page.locator('#set-answers').selectOption('gaps');
      assert.match(await section('requirements').innerText(), /Only the requirements answered Partly or No/);
      await page.locator('#set-numbered').uncheck();
      assert.equal(await page.locator('.paper-number').count(), 0);
      await page.locator('#set-contents').uncheck();
      assert.equal(await page.locator('.paper-toc').count(), 0);
      await page.locator('#set-landscape').check();
      await page.locator('#set-page').selectOption('a4');
      await page.locator('#set-accent').fill('#1f4e79');
      assert.equal(await page.locator('#paper').evaluate((el) => getComputedStyle(el.querySelector('.head-in.h1')).color), 'rgb(31, 78, 121)');
      const logo = path.join(out, 'logo.svg');
      fs.writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"><rect width="400" height="100" fill="#1f4e79"/><script>window.__pwned=3</script></svg>');
      await page.locator('.setup input[type=file]').setInputFiles(logo);
      await page.locator('.paper-logo').waitFor();
      assert.match(await page.locator('.paper-logo').getAttribute('src'), /^data:image\/png;base64,/);
      const bad = path.join(out, 'logo.png');
      fs.writeFileSync(bad, 'not an image');
      await page.locator('.setup input[type=file]').setInputFiles(bad);
      await page.locator('.toast.error', { hasText: 'cannot read that image' }).waitFor();
      assert.equal(await page.evaluate(() => window.__pwned), undefined);
    });

    await step('the word file matches the page', async () => {
      const word = await save(() => button('Word document (.docx)').click());
      assert.equal(word.suggested, 'loyalty-app-sample-pia-en.docx');
      const doc = wordText(word.bytes);
      const onPage = await page.locator('.paper-section .head-in').evaluateAll((els) => els.map((e) => e.value));
      assert.deepEqual(wordHeadings(doc), onPage);
      const text = doc.text();
      for (const x of ['Go ahead with care', 'Rated in December.', 'From the app to the loyalty database.', 'Left out of this document: Data inventory']) assert.ok(text.includes(x), x);
      assert.ok(Object.keys(readZip(word.bytes)).includes('word/media/logo.png'));
      const book = await save(() => button('Excel workbook (.xlsx)').click());
      assert.ok(Object.keys(readZip(book.bytes)).includes('xl/worksheets/sheet5.xml'));
    });

    await step('printing uses a frame that cannot run scripts', async () => {
      await page.evaluate(() => {
        const own = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
        Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { configurable: true, get() { const w = own.get.call(this); return { focus() {}, print: () => { window.__printed = (window.__printed || 0) + 1; }, document: w && w.document }; } });
      });
      await button('Print or save as PDF').click();
      await page.waitForFunction(() => window.__printed === 1);
      const frame = page.locator('#print-frame');
      assert.equal(await frame.getAttribute('sandbox'), 'allow-same-origin allow-modals');
      assert.ok((await frame.getAttribute('srcdoc')).includes('Go ahead with care'));
      await page.keyboard.press('ControlOrMeta+p');
      await page.waitForFunction(() => window.__printed === 2);
      assert.equal(await page.locator('#print-frame').count(), 1);
    });

    await step('the short layout and saved defaults carry over to a new assessment', async () => {
      await button('Short').click();
      assert.equal(await button('Short').getAttribute('aria-pressed'), 'true');
      await button('Use for new assessments').click();
      await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      await page.locator('#new-name').fill('Second project');
      await page.locator('#new-name').press('Enter');
      await tab('Document').click();
      assert.equal(await button('Short').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.paper-logo').count(), 1);
      assert.equal(await page.locator('#cover-title').inputValue(), 'Second project');
      assert.match(await page.locator('#doc-cover').innerText(), /Harbourline Outfitters/);
      assert.match(await page.locator('#paper').innerText(), /Draft, not approved/);
      await clean('draft document');
      await button('Stop using it').click();
      assert.equal(await page.evaluate(() => localStorage.getItem('piano.defaults')), null);
    });

    // Playwright's WebKit has no printing. Firefox holds the page until its print dialog is closed, so this comes last, in a tab of its own.
    if (engine === 'webkit') return;
    await step('the browser prints the report and not the page around it', async () => {
      page = await context.newPage();
      watch(page, 'print');
      await openSample();
      await page.evaluate(() => {
        window.__prints = [];
        window.addEventListener('beforeprint', () => window.__prints.push('the app page'));
        new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((x) => {
          if (x.id === 'print-frame') x.addEventListener('load', () => x.contentWindow.addEventListener('beforeprint', () => window.__prints.push(x.contentDocument.title)), { capture: true, once: true });
        }))).observe(document.body, { childList: true });
      });
      await button('Print or save as PDF').click();
      const prints = () => page.evaluate(() => window.__prints);
      for (let i = 0; i < 50 && !(await prints()).length; i++) await page.waitForTimeout(100);
      assert.deepEqual(await prints(), ['Loyalty app (sample) - Privacy impact assessment']);
    });
  },

  async safety(context) {
    page = await context.newPage();
    watch(page, 'safety');

    await step('hostile text is shown as text and never runs', async () => {
      await openHome();
      const evil = '<img src=x onerror="window.__pwned=1"><script>window.__pwned=2</script>';
      await page.locator('#new-name').fill(evil);
      await button('Create assessment').click();
      await page.getByLabel('Description', { exact: true }).click();
      await page.keyboard.type(evil);
      await tab('Data').click();
      await page.locator('#d-element').fill(evil);
      await page.locator('#d-element').press('Enter');
      await tab('Risks').click();
      await page.locator('#r-title').fill(evil);
      await button('Add risk').click();
      await tab('Document').click();
      await page.locator('#cover-marking').fill(evil);
      await page.locator('#cover-marking').blur();
      await settled();
      assert.equal(await page.evaluate(() => window.__pwned), undefined);
      assert.equal(await page.locator('#main img, #main script').count(), 0);
      await page.locator('.more > summary').click();
      const html = await save(() => button('Report (.html)').click());
      const report = new TextDecoder().decode(html.bytes);
      assert.equal(/<img|<script/.test(report), false);
      assert.ok(report.includes('&lt;img src=x'));
      const csv = await save(() => button('Risks (.csv)').click());
      assert.deepEqual(Array.from(csv.bytes.slice(0, 3)), [0xef, 0xbb, 0xbf]);
      const word = await save(() => button('Word document (.docx)').click());
      assert.ok(wordText(word.bytes).text().includes(evil));
    });

    await step('framework import accepts a valid pack and refuses a bad one', async () => {
      await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      const base = JSON.parse(fs.readFileSync(path.join(root, 'frameworks', 'pipeda.json'), 'utf8'));
      fs.writeFileSync(path.join(out, 'pack-ok.json'), JSON.stringify(Object.assign({}, base, { id: 'bc-pipa', title: { en: 'BC PIPA (test pack)', fr: 'LPRP de la C.-B. (cadre test)' } })));
      fs.writeFileSync(path.join(out, 'pack-bad.json'), '{"__proto__":{"x":1},"schema":"piano.framework/1","id":"Bad Id"}');
      fs.writeFileSync(path.join(out, 'pack-notjson.json'), 'nope');
      const picker = page.locator('.sub-row input[type=file]');
      await picker.setInputFiles(path.join(out, 'pack-bad.json'));
      await dialog().getByText('That framework file has problems').waitFor();
      await button('Close').click();
      await picker.setInputFiles(path.join(out, 'pack-notjson.json'));
      await page.locator('.toast.error', { hasText: 'not valid JSON' }).waitFor();
      await picker.setInputFiles(path.join(out, 'pack-ok.json'));
      await page.locator('.pack', { hasText: 'BC PIPA (test pack)' }).waitFor();
      assert.equal(await page.locator('.pack').count(), 5);
      for (const id of ['law25-systems', 'law25-transfers', 'pipeda', 'phipa']) await page.locator('#pick-' + id).uncheck();
      await page.locator('#new-name').fill('Custom only');
      await button('Create assessment').click();
      assert.match(await page.locator('#frameworks').innerText(), /BC PIPA \(test pack\)[\s\S]*Custom pack/);
    });

    await step('frameworks can be added and removed on the Project tab', async () => {
      await button('Add').click();
      assert.equal(await page.locator('#frameworks .fwrow').count(), 2);
      await page.locator('#frameworks .fwrow').nth(1).getByRole('button', { name: /^Remove/ }).click();
      await dialog().getByRole('button', { name: 'Remove', exact: true }).click();
      assert.equal(await page.locator('#frameworks .fwrow').count(), 1);
      await tab('Risks').click();
      await button('Back: Requirements').click();
      await tab('Transfers').click();
      await button('Add that framework').click();
      await page.getByLabel('Recipient', { exact: true }).waitFor();
    });

    await step('an assessment can be exported, deleted, imported back and duplicated', async () => {
      await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      const rows = page.locator('table.tbl tbody tr');
      const before = await rows.count();
      const file = await save(() => button('Download Custom only').click());
      await button('Delete Custom only').click();
      await dialog().getByRole('button', { name: 'Delete' }).click();
      await page.waitForFunction((n) => document.querySelectorAll('table.tbl tbody tr').length === n, before - 1);
      await card('Assessments on this device').locator('input[type=file]').setInputFiles(file.file);
      await tab('Project').waitFor();
      assert.equal(await page.locator('#p-name').inputValue(), 'Custom only');
      await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      await button('Duplicate Custom only').click();
      await tab('Project').waitFor();
      assert.equal(await page.locator('#p-name').inputValue(), 'Copy of Custom only');
      await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      assert.equal(await rows.count(), before + 1);
    });

    await step('files approved in released versions open and still count as approved', async () => {
      for (const name of ['approved-0.4.4.json', 'approved-0.5.1.json']) {
        const { assessment } = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', name), 'utf8'));
        fs.writeFileSync(path.join(out, name), JSON.stringify(assessment));
        await card('Assessments on this device').locator('input[type=file]').setInputFiles(path.join(out, name));
        await page.locator('#paper').waitFor();
        assert.match(await page.locator('.ex').innerText(), /Approved/, name);
        await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      }
    });

    await step('a backup restores everything on an empty device', async () => {
      const rows = page.locator('table.tbl tbody tr');
      const n = await rows.count();
      const names = (await rows.locator('strong').allInnerTexts()).sort();
      const backup = await save(() => button('Back up all').click());
      const other = await browser.newContext(contextOptions());
      const first = page;
      page = await other.newPage();
      watch(page, 'restore');
      await openHome();
      await card('Assessments on this device').locator('input[type=file]').setInputFiles(backup.file);
      await dialog().getByText('Assessments in the backup: ' + n + '. Already on this device: 0.').waitFor();
      await button('Restore').click();
      await page.waitForFunction((k) => document.querySelectorAll('table.tbl tbody tr').length === k, n);
      assert.deepEqual((await page.locator('table.tbl tbody tr strong').allInnerTexts()).sort(), names);
      assert.equal(await page.locator('.pack').count(), 5, 'imported packs come back too');
      await card('Assessments on this device').locator('input[type=file]').setInputFiles(backup.file);
      await dialog().getByText('Already on this device: ' + n).waitFor();
      await button('Keep the ones here').click();
      assert.equal(await page.locator('table.tbl tbody tr').count(), n);
      await other.close();
      page = first;
    });

    await step('a second tab follows the first, and closing a tab never brings old text back', async () => {
      await button('Open').first().click();
      await tab('Project').click();
      await page.getByLabel('Organization', { exact: true }).fill('Typed first');
      await settled();
      const first = page;
      const second = await context.newPage();
      watch(second, 'second tab');
      page = second;
      await openHome();
      await button('Open').first().click();
      await tab('Project').click();
      await page.getByLabel('Organization', { exact: true }).fill('Typed second');
      await settled();
      assert.equal(await first.getByLabel('Organization', { exact: true }).inputValue(), 'Typed second');
      await first.close({ runBeforeUnload: true });
      await page.waitForTimeout(500);
      assert.equal((await stored()).project.org, 'Typed second');
      const id = (await stored()).id;
      await page.evaluate((x) => window.dispatchEvent(new StorageEvent('storage', { key: 'piano.a.' + x, newValue: '{}' })), id);
      await page.locator('.toast.error', { hasText: 'another tab' }).waitFor();
    });

    await step('when the browser cannot save, the work stays and a copy is offered', async () => {
      await page.evaluate(() => {
        Storage.prototype.__setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
      });
      await page.getByLabel('Organization', { exact: true }).fill('Typed while full');
      await page.locator('.notice', { hasText: 'not saving your latest changes' }).waitFor();
      const copy = await save(() => page.locator('.notice').getByRole('button', { name: 'Download a copy' }).click());
      assert.equal(JSON.parse(new TextDecoder().decode(copy.bytes)).project.org, 'Typed while full');
      await page.getByRole('button', { name: 'PIAno, all assessments' }).click();
      await button('Open').first().click();
      await tab('Project').click();
      assert.equal(await page.getByLabel('Organization', { exact: true }).inputValue(), 'Typed while full');
      await page.evaluate(() => { Storage.prototype.setItem = Storage.prototype.__setItem; });
      await page.getByLabel('Organization', { exact: true }).fill('Saved again');
      await page.locator('.notice').waitFor({ state: 'hidden' });
      assert.equal((await stored()).project.org, 'Saved again');
      await page.keyboard.press('ControlOrMeta+s');
      await page.locator('.toast', { hasText: 'Saved on this device' }).waitFor();
    });
  },

  async access(context) {
    page = await context.newPage();
    watch(page, 'access');
    const tabs = page.locator('[role=tab]');

    await step('every control has an accessible name in both languages', async () => {
      await openSample();
      const check = () => page.evaluate(() => {
        const bad = [];
        for (const el of document.querySelectorAll('button, input, select, textarea, iframe, [role=textbox], [role=group]')) {
          if (el.type === 'file' || el.closest('[hidden]')) continue;
          const name = el.getAttribute('aria-label') || (el.labels && el.labels.length ? 'label' : '') || el.textContent.trim() || el.getAttribute('title');
          if (!name) bad.push(el.outerHTML.slice(0, 140));
        }
        if (document.querySelectorAll('h1').length !== 1) bad.push('one level 1 heading expected');
        const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
        for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) bad.push('id used twice: ' + id);
        return bad;
      });
      for (const round of ['en', 'fr']) {
        if (round === 'fr') await page.getByRole('button', { name: 'Passer au français' }).click();
        for (let k = 0; k < 8; k++) {
          await tabs.nth(k).click();
          assert.deepEqual(await check(), [], round + ' tab ' + k);
          await clean(round + ' tab ' + k);
        }
        await page.locator('#add-section').click();
        assert.deepEqual(await check(), [], round + ' sections');
        await page.keyboard.press('Escape');
        await page.locator('.top .btn').nth(1).click();
        assert.deepEqual(await check(), [], round + ' verify');
        await page.locator('.brand').click();
        assert.deepEqual(await check(), [], round + ' home');
        await page.locator('table.tbl tbody tr').first().locator('.btn').first().click();
        await tabs.first().waitFor();
      }
      await page.getByRole('button', { name: 'Switch to English' }).click();
    });

    await step('tabs, sections and answers work from the keyboard', async () => {
      await tab('Document').focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await tab('Project').getAttribute('aria-selected'), 'true');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await tab('Document').getAttribute('aria-selected'), 'true');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'tab');
      await page.getByLabel('Include Project').focus();
      await page.keyboard.press('Space');
      assert.equal(await section('project').count(), 0);
      await page.keyboard.press('Space');
      assert.equal(await section('project').count(), 1);
      await button('Move Project down').focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.outline-row').nth(2).getAttribute('data-id'), 'project');
    });

    await step('a click or a Tab key right after typing is never lost', async () => {
      // Work is saved and the bars redrawn 250 ms after the last key, here between the press and the release
      const typeIn = async (selector, text) => {
        await page.locator(selector).click();
        await page.keyboard.press('ControlOrMeta+End');
        await page.keyboard.type(text);
        await page.waitForTimeout(100);
      };
      const press = async (target) => {
        await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= viewport.height, 'the press lands inside the window');
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(260);
        await page.mouse.up();
        await settled();
      };
      const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
      await tab('Project').click();
      await typeIn('#p-name', ' 2');
      await press(tab('Conclusion'));
      assert.equal(await tab('Conclusion').getAttribute('aria-selected'), 'true');
      await typeIn('#approver-privacy', ' Jr');
      await press(page.locator('#approval .btn'));
      await dialog().getByRole('button', { name: 'Cancel' }).click();
      await tab('Project').click();
      // Blank lines at the end go when the field is left, which moves everything below it
      const tall = async () => (await page.locator('#text-purpose').boundingBox()).height;
      await typeIn('#text-purpose', 'x');
      for (let i = 0; i < 14; i++) await page.keyboard.press('Enter');
      const before = await tall();
      await press(page.locator('#frameworks .fwrow button').first());
      await dialog().getByRole('button', { name: 'Cancel' }).click();
      assert.ok((await tall()) < before, 'the blank lines are gone');
      await page.locator('#p-name').focus();
      await page.keyboard.type('3');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      const name = await focused();
      assert.match(name, /^Switch to (dark|light) theme$/);
      await settled();
      assert.equal(await focused(), name);
      await page.keyboard.press('Enter');
      assert.match(await focused(), /^Switch to (dark|light) theme$/);
      assert.notEqual(await focused(), name);
      await page.keyboard.press('Enter');
      await typeIn('#p-name', '4');
      await press(page.locator('.brand'));
      await page.getByRole('heading', { name: 'New assessment' }).waitFor();
      await button('Open').first().click();
      await tabs.first().waitFor();
    });

    await step('phone and tablet widths have no sideways scrolling', async () => {
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      for (const round of ['en', 'fr']) {
        if (round === 'fr') await page.getByRole('button', { name: 'Passer au français' }).click();
        for (const size of [{ width: 360, height: 800 }, { width: 768, height: 1024 }, { width: 1180, height: 820 }]) {
          await page.setViewportSize(size);
          for (let k = 0; k < 8; k++) {
            await tabs.nth(k).click();
            assert.ok((await wide()) <= 0, round + ' tab ' + k + ' scrolls sideways at ' + size.width + 'px by ' + (await wide()));
          }
          await page.locator('.brand').click();
          assert.ok((await wide()) <= 0, round + ' home at ' + size.width);
          await page.locator('table.tbl tbody tr').first().locator('.btn').first().click();
          await tabs.first().waitFor();
        }
      }
      await page.setViewportSize(viewport);
      await page.getByRole('button', { name: 'Switch to English' }).click();
    });

    await step('the exports are in reach on every screen', async () => {
      for (const size of [{ width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
        await page.setViewportSize(size);
        await page.reload();
        await page.locator('table.tbl tbody tr').first().locator('.btn').first().click();
        await tab('Document').click();
        const box = await button('Word document (.docx)').boundingBox();
        assert.ok(box && box.y + box.height < size.height, 'the Word button is below the fold at ' + size.width + 'px');
        const setup = page.locator('#card-setup');
        assert.equal(await setup.evaluate((el) => el.open), size.width > 1100);
        if (size.width > 1100) continue;
        await setup.locator('summary').click();
        await page.locator('#set-numbered').click();
        assert.equal(await setup.evaluate((el) => el.open), true, 'an opened card stays open after a choice');
        await page.locator('#set-numbered').click();
      }
      await page.setViewportSize(viewport);
    });

    await step('text keeps a contrast of 4.5 to 1 in both themes', async () => {
      const weak = () => page.evaluate(() => {
        const parse = (c) => (c.match(/[\d.]+/g) || []).map(Number);
        const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
        const behind = (el) => {
          for (let e = el; e; e = e.parentElement) {
            const c = parse(getComputedStyle(e).backgroundColor);
            if (c.length === 3 || c[3] === 1) return c;
          }
          return [255, 255, 255];
        };
        const bad = new Set();
        for (const el of document.querySelectorAll('body *')) {
          const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.data.trim());
          if (!own || !el.getClientRects().length || el.closest('.sr') || el.closest(':disabled') || getComputedStyle(el).opacity !== '1' || el.closest('.outline-actions')) continue;
          const style = getComputedStyle(el);
          const [a, b] = [lum(parse(style.color)), lum(behind(el))].sort((x, y) => y - x);
          const ratio = (a + 0.05) / (b + 0.05);
          if (ratio < 4.5) bad.add(el.className + ' ' + el.tagName + ' ' + ratio.toFixed(2) + ' ' + el.textContent.trim().slice(0, 30));
        }
        return Array.from(bad);
      });
      for (const round of [1, 2]) {
        for (let k = 0; k < 8; k++) {
          await tabs.nth(k).click();
          await page.waitForTimeout(160);
          assert.deepEqual(await weak(), [], 'theme ' + round + ' tab ' + k);
        }
        for (let k = 0; k < 3; k++) {
          await page.locator('.top .btn').nth(k).hover();
          await page.waitForTimeout(160);
          assert.deepEqual(await weak(), [], 'theme ' + round + ' header button ' + k + ' under the pointer');
        }
        await page.locator('.top .btn').nth(2).click();
      }
    });
  }
};

async function takeScreenshots() {
  const context = await browser.newContext(contextOptions({ deviceScaleFactor: 2, colorScheme: 'light' }));
  page = await context.newPage();
  watch(page, 'screenshots');
  await page.clock.install({ time: new Date('2026-12-23T14:00:00Z') });
  const shot = async (name, o) => {
    await page.evaluate((keepFocus) => {
      document.querySelectorAll('.toast').forEach((x) => x.remove());
      if (document.activeElement && !keepFocus) document.activeElement.blur();
    }, !!(o && o.keepFocus));
    await page.mouse.move(0, 0);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(shots, name + '.png') });
  };
  const show = async (name, file, y) => {
    await tab(name).click();
    await page.evaluate((top) => window.scrollTo(0, top), y || 0);
    await shot(file);
  };
  const home = () => page.getByRole('button', { name: 'PIAno, all assessments' }).click();
  const openFrom = async (text) => {
    await page.locator('table.tbl tbody tr', { hasText: text }).first().getByRole('button', { name: 'Open', exact: true }).click();
    await tab('Document').waitFor();
  };
  await openSample();
  await shot('09-document');
  await section('summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.locator('#text-summary').click();
  await shot('14-editing', { keepFocus: true });
  await page.locator('#add-section').click();
  await shot('15-add-section', { keepFocus: true });
  await page.keyboard.press('Escape');
  await show('Project', '02-project');
  await show('Screening', '03-screening');
  await show('Data', '04-data');
  await page.locator('#pick-risks, #pick-data').click();
  await shot('16-pick-list', { keepFocus: true });
  await page.keyboard.press('Escape');
  await show('Requirements', '05-requirements');
  await show('Transfers', '06-transfers', 150);
  await show('Risks', '07-risks');
  await tab('Conclusion').click();
  await page.locator('#approver-privacy').fill('');
  await button('Proceed with conditions').click();
  await page.locator('#approval', { hasText: 'Changed since version 1' }).waitFor();
  await shot('08-conclusion');
  await home();
  await button('Duplicate Loyalty app (sample)').click();
  await page.locator('#p-name').fill('Store Wi-Fi analytics');
  await settled();
  await home();
  await button('Open the sample').click();
  await page.locator('#paper').waitFor();
  await home();
  await shot('01-home');
  await page.getByRole('button', { name: 'Passer au français' }).click();
  await page.getByRole('button', { name: "Ouvrir l'exemple" }).click();
  await page.locator('#paper').waitFor();
  await shot('17-document-fr');
  await tab('Exigences').click();
  await shot('10-requirements-fr');
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await home();
  await openFrom('Loyalty app (sample)');
  await tab('Document').click();
  await button('Switch to dark theme').click();
  await shot('12-document-ebony');
  await button('Switch to light theme').click();
  await page.locator('.more > summary').click();
  const file = await save(() => button('Assessment (.json)').click(), 'shot.json');
  await button('Verify').click();
  await page.getByLabel('Hash recorded elsewhere (optional)').fill(JSON.parse(new TextDecoder().decode(file.bytes)).revisions[0].hash);
  await page.locator('.drop input[type=file]').setInputFiles(file.file);
  await page.getByRole('heading', { name: 'All checks passed' }).waitFor();
  await shot('11-verify');
  await home();
  await page.setViewportSize({ width: 390, height: 844 });
  await openFrom('Loyalty app (sample)');
  await tab('Document').click();
  await shot('13-phone-document');
  await context.close();
  console.log('Screenshots written to ' + shots);
}

if (shots) {
  await takeScreenshots();
} else {
  for (const [name, flow] of Object.entries(flows)) {
    if (only && !only.includes(name)) continue;
    console.log(engine + ': ' + name);
    const context = await browser.newContext(contextOptions());
    await flow(context);
    await context.close();
  }
}
await browser.close();

const unique = Array.from(new Set(problems));
if (unique.length) {
  console.log('\nProblems:\n  ' + unique.join('\n  '));
  process.exit(1);
}
if (!shots) console.log('\nAll ' + count + ' steps passed with no console errors, page errors or network requests.');
