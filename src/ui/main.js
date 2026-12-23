const $app = document.getElementById('app');
let $header;
let $tabs;
let $notice;
let $main;

const VIEWS = ['project', 'screening', 'data', 'requirements', 'transfers', 'risks', 'conclusion', 'report'];
const TAB_KEYS = { project: 'tabProject', screening: 'tabScreening', data: 'tabData', requirements: 'tabRequirements', transfers: 'tabTransfers', risks: 'tabRisks', conclusion: 'tabConclusion', report: 'tabReport' };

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
  view = P.status(A) === 'approved' ? 'report' : 'project';
  render(true);
}

function inAssessment() {
  return !!A && VIEWS.includes(view);
}

function renderHeader() {
  const inside = inAssessment();
  put($header,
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
  put($notice, $notice.hidden ? null : [icon('warning', 16), h('span', null, t('storageFail')),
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

function tabKey(e) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const tabs = Array.from($tabs.querySelectorAll('[role=tab]'));
  const i = tabs.indexOf(e.currentTarget);
  const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
  if (next) { e.preventDefault(); next.click(); }
}

function renderTabs() {
  if (!inAssessment()) { $tabs.hidden = true; $tabs.replaceChildren(); return; }
  $tabs.hidden = false;
  put($tabs, VIEWS.map((v) => {
    const badge = tabBadge(v);
    return h('button', {
      type: 'button', role: 'tab', class: 'tab' + (view === v ? ' on' : ''), 'aria-selected': view === v ? 'true' : 'false', tabindex: view === v ? '0' : '-1',
      onclick: () => go(v), onkeydown: tabKey
    }, t(TAB_KEYS[v]), badge ? h('span', { class: 'badge' }, badge) : null);
  }));
}

function refreshStatus() {
  if (!inAssessment()) return;
  const focusTab = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('role') === 'tab';
  renderHeader();
  renderTabs();
  if (focusTab) { const tb = $tabs.querySelector('[aria-selected="true"]'); if (tb) tb.focus(); }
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
  else node = { project: projectView, screening: screeningView, data: dataView, requirements: requirementsView, transfers: transfersView, risks: risksView, conclusion: conclusionView, report: reportView }[view]();
  $main.replaceChildren(node);
  window.scrollTo(0, top ? 0 : y);
  if (top) {
    const tab = fromTab ? $tabs.querySelector('[aria-selected="true"]') : null;
    if (tab) tab.focus();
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

function init() {
  initPrefs();
  $header = h('header', { class: 'top' });
  $tabs = h('nav', { class: 'tabs', role: 'tablist', 'aria-label': t('tabsLabel') });
  $notice = h('div', { class: 'notice', role: 'alert', hidden: true });
  $main = h('main', { id: 'main', tabindex: '-1' });
  const chrome = h('div', { class: 'chrome' }, $header, $tabs, $notice);
  $app.append(chrome, $main, h('div', { id: 'toasts', 'aria-live': 'polite' }));
  const fit = () => document.documentElement.style.setProperty('--chrome', chrome.offsetHeight + 'px');
  if (window.ResizeObserver) new ResizeObserver(fit).observe(chrome);
  else window.addEventListener('resize', fit);
  window.addEventListener('beforeunload', saveNow);
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });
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
