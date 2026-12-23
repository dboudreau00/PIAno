const SECTION_VIEW = { summary: 'conclusion', project: 'project', proportionality: 'data', frameworks: 'screening', data: 'data', requirements: 'requirements', transfers: 'transfers', risks: 'risks', matrix: 'risks', actions: 'risks', decision: 'conclusion', approvals: 'conclusion', history: 'conclusion' };
const STARTER_PLACE = { consulted: 'project', flow: 'data', alternatives: 'proportionality', security: 'requirements', appendix: 'notes' };
const WORD_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const openNotes = new Set();
let currentSection = '';
let draggedSection = '';
const folded = {};

// On a narrow screen the cards sit above the page, so all but the exports start closed
function foldCard(name, title, isOpenWhenNarrow, ...content) {
  const isOpen = name in folded ? !folded[name] : isOpenWhenNarrow || window.matchMedia('(min-width:1101px)').matches;
  return h('details', { class: 'card fold', id: 'card-' + name, open: isOpen },
    h('summary', { onclick: (e) => { folded[name] = e.currentTarget.parentNode.open; } }, h('h2', null, title)), content);
}

function documentText(key) {
  const [part, id] = key.split(':');
  const d = P.documentOf(A);
  const own = d.sections.find((x) => x.id === id);
  if (part === 'note') return d.notes[id] || '';
  if (part === 'section') return own ? own.text : '';
  if (part === 'heading') return own ? own.title : d.headings[id] || '';
  return d[part];
}

function setText(key, value) {
  P.setDocumentText(A, key, value);
  touch();
}

function textEditor(key, name, kind) {
  if (ASSESSMENT_TEXT[key]) return assessmentText(key, name, refreshPaper);
  return richText(() => documentText(key), (v) => setText(key, v), {
    label: name, id: 'text-' + key.replace(':', '-'), max: key.startsWith('note:') ? 4000 : 20000, placeholder: t('ph_' + (kind || 'blank')), after: refreshPaper
  });
}

function cellNodes(cell) {
  if (cell === null || typeof cell !== 'object') return paras(cell);
  return [
    cell.lead ? h('b', { class: 'lead' }, cell.lead + ' ') : null,
    cell.markup !== undefined ? markupNodes(cell.markup) : cell.isCode ? h('code', null, cell.text) : cell.lead ? cell.text : paras(cell.text),
    cell.note ? h('div', { class: 'cell-note' }, cell.note.split(/(\d{4}-\d\d-\d\d)/).map((part, i) => (i % 2 ? h('span', { class: 'nowrap' }, part) : part))) : null
  ];
}

function blockNode(b, section) {
  if (b.type === 'heading') return h('h3', null, b.text);
  if (b.type === 'plain') return h('p', { class: b.isQuiet ? 'quiet' : '' }, b.text);
  if (b.type === 'text') {
    const isNote = b.key.startsWith('note:');
    if (isNote && !b.markup && !openNotes.has(section.id)) return null;
    return [b.title ? h('h3', null, b.title) : null, textEditor(b.key, b.title || t('textFor', { name: section.title }), section.kind)];
  }
  if (b.type === 'facts') {
    return b.rows.length ? h('table', { class: 'facts' }, h('tbody', null, b.rows.map((r) => h('tr', null, h('th', { scope: 'row' }, r[0]), h('td', null, cellNodes(r[1])))))) : null;
  }
  const cls = (c) => (c && c.level ? 'lv-' + c.level + (c.isCentred ? ' c' : '') : '');
  return h('div', { class: 'paper-table' }, h('table', { class: b.isMatrix ? 'matrix-table' : b.isTall ? 'tall' : '' },
    h('colgroup', null, b.widths.map((w) => { const col = h('col'); col.style.width = w + '%'; return col; })),
    h('thead', null, h('tr', null, b.heads.map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', null, b.rows.map((r) => h('tr', null, r.map((c) => h('td', { class: cls(c) }, cellNodes(c))))))));
}

function sectionNode(m, s) {
  const key = 'heading:' + s.id;
  const blocks = s.blocks.map((b) => blockNode(b, s)).flat().filter(Boolean);
  const source = SECTION_VIEW[s.id];
  const canAddText = !s.isOwn && !documentText('note:' + s.id) && !openNotes.has(s.id);
  return h('section', { class: 'paper-section', id: 'doc-' + s.id, 'data-id': s.id, onfocusin: () => { currentSection = s.id; } },
    h('div', { class: 'paper-head' },
      m.layout.numbered ? h('span', { class: 'paper-number' }, s.number ? s.number + '.' : '') : null,
      headingField(() => documentText(key) || s.defaultTitle, (v) => {
        setText(key, v.trim() === s.defaultTitle ? '' : v);
        refreshTitle(s.id, v.trim() || s.defaultTitle || P.rt('untitledSection', A.lang));
      }, { label: t('headingFor', { name: s.defaultTitle || s.title }), placeholder: s.defaultTitle || P.rt('untitledSection', A.lang), class: 'h2', id: 'head-' + s.id, after: refreshPaper }),
      h('div', { class: 'paper-tools' },
        canAddText ? btn(t('addText'), { icon: 'plus', kind: 'ghost sm', label: t('addTextTo', { name: s.title }), onclick: () => { openNotes.add(s.id); rerender('#text-note-' + s.id); } }) : null,
        source ? btn(t('edit'), { icon: 'edit', kind: 'ghost sm', label: t('editIn', { name: t(TAB_KEYS[source]) }), title: t('editIn', { name: t(TAB_KEYS[source]) }), onclick: () => go(source) }) : null)),
    blocks.length ? blocks : h('p', { class: 'quiet no-print' }, t('nothingYet')));
}

function coverNode(m) {
  const l = m.layout;
  const text = (key, shown, label, cls, placeholder) => headingField(() => documentText(key) || shown, (v) => setText(key, v.trim() === shown ? '' : v), { label, placeholder: placeholder || shown, class: cls, id: 'cover-' + key, after: refreshPaper });
  return h('header', { class: 'paper-cover', id: 'doc-cover' },
    l.logo ? h('img', { class: 'paper-logo', src: l.logo, alt: '' }) : null,
    text('marking', '', t('marking'), 'marking', t('markingPlaceholder')),
    text('subtitle', P.rt('kicker', A.lang), t('docSubtitle'), 'kicker'),
    text('title', A.project.name || P.rt('kicker', A.lang), t('docTitle'), 'h1'),
    m.org ? h('p', { class: 'paper-org' }, m.org) : null,
    l.cover ? h('table', { class: 'facts' }, h('tbody', null, m.cover.slice(m.org ? 1 : 0).map((r) => h('tr', null, h('th', { scope: 'row' }, r[0]), h('td', null, r[1]))))) : h('p', { class: 'quiet' }, m.status));
}

const contentsNode = (m) => (m.layout.contents ? h('nav', { class: 'paper-toc', id: 'doc-contents', 'aria-label': P.rt('contents', A.lang) }, h('h2', null, P.rt('contents', A.lang)),
  h('ol', null, m.sections.filter((s) => s.number).map((s) => h('li', null, h('button', { type: 'button', onclick: () => showSection(s.id) },
    m.layout.numbered ? h('span', { class: 'toc-number' }, s.number + '.') : null, h('span', { 'data-title': s.id }, s.title)))))) : null);

const closingNode = (m) => h('footer', { class: 'paper-closing', id: 'doc-closing' }, m.closing.map((x) => h('p', null, x)));

const editingModel = () => P.buildDocument(A, A.lang, { isEditing: true });

function showAccent(el, layout) {
  const accent = P.accentOf(layout);
  el.style.setProperty('--accent', '#' + accent.line);
  el.style.setProperty('--accent-text', '#' + accent.text);
  return el;
}

const paper = (m) => showAccent(h('article', { class: 'paper', id: 'paper', lang: A.lang },
  coverNode(m), contentsNode(m), m.sections.filter((s) => s.isOn).map((s) => sectionNode(m, s)), closingNode(m)), m.layout);

function refreshTitle(id, title) {
  document.querySelectorAll('[data-title="' + id + '"]').forEach((x) => { x.textContent = title; });
}

// Redraws the parts nobody is typing in
function redrawPaper() {
  if (!document.getElementById('paper') || view !== 'document' || !A) return;
  saveNow();
  const m = editingModel();
  const swap = (id, make) => {
    const old = document.getElementById(id);
    if (!old || old.contains(document.activeElement)) return;
    const fresh = make();
    if (fresh) old.replaceWith(fresh);
  };
  swap('doc-cover', () => coverNode(m));
  swap('doc-contents', () => contentsNode(m));
  swap('doc-closing', () => closingNode(m));
  for (const s of m.sections) if (s.isOn) swap('doc-' + s.id, () => sectionNode(m, s));
  swap('outline-list', () => outlineList(m));
  swap('card-integrity', integrityCard);
  refreshStatus();
}

const refreshPaper = () => afterClick(redrawPaper);

function showSection(id) {
  const el = document.getElementById('doc-' + id);
  if (!el) return;
  currentSection = id;
  el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  const heading = el.querySelector('.head-in');
  if (heading) heading.focus({ preventScroll: true });
}

function moveBy(id, step) {
  const at = P.layoutOf(A).order.indexOf(id);
  if (!act(() => P.moveSection(A, id, at + step))) return;
  rerender();
  const row = document.querySelector('.outline-row[data-id="' + id + '"]');
  const wanted = row && row.querySelector(step < 0 ? '.go-up' : '.go-down');
  const other = row && row.querySelector(step < 0 ? '.go-down' : '.go-up');
  if (row) (wanted.disabled ? other : wanted).focus();
}

function dropMark(e, row) {
  const box = row.getBoundingClientRect();
  return e.clientY > box.top + box.height / 2 ? 'after' : 'before';
}

function outlineRow(s, i, count) {
  const row = h('li', { class: 'outline-row' + (s.isOn ? '' : ' is-off') + (s.isEmpty ? ' is-empty' : ''), 'data-id': s.id, draggable: 'true' },
    h('span', { class: 'grip', 'aria-hidden': 'true' }, icon('grip', 14)),
    h('input', { type: 'checkbox', id: 'on-' + s.id, checked: s.isOn, 'aria-label': t('includeName', { name: s.title }), onchange: (e) => { if (act(() => P.includeSection(A, s.id, e.target.checked))) rerender('#on-' + s.id); } }),
    h('button', { type: 'button', class: 'outline-name', disabled: !s.isOn, onclick: () => showSection(s.id) }, h('span', { 'data-title': s.id }, s.title)),
    h('span', { class: 'outline-actions' },
      s.isOwn ? btn('', { icon: 'trash', kind: 'ghost sm', label: t('removeName', { name: s.title }), onclick: () => removeOwnSection(s) }) : null,
      btn('', { icon: 'up', kind: 'ghost sm go-up', label: t('moveUp', { name: s.title }), disabled: i === 0, onclick: () => moveBy(s.id, -1) }),
      btn('', { icon: 'down', kind: 'ghost sm go-down', label: t('moveDown', { name: s.title }), disabled: i === count - 1, onclick: () => moveBy(s.id, 1) })));
  const clear = () => document.querySelectorAll('.outline-row').forEach((x) => x.classList.remove('drop-before', 'drop-after', 'is-dragged'));
  row.addEventListener('dragstart', (e) => {
    draggedSection = s.id;
    row.classList.add('is-dragged');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', s.title);
  });
  row.addEventListener('dragend', () => { draggedSection = ''; clear(); });
  row.addEventListener('dragover', (e) => {
    if (!draggedSection || draggedSection === s.id) return;
    e.preventDefault();
    const mark = dropMark(e, row);
    row.classList.toggle('drop-before', mark === 'before');
    row.classList.toggle('drop-after', mark === 'after');
  });
  row.addEventListener('dragleave', () => row.classList.remove('drop-before', 'drop-after'));
  row.addEventListener('drop', (e) => {
    if (!draggedSection || draggedSection === s.id) return;
    e.preventDefault();
    const { order } = P.layoutOf(A);
    const from = order.indexOf(draggedSection);
    const to = order.indexOf(s.id) + (dropMark(e, row) === 'after' ? 1 : 0);
    const id = draggedSection;
    draggedSection = '';
    if (act(() => P.moveSection(A, id, from < to ? to - 1 : to))) rerender();
  });
  return row;
}

function removeOwnSection(s) {
  const removed = act(() => P.removeSection(A, s.id));
  if (!removed || !removed.section) return;
  rerender();
  offerUndo(t('removed', { name: s.title }), () => { P.restoreSection(A, removed); });
}

async function addSectionFlow() {
  const kind = await chooseDialog(t('addSection'), P.SECTION_KINDS.map((k) => [k, t('kind_' + k)]));
  if (!kind) return;
  const isBlank = kind === 'blank';
  const section = act(() => P.addSection(A, { kind, title: isBlank ? '' : STR['kind_' + kind][A.lang === 'fr' ? 1 : 0], after: isBlank ? currentSection : STARTER_PLACE[kind] }));
  if (!section || !section.id) return;
  rerender(isBlank ? '#head-' + section.id : '#text-section-' + section.id);
  const el = document.getElementById('doc-' + section.id);
  if (el) el.scrollIntoView({ block: 'center' });
}

const outlineList = (m) => h('ol', { class: 'outline-list', id: 'outline-list' }, m.sections.map((s, i) => outlineRow(s, i, m.sections.length)));

function outlineCard(m) {
  const preset = P.presetOf(A);
  return foldCard('outline', t('outlineCard'), false,
    h('div', { class: 'seg wide-seg', role: 'group', 'aria-label': t('layoutLabel') }, ['full', 'short'].map((name) => h('button', {
      type: 'button', class: 'seg-b', id: 'preset-' + name, 'aria-pressed': preset === name ? 'true' : 'false', onclick: () => { if (act(() => P.applyPreset(A, name))) rerender('#preset-' + name); }
    }, t('layout_' + name)))),
    outlineList(m),
    btn(t('addSection'), { icon: 'plus', id: 'add-section', onclick: addSectionFlow }));
}

function hashRow(label, value) {
  return h('div', { class: 'hashrow' }, h('span', { class: 'lbl' }, label),
    h('div', { class: 'hashval' }, h('code', null, value), btn('', { icon: 'copy', kind: 'ghost sm', label: t('copyName', { name: label }), onclick: () => copyText(value) })));
}

function integrityCard() {
  const last = P.lastRevision(A);
  return foldCard('integrity', t('hashesCard'), false,
    h('p', { class: P.status(A) === 'changed' ? 'warn' : 'muted' }, approvalStatusText()),
    last ? hashRow(t('versionHash', { n: last.n }), last.hash) : null,
    hashRow(t('contentHash'), P.contentHash(A)),
    h('p', { class: 'muted small' }, t('hashAdvice')));
}

function printReport() {
  saveNow();
  const frame = h('iframe', { class: 'print-frame', id: 'print-frame', title: t('previewTitle'), sandbox: 'allow-same-origin allow-modals', 'aria-hidden': 'true', tabindex: '-1' });
  frame.addEventListener('load', () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch (e) {
      toast(t('printFailed'), 'error');
    }
  });
  frame.srcdoc = P.renderReportHtml(A, A.lang);
  const old = document.getElementById('print-frame');
  if (old) old.remove();
  document.body.append(frame);
}

function exportsCard() {
  const base = P.slug(A.project.name);
  const report = base + '-pia-' + A.lang;
  const isApproved = P.status(A) === 'approved';
  const row = (label, iconName, kind, save, isOff) => btn(label, { icon: iconName, kind, disabled: isOff, onclick: () => { saveNow(); save(); } });
  return foldCard('exports', t('exportCard'), true,
    h('div', { class: 'exports' },
      row(t('word'), 'file', 'primary', () => download(report + '.docx', WORD_TYPE, P.renderDocx(A, A.lang, now()))),
      row(t('print'), 'print', '', printReport),
      row(t('excel'), 'sheet', '', () => download(base + '-registers-' + A.lang + '.xlsx', EXCEL_TYPE, P.renderXlsx(A, A.lang, now()))),
      row(t('bundle'), 'download', '', () => download(base + '-pia.zip', 'application/zip', P.buildBundle(A, A.lang, now()))),
      h('details', { class: 'more' }, h('summary', null, t('otherFormats')), h('div', { class: 'exports' },
        row(t('reportHtml'), 'download', '', () => download(report + '.html', 'text/html', P.renderReportHtml(A, A.lang))),
        row(t('reportMd'), 'download', '', () => download(report + '.md', 'text/markdown', P.renderReportMarkdown(A, A.lang))),
        row(t('risksCsv'), 'download', '', () => download(base + '-risks.csv', 'text/csv', P.risksCsv(A, A.lang))),
        row(t('dataCsv'), 'download', '', () => download(base + '-data-inventory.csv', 'text/csv', P.dataCsv(A))),
        row(t('assessmentJson'), 'download', '', () => download(base + '.assessment.json', 'application/json', JSON.stringify(A, null, 2) + '\n')),
        row(t('recordJson'), 'download', '', () => download(base + '-record.json', 'application/json', P.recordFile(A)), !isApproved),
        isApproved ? null : h('p', { class: 'muted small' }, t('recordLater'))))));
}

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.addEventListener('load', () => resolve(String(reader.result)));
  reader.addEventListener('error', () => reject(new Error(t('badLogo'))));
  reader.readAsDataURL(file);
});

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.addEventListener('load', () => resolve(image));
  image.addEventListener('error', () => reject(new Error(t('badLogo'))));
  image.src = src;
});

// The logo is redrawn as a small PNG, so nothing from the original file but its pixels is kept
async function chooseLogo(file) {
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error(t('tooLarge'));
    const image = await loadImage(await readAsDataUrl(file));
    const [width, height] = [image.naturalWidth || 300, image.naturalHeight || 150];
    let logo = '';
    for (let limit = 720; limit >= 90 && (!logo || logo.length > P.LIMITS.logo); limit /= 2) {
      const scale = Math.min(1, limit / width, limit / 2 / height);
      const canvas = h('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      logo = canvas.toDataURL('image/png');
    }
    if (act(() => P.editLayout(A, (l) => { l.logo = logo; }))) rerender();
    if (!P.layoutOf(A).logo) toast(t('badLogo'), 'error');
  } catch (e) {
    toast(e.message, 'error');
  }
}

function setupCard(m) {
  const l = m.layout;
  const change = (key, value, focus) => { if (act(() => P.editLayout(A, (x) => { x[key] = value; }))) rerender(focus); };
  const tick = (key, label) => h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'set-' + key, checked: l[key], onchange: (e) => change(key, e.target.checked, '#set-' + key) }), h('span', null, label));
  const colour = h('input', { type: 'color', id: 'set-accent', 'aria-label': t('accent') });
  colour.value = '#' + (l.accent || '121213');
  colour.addEventListener('input', () => {
    const value = colour.value.replace('#', '').toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(value)) return;
    P.editLayout(A, (x) => { x.accent = value === '121213' ? '' : value; });
    touch();
    showAccent(document.getElementById('paper'), P.layoutOf(A));
  });
  return foldCard('setup', t('setupCard'), false,
    h('div', { class: 'setup' },
      field(t('reportLang'), select([['en', t('english')], ['fr', t('french')]], A.lang, (v) => { A.lang = v; touch(); rerender('#report-lang'); }, { label: t('reportLang'), id: 'report-lang' })),
      field(t('answersShown'), select(P.ANSWER_DETAIL.map((v) => [v, t('answers_' + v)]), l.answers, (v) => change('answers', v, '#set-answers'), { label: t('answersShown'), id: 'set-answers' })),
      field(t('pageSize'), select(P.PAGE_SIZES.map((v) => [v, t('page_' + v)]), l.page, (v) => change('page', v, '#set-page'), { label: t('pageSize'), id: 'set-page' })),
      tick('cover', t('coverPage')), tick('contents', t('contentsPage')), tick('numbered', t('numbered')), tick('signatures', t('signatures')), tick('landscape', t('landscape')),
      h('div', { class: 'rowline' }, h('span', { class: 'lbl' }, t('accent')), colour),
      h('div', { class: 'rowline' }, filePicker(l.logo ? t('changeLogo') : t('chooseLogo'), chooseLogo, { icon: 'image', accept: 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml' }),
        l.logo ? btn('', { icon: 'trash', kind: 'ghost', label: t('removeLogo'), onclick: () => change('logo', '') }) : null),
      btn(t('saveDefaults'), { icon: 'check', kind: 'ghost', onclick: () => { LS.set('piano.defaults', JSON.stringify(P.defaultsFrom(A))); toast(t('defaultsSaved')); rerender(); } }),
      loadDefaults() ? btn(t('clearDefaults'), { icon: 'x', kind: 'ghost', onclick: () => { LS.del('piano.defaults'); toast(t('defaultsCleared')); rerender(); } }) : null));
}

function documentView() {
  const m = editingModel();
  return h('div', { class: 'doc' },
    h('div', { class: 'doc-outline' }, outlineCard(m)),
    h('aside', { class: 'doc-side stack' }, exportsCard(), setupCard(m), integrityCard()),
    h('div', { class: 'doc-main' }, formatBar(), paper(m)));
}
