const LIBRARY = (() => {
  try {
    return JSON.parse(document.getElementById('builtin-library').textContent);
  } catch (e) {
    return { elements: [], risks: [], sample: null };
  }
})();

function pickDialog(title, groups) {
  const chosen = new Set();
  const refreshAdd = () => {
    const add = document.getElementById('pick-add');
    add.disabled = chosen.size === 0;
    add.querySelector('span').textContent = chosen.size ? t('addCount', { n: chosen.size }) : t('add');
  };
  const pickRow = (x) => {
    const row = h('label', { class: 'pick' + (x.isListed ? ' is-listed' : '') },
      h('input', { type: 'checkbox', checked: x.isListed, disabled: x.isListed, onchange: (e) => { if (e.target.checked) chosen.add(x.id); else chosen.delete(x.id); refreshAdd(); } }),
      h('span', { class: 'pick-text' }, h('span', null, x.name), x.detail ? h('span', { class: 'muted small' }, x.detail) : null),
      x.isListed ? chip(t('alreadyListed')) : x.mark ? chip(x.mark) : null);
    row.dataset.text = P.fold(x.name + ' ' + (x.detail || ''));
    return row;
  };
  const body = () => {
    const lists = groups.map((g) => h('fieldset', { class: 'pick-group' }, h('legend', null, g.name), g.items.map(pickRow)));
    const none = h('p', { class: 'muted', hidden: true }, t('nothingFound'));
    const search = h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('search'), 'data-focus': '' });
    search.addEventListener('input', () => {
      const wanted = P.fold(search.value).trim();
      for (const list of lists) {
        const rows = Array.from(list.querySelectorAll('.pick'));
        rows.forEach((r) => { r.hidden = !r.dataset.text.includes(wanted); });
        list.hidden = rows.every((r) => r.hidden);
      }
      none.hidden = lists.some((x) => !x.hidden);
    });
    return h('div', { class: 'picker' }, search, h('div', { class: 'pick-lists' }, lists, none));
  };
  return openDialog(title, body, [{ label: t('cancel'), value: null }, { label: t('add'), value: () => Array.from(chosen), kind: 'primary', id: 'pick-add', disabled: true }]);
}

async function pickCommonData() {
  const listed = new Set(A.data.map((x) => P.fold(x.element)));
  const groups = P.CATEGORIES.map((c) => ({
    name: lbl('category', c),
    items: LIBRARY.elements.filter((x) => x.category === c).map((x) => ({ id: x.id, name: tx(x.name), mark: x.sensitive ? t('sensitive') : '', isListed: listed.has(P.fold(tx(x.name))) }))
  })).filter((g) => g.items.length);
  const ids = await pickDialog(t('commonData'), groups);
  if (!ids || !ids.length) return;
  const picked = LIBRARY.elements.filter((x) => ids.includes(x.id));
  if (act(() => { picked.forEach((x) => P.addData(A, { element: tx(x.name), category: x.category, sensitive: x.sensitive })); })) rerender();
}

async function pickCommonRisks() {
  const listed = new Set(A.risks.map((r) => P.fold(r.title)));
  const groups = LIBRARY.risks.map((g) => ({
    name: tx(g.name),
    items: g.items.map((x) => ({ id: x.id, name: tx(x.risk), detail: P.plainText(tx(x.measures)).replace(/\n- /g, '; ').replace(/^- /, ''), isListed: listed.has(P.fold(tx(x.risk))) }))
  }));
  const ids = await pickDialog(t('commonRisks'), groups);
  if (!ids || !ids.length) return;
  const picked = LIBRARY.risks.flatMap((g) => g.items).filter((x) => ids.includes(x.id));
  if (act(() => { picked.forEach((x) => P.addRisk(A, { title: tx(x.risk), measures: tx(x.measures) })); })) rerender();
}

function openSample() {
  const a = P.sampleAssessment(LIBRARY.sample, BUILTIN, lang, now());
  persist(a);
  openAssessment(a.id);
}
