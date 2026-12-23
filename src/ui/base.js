const P = window.PIAno;
const NS = 'http://www.w3.org/2000/svg';
const now = () => Date.now();
let A = null;
let view = 'home';
let theme = 'dark';
let lang = 'en';

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === undefined || kid === null || kid === false) continue;
    el.append(kid);
  }
  return el;
}

const shown = (kids) => kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false);

function put(el, ...kids) {
  el.replaceChildren(...shown(kids));
}

// Like put, for parts redrawn while someone works: an element that would look the same stays in place,
// so a click on it is not lost, and an element that changes hands the focus on
function redraw(el, ...kids) {
  const next = shown(kids);
  next.forEach((node, i) => {
    const old = el.childNodes[i];
    if (!old) { el.append(node); return; }
    if (old.isEqualNode(node)) return;
    const hadFocus = old === document.activeElement;
    old.replaceWith(node);
    if (hadFocus) node.focus({ preventScroll: true });
  });
  while (el.childNodes.length > next.length) el.lastChild.remove();
}

let isPointerDown = false;
const waiting = new Set();

function pointerReleased() {
  isPointerDown = false;
  waiting.forEach((fn) => setTimeout(fn, 0));
  waiting.clear();
}

window.addEventListener('pointerdown', () => { isPointerDown = true; }, true);
window.addEventListener('pointerup', pointerReleased, true);
window.addEventListener('pointercancel', pointerReleased, true);
// A list opened by the browser can take the release for itself
window.addEventListener('pointermove', (e) => { if (isPointerDown && !e.buttons) pointerReleased(); }, true);

// Leaving a field may move or redraw what is being pressed, which would lose the click, so that work waits for it
function afterClick(fn) {
  if (isPointerDown) waiting.add(fn);
  else setTimeout(fn, 0);
}

const ICONS = {
  logo: 'M3 5h18v14H3zM7.5 5v14M12 5v14M16.5 5v14M6 5v8h3V5M10.5 5v8h3V5M15 5v8h3V5',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  download: 'M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14',
  upload: 'M12 16V5M7.5 9L12 4.5 16.5 9M5 20h14',
  shield: 'M12 3l8 3v6c0 5-3.4 7.8-8 9-4.6-1.2-8-4-8-9V6z',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  circle: 'M12 6a6 6 0 100 12 6 6 0 000-12z',
  copy: 'M8 8h11v12H8zM5 16V4h11',
  print: 'M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9z',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  back: 'M15 6l-6 6 6 6',
  next: 'M9 6l6 6-6 6',
  bold: 'M7 5h6a3.5 3.5 0 010 7H7zM7 12h7a3.5 3.5 0 010 7H7z',
  italic: 'M10 5h8M6 19h8M14 5l-4 14',
  bullets: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  numbers: 'M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 14.6c0-1.7 2.7-1.7 2.7 0 0 1.3-2.7 2-2.7 3.4h2.8',
  heading: 'M6 5v14M18 5v14M6 12h12',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5',
  sheet: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9h.01',
  list: 'M4 7l1.5 1.5L8 6M11 7.5h9M4 15l1.5 1.5L8 14M11 15.5h9',
  warning: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  sample: 'M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2zM12 6v14'
};

function icon(name, size) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size || 16));
  svg.setAttribute('height', String(size || 16));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'i');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', ICONS[name] || '');
  svg.append(p);
  return svg;
}

function btn(label, o) {
  const x = o || {};
  return h('button', {
    type: 'button', class: 'btn' + (x.kind ? ' ' + x.kind : ''), id: x.id, title: x.title, disabled: x.disabled, onclick: x.onclick,
    'aria-label': x.label, 'aria-pressed': x.pressed
  }, x.icon ? icon(x.icon) : null, label ? h('span', null, label) : null);
}

const localDay = (ms) => {
  const d = new Date(ms);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

const chip = (text, kind) => h('span', { class: 'chip' + (kind ? ' ' + kind : '') }, text);

function paras(text) {
  return String(text || '').split(/\n{2,}/).filter((x) => x.trim()).map((p) => h('p', null, p.split('\n').flatMap((line, i) => (i ? [h('br'), line] : [line]))));
}

const LS = (() => {
  const mem = new Map();
  let durable = true;
  return {
    get(k) {
      if (mem.has(k)) return mem.get(k);
      try { return localStorage.getItem(k); } catch (e) { durable = false; return null; }
    },
    set(k, v) {
      try { localStorage.setItem(k, v); mem.delete(k); durable = mem.size === 0; return true; } catch (e) { mem.set(k, v); durable = false; return false; }
    },
    del(k) {
      try { localStorage.removeItem(k); } catch (e) { durable = false; }
      mem.delete(k);
    },
    get durable() { return durable; }
  };
})();

function loadIndex() {
  try {
    const v = JSON.parse(LS.get('piano.index') || '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string') : [];
  } catch (e) { return []; }
}

function persist(a) {
  LS.set('piano.a.' + a.id, JSON.stringify(a));
  const idx = loadIndex().filter((x) => x.id !== a.id);
  idx.unshift({ id: a.id, name: a.project.name, org: a.project.org, status: P.status(a), updated: a.updatedAt });
  idx.sort((x, y) => String(y.updated).localeCompare(String(x.updated)));
  LS.set('piano.index', JSON.stringify(idx));
  refreshStorageNotice();
}

function removeAssessment(id) {
  LS.del('piano.a.' + id);
  LS.set('piano.index', JSON.stringify(loadIndex().filter((x) => x.id !== id)));
}

// Another tab may hold a newer copy, so this one is written only when something changed here
let hasUnsavedChange = false;
let saveTimer = 0;

function markChanged() {
  if (!A) return;
  A.updatedAt = new Date().toISOString();
  hasUnsavedChange = true;
}

function touch() {
  if (!A) return;
  markChanged();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveNow(); refreshStatus(); }, 250);
}

function saveNow() {
  clearTimeout(saveTimer);
  if (!A || !hasUnsavedChange) return;
  hasUnsavedChange = false;
  persist(A);
}

function act(fn) {
  try {
    const r = fn();
    markChanged();
    saveNow();
    return r === undefined ? true : r;
  } catch (e) {
    toast(tErr(e && e.message ? e.message : String(e)), 'error');
    return false;
  }
}

function toast(msg, kind, action) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = h('div', { class: 'toast ' + (kind || ''), role: kind === 'error' ? 'alert' : 'status' }, h('span', null, msg),
    action ? btn(action.label, { kind: 'sm', onclick: () => { el.remove(); action.onclick(); } }) : null);
  box.append(el);
  let timer = 0;
  const leave = () => { timer = setTimeout(() => el.remove(), action ? 10000 : kind === 'error' ? 7000 : 3200); };
  const stay = () => clearTimeout(timer);
  el.addEventListener('mouseenter', stay);
  el.addEventListener('mouseleave', leave);
  el.addEventListener('focusin', stay);
  el.addEventListener('focusout', leave);
  leave();
}

function offerUndo(message, restore) {
  const id = A.id;
  toast(message, '', { label: t('undo'), onclick: () => { if (A && A.id === id && act(restore)) rerender(); } });
}

function removeWithUndo(listName, item, name) {
  const removed = act(() => P.removeItem(A, listName, item.id));
  if (!removed || !removed.item) return;
  rerender();
  offerUndo(t('removed', { name }), () => { P.restoreItem(A, removed); });
}

function openDialog(title, content, buttons) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dlg', 'aria-label': title });
    let done = false;
    const close = (v) => {
      if (done) return;
      done = true;
      dlg.close();
      dlg.remove();
      resolve(v);
    };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(null); });
    dlg.append(
      h('h2', null, title),
      h('div', { class: 'dlg-body' }, typeof content === 'function' ? content(close) : content),
      h('div', { class: 'dlg-actions' }, buttons.map((b) => btn(b.label, { kind: b.kind, id: b.id, disabled: b.disabled, onclick: () => close(typeof b.value === 'function' ? b.value() : b.value) })))
    );
    document.body.append(dlg);
    dlg.showModal();
    const first = dlg.querySelector('[data-focus]') || dlg.querySelector('.dlg-actions .btn.primary') || dlg.querySelector('.dlg-actions .btn');
    if (first) first.focus();
  });
}

const chooseDialog = (title, options) =>
  openDialog(title, (close) => h('div', { class: 'choices' }, options.map(([value, label], i) => {
    const b = btn(label, { onclick: () => close(value) });
    if (i === 0) b.dataset.focus = '';
    return b;
  })), [{ label: t('cancel'), value: null }]);

const confirmDialog = (title, text, label, kind) =>
  openDialog(title, h('p', null, text), [{ label: t('cancel'), value: false }, { label: label, value: true, kind: kind || 'primary' }]).then((v) => v === true);

function errorList(title, errors) {
  return openDialog(title, h('ul', { class: 'errs' }, errors.slice(0, 12).map((e) => h('li', null, e)), errors.length > 12 ? h('li', null, t('andMore', { n: errors.length - 12 })) : null),
    [{ label: t('close'), value: true, kind: 'primary' }]);
}

function download(name, mime, data) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(t('downloaded', { name }));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = h('textarea', { 'aria-hidden': 'true', class: 'sr' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (err) { /* nothing else to try */ }
    ta.remove();
  }
  toast(t('copied'));
}

async function readFile(file, max) {
  if (file.size > (max || 8 * 1024 * 1024)) throw new Error(t('tooLarge'));
  return file.text();
}

function field(label, control, hint, cls) {
  return h('label', { class: 'field' + (cls ? ' ' + cls : '') }, h('span', { class: 'lbl' }, label), control, hint ? h('span', { class: 'hint' }, hint) : null);
}

function input(obj, key, o) {
  const x = o || {};
  const el = h('input', { type: x.type || 'text', maxlength: x.max || 200, placeholder: x.placeholder, 'aria-label': x.label, class: x.class, inputmode: x.inputmode, id: x.id, spellcheck: x.spellcheck });
  el.value = obj[key] == null ? '' : obj[key];
  el.addEventListener('input', () => {
    obj[key] = P.cleanText(el.value, x.max || 200);
    if (!x.isDraft) touch();
    if (x.after) x.after();
  });
  return el;
}

function area(obj, key, o) {
  const x = o || {};
  const el = h('textarea', { rows: x.rows || 3, maxlength: x.max || 4000, placeholder: x.placeholder, 'aria-label': x.label, id: x.id });
  el.value = obj[key] == null ? '' : obj[key];
  el.addEventListener('input', () => {
    obj[key] = P.cleanText(el.value, x.max || 4000);
    if (!x.isDraft) touch();
    if (x.after) x.after();
  });
  return el;
}

const GROWS_ALONE = !!(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'));

// Going to another window also fires blur, but the field keeps the focus and the caret for when the person comes back
const isWindowSwitch = () => !document.hasFocus();

function fitHeight(el) {
  if (GROWS_ALONE || !el.offsetParent) return;
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
}

function growing(el) {
  el.classList.add('grows');
  el.addEventListener('input', () => fitHeight(el));
  if (!GROWS_ALONE) requestAnimationFrame(() => fitHeight(el));
  return el;
}

window.addEventListener('resize', () => document.querySelectorAll('.grows').forEach(fitHeight));

// One line of text that wraps instead of being cut off
function cell(obj, key, o) {
  const x = o || {};
  const el = growing(h('textarea', { rows: 1, maxlength: x.max || 200, placeholder: x.placeholder, 'aria-label': x.label, class: x.class, id: x.id }));
  let lastName = obj[key];
  el.value = obj[key] == null ? '' : obj[key];
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !x.hasLines) { e.preventDefault(); el.blur(); } });
  el.addEventListener('input', () => {
    obj[key] = P.cleanText(x.hasLines ? el.value : el.value.replace(/[\r\n]+/g, ' '), x.max || 200);
    touch();
    if (x.after) x.after();
  });
  if (x.isRequired) {
    el.addEventListener('blur', () => {
      if (isWindowSwitch()) return;
      if (obj[key].trim()) { lastName = obj[key]; return; }
      obj[key] = lastName;
      el.value = lastName;
      touch();
      if (x.after) x.after();
    });
  }
  return el;
}

function select(options, value, onchange, o) {
  const x = o || {};
  const el = h('select', { 'aria-label': x.label, class: x.class, id: x.id }, options.map((p) => h('option', { value: p[0] }, p[1])));
  el.value = value;
  el.addEventListener('change', () => onchange(el.value));
  return el;
}

function seg(options, get, set, o) {
  const x = o || {};
  return h('div', { class: 'seg', role: 'group', 'aria-label': x.label },
    options.map(([v, l]) => h('button', {
      type: 'button', class: 'seg-b s-' + v, 'data-v': v, 'aria-pressed': get() === v ? 'true' : 'false', disabled: x.disabled,
      onclick: (e) => {
        set(get() === v && x.toggle !== false ? '' : v);
        touch();
        for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', b.dataset.v === get() ? 'true' : 'false');
        if (x.after) x.after();
      }
    }, l)));
}

function filePicker(label, onfile, o) {
  const x = o || {};
  const el = h('input', { type: 'file', accept: x.accept || '.json,application/json', class: 'sr', tabindex: '-1', 'aria-hidden': 'true' });
  el.addEventListener('change', () => {
    if (el.files && el.files[0]) onfile(el.files[0]);
    el.value = '';
  });
  return h('span', null, btn(label, { icon: x.icon || 'upload', kind: x.kind, onclick: () => el.click() }), el);
}

const labelled = (key, value) => (value ? t(key) + (lang === 'fr' ? ' : ' : ': ') + value : '');

const tableWrap = (heads, rows) => h('div', { class: 'tblwrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, heads.map((x) => h('th', null, x)))), h('tbody', null, rows)));

function levelChip(l, i) {
  const lv = P.riskLevel(P.riskScore(l, i));
  return lv ? chip(lbl('level', lv) + ' ' + l + 'x' + i, 'lvl ' + lv) : chip(t('notRated'));
}

function statusChip(st) {
  return chip(lbl('status', st), 'state ' + st);
}

function appliesChip(a, id) {
  const ap = P.applicability(a, id);
  return chip(lbl('applies', ap), 'ap ' + ap);
}
