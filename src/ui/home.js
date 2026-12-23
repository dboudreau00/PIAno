const BUILTIN = (() => {
  try {
    return JSON.parse(document.getElementById('builtin-frameworks').textContent)
      .map((p) => P.validateFramework(p))
      .filter((r) => r.ok)
      .map((r) => r.framework);
  } catch (e) {
    return [];
  }
})();

function loadCustomPacks() {
  try {
    const v = JSON.parse(LS.get('piano.packs') || '[]');
    return Array.isArray(v) ? v.map((p) => P.validateFramework(p)).filter((r) => r.ok).map((r) => r.framework) : [];
  } catch (e) { return []; }
}

let customPacks = loadCustomPacks();
const newDraft = { name: '', picks: new Set(BUILTIN.map((f) => f.id)) };

function availablePacks() {
  const ids = new Set(BUILTIN.map((f) => f.id));
  return BUILTIN.concat(customPacks.filter((f) => !ids.has(f.id)));
}

const isCustom = (id) => !BUILTIN.some((f) => f.id === id);

function loadDefaults() {
  try {
    const v = JSON.parse(LS.get('piano.defaults') || 'null');
    return v ? P.cleanDefaults(v) : null;
  } catch (e) { return null; }
}

function createAssessment() {
  const name = P.cleanText(newDraft.name, 200).trim();
  if (!name) { toast(t('nameFirst'), 'error'); return; }
  const picks = availablePacks().filter((f) => newDraft.picks.has(f.id));
  if (!picks.length) { toast(t('pickOne'), 'error'); return; }
  A = P.newAssessment({ frameworks: picks, name, lang, now: now(), custom: picks.filter((f) => isCustom(f.id)).map((f) => f.id), defaults: loadDefaults() });
  persist(A);
  newDraft.name = '';
  go('project');
}

function keepPack(pack) {
  customPacks = customPacks.filter((f) => f.id !== pack.id).concat([pack]);
  LS.set('piano.packs', JSON.stringify(customPacks));
}

async function importFramework(data) {
  const r = P.validateFramework(data);
  if (!r.ok) { await errorList(t('problemsFramework'), r.errors); return; }
  keepPack(r.framework);
  newDraft.picks.add(r.framework.id);
  toast(t('frameworkAdded', { name: tx(r.framework.title) }));
  rerender();
}

async function importAssessment(data) {
  const r = P.sanitizeAssessment(data);
  if (!r.ok) { await errorList(t('problemsAssessment'), r.errors); return; }
  if (loadIndex().some((x) => x.id === r.assessment.id)) {
    const ok = await confirmDialog(t('replaceTitle'), t('replaceText'), t('replace'), 'danger');
    if (!ok) return;
  }
  persist(r.assessment);
  toast(t('imported', { name: r.assessment.project.name || t('untitled') }));
  openAssessment(r.assessment.id);
}

async function restoreBackup(data) {
  const r = P.readBackup(data);
  if (!r.ok) { await errorList(t('problemsBackup'), r.errors.length ? r.errors : [t('emptyBackup')]); return; }
  const here = new Set(loadIndex().map((x) => x.id));
  const known = r.assessments.filter((a) => here.has(a.id));
  const choice = await openDialog(t('restoreTitle'), h('div', { class: 'stack' },
    h('p', null, t('restoreText', { n: r.assessments.length, m: known.length })),
    r.errors.length ? h('div', null, h('p', { class: 'strong' }, t('restoreSkipped')), h('ul', { class: 'errs' }, r.errors.slice(0, 8).map((e) => h('li', null, e)))) : null),
  known.length
    ? [{ label: t('cancel'), value: null }, { label: t('restoreReplace'), value: 'replace', kind: 'danger' }, { label: t('restoreKeep'), value: 'keep', kind: 'primary' }]
    : [{ label: t('cancel'), value: null }, { label: t('restore'), value: 'keep', kind: 'primary' }]);
  if (!choice) return;
  const wanted = r.assessments.filter((a) => choice === 'replace' || !here.has(a.id));
  wanted.forEach(persist);
  r.packs.forEach(keepPack);
  if (r.defaults && !loadDefaults()) LS.set('piano.defaults', JSON.stringify(r.defaults));
  toast(t('restored', { n: wanted.length }));
  rerender();
}

async function importAny(file) {
  try {
    const data = JSON.parse(await readFile(file, 64 * 1024 * 1024));
    const schema = data && data.schema;
    if (schema === P.BACKUP_SCHEMA) await restoreBackup(data);
    else if (schema === P.FRAMEWORK_SCHEMA) await importFramework(data);
    else await importAssessment(data);
  } catch (e) {
    toast(e instanceof SyntaxError ? t('badJson') : e.message, 'error');
  }
}

function backUpAll() {
  const saved = loadIndex().map((x) => LS.get('piano.a.' + x.id)).filter(Boolean).map((raw) => JSON.parse(raw));
  download('piano-backup-' + new Date(now()).toISOString().slice(0, 10) + '.json', 'application/json', P.buildBackup(saved, customPacks, loadDefaults(), now()));
}

function duplicateSaved(x) {
  try {
    const r = P.sanitizeAssessment(JSON.parse(LS.get('piano.a.' + x.id)));
    if (!r.ok) { errorList(t('badSaved'), r.errors); return; }
    const copy = P.duplicateAssessment(r.assessment, { name: t('copyOf', { name: x.name || t('untitled') }), now: now() });
    persist(copy);
    openAssessment(copy.id);
  } catch (e) {
    toast(t('gone'), 'error');
  }
}

function packOption(fw) {
  const id = 'pick-' + fw.id;
  const cb = h('input', { type: 'checkbox', id, checked: newDraft.picks.has(fw.id), onchange: (e) => { if (e.target.checked) newDraft.picks.add(fw.id); else newDraft.picks.delete(fw.id); } });
  return h('label', { class: 'pack', for: id },
    cb,
    h('span', { class: 'pack-main' },
      h('span', { class: 'pack-title' }, tx(fw.title)),
      h('span', { class: 'pack-law muted small' }, tx(fw.law)),
      h('span', { class: 'chips' }, chip(lbl('obligation', fw.obligation), 'ob ' + fw.obligation), chip(t('questions', { n: P.items(fw).length })), isCustom(fw.id) ? chip(t('customPack')) : null)));
}

function homeView() {
  const idx = loadIndex();
  const nameEl = h('input', { id: 'new-name', type: 'text', maxlength: 200, 'aria-label': t('projectName'), placeholder: t('projectName'), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); createAssessment(); } } });
  nameEl.value = newDraft.name;
  nameEl.addEventListener('input', () => { newDraft.name = nameEl.value; });

  const rows = idx.map((x) => h('tr', null,
    h('td', null, h('strong', null, x.name || t('untitled'))),
    h('td', null, x.org || ''),
    h('td', null, statusChip(x.status)),
    h('td', { class: 'muted small' }, x.updated ? new Date(x.updated).toLocaleString(lang === 'fr' ? 'fr-CA' : 'en-CA') : ''),
    h('td', { class: 'right nowrap' },
      btn(t('open'), { onclick: () => openAssessment(x.id) }),
      btn('', { icon: 'copy', label: t('duplicateName', { name: x.name || t('untitled') }), title: t('duplicate'), kind: 'ghost', onclick: () => duplicateSaved(x) }),
      btn('', { icon: 'download', label: t('downloadName', { name: x.name || t('untitled') }), title: t('downloadCopy'), kind: 'ghost', onclick: () => exportSaved(x.id) }),
      btn('', { icon: 'trash', label: t('deleteName', { name: x.name || t('untitled') }), title: t('delete'), kind: 'ghost', onclick: () => deleteSaved(x) }))));

  return h('div', { class: 'home stack' },
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, t('newTitle')), LIBRARY.sample ? btn(t('openSample'), { icon: 'sample', kind: 'ghost', onclick: openSample }) : null),
      h('p', { class: 'muted' }, t('chooseFrameworks')),
      h('div', { class: 'packs' }, availablePacks().map(packOption)),
      h('div', { class: 'rowline' }, h('div', { class: 'grow' }, nameEl), btn(t('create'), { kind: 'primary', icon: 'plus', onclick: createAssessment })),
      h('div', { class: 'rowline small muted sub-row' }, h('span', { class: 'grow' }, t('frameworkFileHelp')), filePicker(t('importFramework'), importAny, { kind: 'ghost' }))),
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, t('saved')), h('span', { class: 'chips' },
        filePicker(t('importAssessment'), importAny, { kind: 'ghost' }), rows.length ? btn(t('backupAll'), { icon: 'download', kind: 'ghost', onclick: backUpAll }) : null)),
      rows.length ? tableWrap([t('colAssessment'), t('colOrg'), t('colStatus'), t('colUpdated'), ''], rows) : h('p', { class: 'muted' }, t('nothingSaved'))),
    h('p', { class: 'foot muted small' }, t('footer', { v: P.VERSION })));
}

function exportSaved(id) {
  const raw = LS.get('piano.a.' + id);
  if (!raw) { toast(t('gone'), 'error'); return; }
  try {
    const a = JSON.parse(raw);
    download(P.slug(a.project && a.project.name) + '.assessment.json', 'application/json', JSON.stringify(a, null, 2) + '\n');
  } catch (e) {
    toast(t('gone'), 'error');
  }
}

async function deleteSaved(x) {
  const ok = await confirmDialog(t('deleteTitle'), t('deleteText', { name: x.name || t('untitled') }), t('delete'), 'danger');
  if (!ok) return;
  removeAssessment(x.id);
  if (A && A.id === x.id) A = null;
  rerender();
}
