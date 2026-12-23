const $app = document.getElementById('app');
let $header;
let $nav;
let $tabs;
let $notice;
let $main;

const VIEWS = ['project', 'screening', 'data', 'requirements', 'transfers', 'risks', 'conclusion', 'document'];
const TAB_KEYS = { project: 'tabProject', screening: 'tabScreening', data: 'tabData', requirements: 'tabRequirements', transfers: 'tabTransfers', risks: 'tabRisks', conclusion: 'tabConclusion', document: 'tabDocument' };
const DONE_WHEN = { project: ['project'], screening: ['screened'], data: ['data'], requirements: ['answered', 'gaps'], transfers: ['transfers'], risks: ['owners'], conclusion: ['decision', 'privacy'] };

function initPrefs() {
  const savedTheme = LS.get('piano.theme');
  theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const savedLang = LS.get('piano.lang');
  lang = savedLang === 'fr' || savedLang === 'en' ? savedLang : (String(navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en');
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = lang;
}

function toggleTheme() {
  theme = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  LS.set('piano.theme', theme);
  renderHeader();
}

function toggleLang() {
  lang = lang === 'fr' ? 'en' : 'fr';
  document.documentElement.lang = lang;
  LS.set('piano.lang', lang);
  render(false);
}

function go(v) {
  view = v;
  render(true);
}

function toHome() {
  saveNow();
  A = null;
  view = 'home';
  render(true);
}

async function openAssessment(id) {
  const raw = LS.get('piano.a.' + id);
  if (!raw) { toast(t('gone'), 'error'); return; }
  let r;
  try { r = P.sanitizeAssessment(JSON.parse(raw)); } catch (e) { r = { ok: false, errors: [t('badJson')] }; }
  if (!r.ok) { await errorList(t('badSaved'), r.errors); return; }
  A = r.assessment;
  hasUnsavedChange = false;
  answerFilter = 'all';
  currentSection = '';
  openNotes.clear();
  view = P.status(A) === 'approved' ? 'document' : 'project';
  render(true);
}

function inAssessment() {
  return !!A && VIEWS.includes(view);
}

const pageTitle = () => (view === 'verify' ? t('verifyTitle') : inAssessment() ? A.project.name || t('untitled') : 'PIAno');

function renderHeader() {
  const inside = inAssessment();
  const heading = document.getElementById('page-title');
  if (heading) heading.textContent = pageTitle();
  redraw($header,
    h('button', { type: 'button', class: 'brand', onclick: toHome, 'aria-label': t('home') }, h('span', { class: 'logo' }, icon('logo', 22)), h('span', null, 'PIA', h('i', null, 'no'))),
    inside ? h('div', { class: 'ex' }, h('span', { class: 'ex-name' }, A.project.name || t('untitled')), statusChip(P.status(A))) : null,
    h('span', { class: 'spacer' }),
    btn(t('langButton'), { icon: 'globe', kind: 'ghost', label: t('langLabel'), onclick: toggleLang }),
    btn(t('verify'), { icon: 'shield', kind: 'ghost', label: t('verify'), onclick: () => go('verify') }),
    btn('', { icon: theme === 'dark' ? 'sun' : 'moon', kind: 'ghost', label: theme === 'dark' ? t('toLight') : t('toDark'), onclick: toggleTheme }));
}

function refreshStorageNotice() {
  if (!$notice) return;
  $notice.hidden = LS.durable || !A;
  redraw($notice, $notice.hidden ? null : [icon('warning', 16), h('span', null, t('storageFail')),
    btn(t('downloadCopy'), { icon: 'download', kind: 'sm', onclick: () => download(P.slug(A.project.name) + '.assessment.json', 'application/json', JSON.stringify(A, null, 2) + '\n') })]);
}

function tabBadge(v) {
  if (v === 'data') return A.data.length ? String(A.data.length) : '';
  if (v === 'transfers') return A.transfers.length ? String(A.transfers.length) : '';
  if (v === 'risks') return A.risks.length ? String(A.risks.length) : '';
  if (v === 'requirements') {
    const prog = P.progress(A);
    let a = 0;
    let tt = 0;
    for (const f of A.frameworks) if (P.inScope(A, f.id)) { a += prog[f.id].answered; tt += prog[f.id].total; }
    return tt ? a + '/' + tt : '';
  }
  return '';
}

function doneSteps() {
  const ok = Object.fromEntries(P.readiness(A).map((r) => [r.key, r.ok]));
  const isStarted = { transfers: A.transfers.length > 0, risks: A.risks.length > 0 };
  return new Set(Object.keys(DONE_WHEN).filter((v) => isStarted[v] !== false && DONE_WHEN[v].every((k) => ok[k])));
}

function tabKey(e) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const tabs = Array.from($tabs.querySelectorAll('[role=tab]'));
  const i = tabs.indexOf(e.currentTarget);
  const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
  if (next) { e.preventDefault(); next.click(); }
}

function renderTabs() {
  $nav.hidden = !inAssessment();
  $tabs.setAttribute('aria-label', t('tabsLabel'));
  $nav.setAttribute('aria-label', t('tabsLabel'));
  if ($nav.hidden) { $tabs.replaceChildren(); return; }
  const done = doneSteps();
  redraw($tabs, VIEWS.map((v) => {
    const badge = tabBadge(v);
    return h('button', {
      type: 'button', role: 'tab', class: 'tab' + (view === v ? ' on' : ''), 'aria-selected': view === v ? 'true' : 'false', tabindex: view === v ? '0' : '-1',
      onclick: () => go(v), onkeydown: tabKey
    }, t(TAB_KEYS[v]), badge ? h('span', { class: 'badge' }, badge) : null, done.has(v) ? [icon('check', 13), h('span', { class: 'sr' }, t('stepDone'))] : null);
  }));
}

function stepBar() {
  const isSkipped = (v) => v === 'transfers' && !A.frameworks.some((f) => f.id === 'law25-transfers' && P.inScope(A, f.id));
  const at = VIEWS.indexOf(view);
  const back = VIEWS.slice(0, at).reverse().find((v) => !isSkipped(v));
  const next = VIEWS.slice(at + 1).find((v) => !isSkipped(v));
  const step = (v, key, kind) => {
    const name = t(TAB_KEYS[v]);
    const b = btn(t(key, { name }), { kind, id: key, onclick: () => go(v) });
    if (key === 'nextStep') b.append(icon('next', 16)); else b.prepend(icon('back', 16));
    return b;
  };
  return h('nav', { class: 'steps', 'aria-label': t('stepsLabel') }, back ? step(back, 'backStep', 'ghost') : null, next ? step(next, 'nextStep', 'primary') : null);
}

function focusOn(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  el.scrollIntoView({ block: 'center' });
  const target = el.matches('input,textarea,select,button,[contenteditable]') ? el : el.querySelector('.seg-b,input:not([type=file]),textarea,select,button');
  if (target) target.focus({ preventScroll: true });
}

// Opens the first thing a readiness line is still waiting for
function goToOpen(key) {
  const spots = {
    project: () => ['project', A.project.name.trim() ? '#text-description' : '#p-name'],
    screened: () => {
      const f = A.frameworks.find((x) => P.applicability(A, x.id) === 'unknown');
      if (!f) return ['project', '#frameworks'];
      const q = f.data.screening.find((s) => !['yes', 'no'].includes(A.screening[f.id][s.id]));
      return ['screening', '#sc-' + f.id + '-' + q.id];
    },
    data: () => ['data', '#d-element'],
    answered: () => ['requirements', '#' + (openQuestions()[0] || 'answer-tools')],
    gaps: () => {
      const gap = A.frameworks.filter((f) => P.inScope(A, f.id)).flatMap((f) => P.items(f.data).map((it) => ({ f, it, answer: A.answers[f.id][it.id] })))
        .find((x) => isGap(x.answer.status) && !x.answer.note.trim() && !A.risks.some((r) => r.source === x.f.id + ':' + x.it.id));
      return ['requirements', gap ? '#req-' + gap.f.id + '-' + gap.it.id : '#answer-tools'];
    },
    transfers: () => {
      const open = A.transfers.find((x) => !x.adequate);
      return ['transfers', open ? '#transfer-' + open.id + ' .seg' : '#t-recipient'];
    },
    owners: () => {
      const risk = A.risks.find((r) => !r.owner && P.riskLevel(P.riskScore(r.residualLikelihood || r.likelihood, r.residualImpact || r.impact)) === 'high');
      return ['risks', risk ? '#owner-' + risk.id : '#r-title'];
    },
    decision: () => ['conclusion', '#decision'],
    privacy: () => ['conclusion', '#approver-privacy']
  };
  const [v, selector] = spots[key]();
  answerFilter = 'all';
  if (view !== v) go(v);
  focusOn(selector);
}

function refreshStatus() {
  if (!inAssessment()) return;
  renderHeader();
  renderTabs();
  if (view === 'conclusion') refreshApproval();
}

function render(top) {
  const y = window.scrollY;
  const active = document.activeElement;
  const fromTab = !!(active && active.getAttribute && active.getAttribute('role') === 'tab');
  document.title = (inAssessment() ? (A.project.name || t('untitled')) + ' - ' : '') + 'PIAno';
  renderHeader();
  renderTabs();
  refreshStorageNotice();
  let node;
  if (view === 'verify') node = verifyView();
  else if (!inAssessment()) { view = 'home'; node = homeView(); }
  else node = { project: projectView, screening: screeningView, data: dataView, requirements: requirementsView, transfers: transfersView, risks: risksView, conclusion: conclusionView, document: documentView }[view]();
  $main.className = 'view-' + view;
  put($main, h('h1', { class: 'sr', id: 'page-title' }, pageTitle()), node, inAssessment() ? stepBar() : null);
  window.scrollTo(0, top ? 0 : y);
  if (top) {
    const tab = $tabs.querySelector('[aria-selected="true"]');
    if (tab) $tabs.scrollLeft = tab.offsetLeft - ($tabs.clientWidth - tab.offsetWidth) / 2;
    if (tab && fromTab) tab.focus({ preventScroll: true });
    else $main.focus({ preventScroll: true });
  }
}

function rerender(focusSel) {
  render(false);
  if (focusSel) {
    const el = document.querySelector(focusSel);
    if (el) el.focus();
  }
}

function followOtherTab(e) {
  if (view === 'home' && e.key === 'piano.index') { rerender(); return; }
  if (!A || e.key !== 'piano.a.' + A.id || e.newValue === null) return;
  let r;
  try { r = P.sanitizeAssessment(JSON.parse(e.newValue)); } catch (err) { r = { ok: false }; }
  if (hasUnsavedChange || !r.ok) { toast(t('otherTab'), 'error'); return; }
  A = r.assessment;
  rerender();
}

function shortcut(e) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || !inAssessment()) return;
  const key = e.key.toLowerCase();
  if (key === 's') {
    e.preventDefault();
    saveNow();
    toast(LS.durable ? t('savedNow') : t('storageFail'), LS.durable ? '' : 'error');
  } else if (key === 'p' && view === 'document') {
    e.preventDefault();
    printReport();
  }
}

function init() {
  initPrefs();
  $header = h('header', { class: 'top' });
  $tabs = h('div', { class: 'tabs', role: 'tablist' });
  $nav = h('nav', null, $tabs);
  $notice = h('div', { class: 'notice', role: 'alert', hidden: true });
  $main = h('main', { id: 'main', tabindex: '-1' });
  const chrome = h('div', { class: 'chrome' }, $header, $nav, $notice);
  $app.append(chrome, $main, h('div', { id: 'toasts', 'aria-live': 'polite' }));
  const fit = () => document.documentElement.style.setProperty('--chrome', chrome.offsetHeight + 'px');
  if (window.ResizeObserver) new ResizeObserver(fit).observe(chrome);
  else window.addEventListener('resize', fit);
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* the editor reads div paragraphs too */ }
  window.addEventListener('beforeunload', saveNow);
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });
  document.addEventListener('keydown', shortcut);
  const failed = (msg) => {
    try { saveNow(); } catch (err) { /* the message below still matters */ }
    toast(t('failed', { msg: msg || '?' }), 'error');
  };
  window.addEventListener('error', (e) => failed(e.message));
  window.addEventListener('unhandledrejection', (e) => failed(e.reason && e.reason.message));
  window.addEventListener('storage', followOtherTab);
  render(true);
}

init();
