function hashRow(label, value) {
  return h('div', { class: 'hashrow' }, h('span', { class: 'lbl' }, label),
    h('div', { class: 'hashval' }, h('code', null, value), btn('', { icon: 'copy', kind: 'ghost sm', label: t('copyName', { name: label }), onclick: () => copyText(value) })));
}

function printReport() {
  const f = document.getElementById('report-frame');
  try {
    f.contentWindow.focus();
    f.contentWindow.print();
  } catch (e) {
    toast(t('printFailed'), 'error');
  }
}

function exportList() {
  const base = P.slug(A.project.name);
  const rl = A.lang;
  const approved = P.status(A) === 'approved';
  return [
    [t('bundle'), true, true, () => download(base + '-pia.zip', 'application/zip', P.buildBundle(A, rl, now()))],
    [t('reportHtml'), false, true, () => download(base + '-pia-' + rl + '.html', 'text/html', P.renderReportHtml(A, rl, { verify: true }))],
    [t('reportMd'), false, true, () => download(base + '-pia-' + rl + '.md', 'text/markdown', P.renderReportMarkdown(A, rl))],
    [t('risksCsv'), false, true, () => download(base + '-risks.csv', 'text/csv', P.risksCsv(A, rl))],
    [t('dataCsv'), false, true, () => download(base + '-data-inventory.csv', 'text/csv', P.dataCsv(A))],
    [t('recordJson'), false, approved, () => download(base + '-record.json', 'application/json', P.recordFile(A))],
    [t('assessmentJson'), false, true, () => download(base + '.assessment.json', 'application/json', JSON.stringify(A, null, 2) + '\n')]
  ];
}

function reportView() {
  const last = P.lastRevision(A);
  const approved = P.status(A) === 'approved';
  const frame = h('iframe', { class: 'report-frame', id: 'report-frame', title: t('previewTitle'), sandbox: 'allow-same-origin allow-modals', srcdoc: P.renderReportHtml(A, A.lang, { verify: true }) });
  return h('div', { class: 'report' },
    h('div', { class: 'report-main' }, frame),
    h('aside', { class: 'report-side stack' },
      h('section', { class: 'card' },
        field(t('reportLang'), select([['en', t('english')], ['fr', t('french')]], A.lang, (v) => { A.lang = v; touch(); rerender(); }, { label: t('reportLang'), id: 'report-lang' }))),
      h('section', { class: 'card' }, h('h2', null, t('exportCard')),
        h('div', { class: 'exports' },
          exportList().map(([label, primary, on, fn]) => btn(label, { icon: 'download', kind: primary ? 'primary' : '', disabled: !on, onclick: fn })),
          btn(t('print'), { icon: 'print', onclick: printReport })),
        approved ? null : h('p', { class: 'muted small' }, t('recordLater'))),
      h('section', { class: 'card' }, h('h2', null, t('hashesCard')),
        h('p', { class: P.status(A) === 'changed' ? 'warn' : 'muted' }, approvalStatusText()),
        last ? hashRow(t('versionHash', { n: last.n }), last.hash) : null,
        hashRow(t('contentHash'), P.contentHash(A)),
        h('p', { class: 'muted small' }, t('hashAdvice')))));
}

function checksCard(title, checks) {
  const ok = checks.every((c) => c.ok);
  return h('section', { class: 'card' },
    h('h2', { class: ok ? 'okh' : 'badh' }, icon(ok ? 'check' : 'x', 18), title),
    h('ul', { class: 'checks' }, checks.map((c) => h('li', { class: 'ck ' + (c.ok ? 'ok' : 'bad') },
      icon(c.ok ? 'check' : 'x', 16), h('div', null, h('strong', null, c.name), c.detail ? h('div', { class: 'muted small' }, c.detail) : null)))));
}

function recordedValue() {
  const el = document.getElementById('expect-hash');
  return el ? el.value.trim() : '';
}

async function verifyFile(file, out) {
  out.replaceChildren();
  try {
    const obj = JSON.parse(await readFile(file));
    if (obj && obj.schema === P.ASSESSMENT_SCHEMA) {
      const r = P.sanitizeAssessment(obj);
      if (!r.ok) { out.append(checksCard(t('cantRead'), [{ name: t('c_file'), ok: false, detail: r.errors.slice(0, 6).join('; ') }])); return; }
      const a = r.assessment;
      const checks = P.verifyAssessment(a).checks.map((c) => ({ name: t('c_' + c.key), ok: c.ok, detail: c.detail }));
      const rec = recordedValue();
      if (rec) {
        const m = P.matchesRecorded(a, rec);
        checks.push({ name: t('c_recorded'), ok: m.ok, detail: m.detail });
      }
      out.append(
        h('section', { class: 'card' }, h('h2', null, a.project.name || t('untitled')),
          h('p', { class: 'muted' }, [a.project.org, lbl('status', P.status(a)), a.frameworks.map((f) => tx(f.data.title)).join(', ')].filter(Boolean).join(' ' + String.fromCharCode(183) + ' ')),
          loadIndex().some((x) => x.id === a.id) ? null : btn(t('addToDevice'), { icon: 'plus', onclick: () => { persist(a); toast(t('added')); } })),
        checksCard(checks.every((c) => c.ok) ? t('allPassed') : t('someFailed'), checks));
    } else if (obj && obj.record && typeof obj.record === 'object' && typeof obj.sha256 === 'string') {
      let again = '';
      try { again = P.sha256Hex(P.canonical(obj.record)); } catch (e) { again = ''; }
      const ok = again === obj.sha256;
      const checks = [{ name: t('c_record'), ok, detail: ok ? again : obj.sha256.slice(0, 16) + ' / ' + again.slice(0, 16) }];
      const rec = recordedValue().toLowerCase();
      if (rec) {
        const v = obj.record.version || {};
        const hit = rec === v.hash || rec === v.contentHash;
        checks.push({ name: t('c_recorded'), ok: ok && hit, detail: hit ? 'version ' + v.n : '' });
      }
      out.append(checksCard(ok ? t('recordOk') : t('recordBad'), checks), h('p', { class: 'muted' }, t('recordOnly')));
    } else {
      out.append(checksCard(t('notPiano'), [{ name: t('c_file'), ok: false, detail: '' }]));
    }
  } catch (e) {
    out.append(checksCard(t('cantRead'), [{ name: t('c_file'), ok: false, detail: e instanceof SyntaxError ? t('badJson') : e.message }]));
  }
}

function verifyView() {
  const out = h('div', { class: 'stack', id: 'verify-out' });
  const pick = (file) => verifyFile(file, out);
  const zone = h('section', { class: 'card drop' },
    h('h2', null, t('verifyTitle')),
    h('p', { class: 'muted' }, t('verifyText')),
    h('div', { class: 'hashin' }, field(t('recordedHash'), h('input', { id: 'expect-hash', type: 'text', maxlength: 64, placeholder: t('recordedPlaceholder'), 'aria-label': t('recordedHash'), spellcheck: 'false' }))),
    filePicker(t('chooseFile'), pick, { kind: 'primary' }));
  zone.addEventListener('dragover', (e) => e.preventDefault());
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f) pick(f);
  });
  return h('div', { class: 'verify stack' }, zone, out);
}
