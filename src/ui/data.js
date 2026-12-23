const dataDraft = { element: '', category: 'contact', sensitive: false };
const transferDraft = { recipient: '', country: '' };

const DATA_COLUMNS = [['element', 17], ['category', 12], ['sensitive', 8], ['purpose', 14], ['source', 11], ['retention', 12], ['location', 11], ['access', 10], ['recipients', 10]];

function dataCell(x, key) {
  const label = t(key) + ', ' + x.element;
  if (key === 'category') return select(P.CATEGORIES.map((c) => [c, lbl('category', c)]), x.category, (v) => { x.category = v; touch(); }, { label });
  if (key === 'sensitive') return h('input', { type: 'checkbox', checked: x.sensitive, 'aria-label': label, onchange: (e) => { x.sensitive = e.target.checked; touch(); refreshDataCount(); } });
  return cell(x, key, { label, isRequired: key === 'element', class: key === 'element' ? 'strong' : '', placeholder: key === 'element' ? '' : t('eg_' + key) });
}

function dataTable() {
  const columns = h('colgroup', null, DATA_COLUMNS.map((c) => c[1]).concat(5).map((w) => { const col = h('col'); col.style.width = w + '%'; return col; }));
  return h('div', { class: 'tblwrap' }, h('table', { class: 'tbl grid-table' }, columns,
    h('thead', null, h('tr', null, DATA_COLUMNS.map((c) => h('th', { scope: 'col' }, t(c[0]))), h('th', null, h('span', { class: 'sr' }, t('remove'))))),
    h('tbody', null, A.data.map((x) => h('tr', null,
      DATA_COLUMNS.map((c) => h('td', { class: 'cell-' + c[0], 'data-label': t(c[0]) }, dataCell(x, c[0]))),
      h('td', { class: 'right' }, btn('', { icon: 'trash', kind: 'ghost sm', label: t('removeName', { name: x.element }), onclick: () => removeWithUndo('data', x, x.element) })))))));
}

const dataCountText = () => t('dataCount', { n: A.data.length, s: A.data.filter((x) => x.sensitive).length });

function refreshDataCount() {
  const el = document.getElementById('data-count');
  if (el) el.textContent = dataCountText();
}

function dataView() {
  const p = A.project;
  const d = dataDraft;
  const add = () => {
    if (act(() => P.addData(A, d))) {
      Object.assign(d, { element: '', sensitive: false });
      rerender('#d-element');
    }
  };
  const elementEl = input(d, 'element', { max: 200, id: 'd-element', placeholder: t('elementPlaceholder'), label: t('element'), isDraft: true });
  elementEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  return h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('h2', null, t('proportionality')),
      h('div', { class: 'grid3' },
        field(t('people'), input(p, 'people', { max: 200, inputmode: 'numeric' })),
        field(t('medium'), select([['', ''], ...P.MEDIUM.map((m) => [m, lbl('medium', m)])], p.medium, (v) => { p.medium = v; touch(); }, { label: t('medium') })),
        field(t('storage'), growing(area(p, 'storage', { rows: 2, max: 2000, label: t('storage') }))))),
    h('section', { class: 'card', id: 'inventory' },
      h('div', { class: 'card-head' }, h('h2', null, t('inventory')), h('span', { class: 'chips' },
        A.data.length ? h('span', { class: 'chip', id: 'data-count' }, dataCountText()) : null,
        btn(t('chooseFromList'), { icon: 'list', id: 'pick-data', onclick: pickCommonData }))),
      A.data.length ? dataTable() : null,
      h('div', { class: 'addline' },
        h('div', { class: 'grow' }, field(t('element'), elementEl)),
        h('div', { class: 'grow' }, field(t('category'), select(P.CATEGORIES.map((c) => [c, lbl('category', c)]), d.category, (v) => { d.category = v; }, { label: t('category') }))),
        h('label', { class: 'check field-check' }, h('input', { type: 'checkbox', checked: d.sensitive, onchange: (e) => { d.sensitive = e.target.checked; } }), h('span', null, t('sensitive'))),
        btn(t('addData'), { kind: 'primary', icon: 'plus', onclick: add }))));
}

function transferCard(x) {
  const title = h('h3');
  const refresh = () => { title.textContent = [x.recipient, x.country].filter(Boolean).join(', '); };
  refresh();
  return h('article', { class: 'card sub', id: 'transfer-' + x.id },
    h('div', { class: 'card-head' }, title,
      btn('', { icon: 'trash', kind: 'ghost', label: t('removeName', { name: x.recipient }), onclick: () => removeWithUndo('transfers', x, x.recipient) })),
    h('div', { class: 'grid2' },
      field(t('recipient'), cell(x, 'recipient', { label: t('recipient') + ', ' + x.id, isRequired: true, after: refresh })),
      field(t('country'), input(x, 'country', { max: 200, label: t('country') + ', ' + x.id, after: refresh }))),
    h('div', { class: 'grid3' },
      field(t('purpose'), cell(x, 'purpose', { label: t('purpose') })),
      field(t('dataSent'), cell(x, 'data', { label: t('dataSent') })),
      field(t('sensitivity'), select(P.SENSITIVITY.map((v) => [v, lbl('sensitivity', v)]), x.sensitivity, (v) => { x.sensitivity = v; touch(); }, { label: t('sensitivity') }))),
    h('div', { class: 'grid2' },
      field(t('measures'), growing(area(x, 'measures', { rows: 3, max: 2000, label: t('measures'), placeholder: t('eg_measures') }))),
      field(t('legal'), growing(area(x, 'legal', { rows: 3, max: 2000, label: t('legal'), placeholder: t('eg_legal') })))),
    h('div', { class: 'rowline' },
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.agreement, onchange: (e) => { x.agreement = e.target.checked; touch(); } }), h('span', null, t('agreement'))),
      h('span', { class: 'spacer' }),
      h('span', { class: 'lbl' }, t('conclusionLbl')),
      seg([['yes', lbl('adequate', 'yes')], ['no', lbl('adequate', 'no')]], () => x.adequate, (v) => { x.adequate = v; }, { label: t('conclusionLbl') + ', ' + x.recipient, after: refreshStatus })));
}

function transfersView() {
  const has = A.frameworks.some((f) => f.id === 'law25-transfers');
  if (!has) {
    const fw = availablePacks().find((f) => f.id === 'law25-transfers');
    return h('section', { class: 'card empty' }, h('p', null, t('transfersOff')),
      fw ? btn(t('addThatFramework'), { kind: 'primary', icon: 'plus', onclick: () => { if (act(() => P.addFramework(A, fw, false))) rerender(); } }) : null);
  }
  const d = transferDraft;
  const add = () => {
    if (act(() => P.addTransfer(A, d))) {
      Object.assign(d, { recipient: '', country: '' });
      rerender('#t-recipient');
    }
  };
  return h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('h2', null, t('transfersCard')),
      h('div', { class: 'addline' },
        h('div', { class: 'grow' }, field(t('recipient'), input(d, 'recipient', { max: 200, id: 't-recipient', isDraft: true }))),
        h('div', { class: 'grow' }, field(t('country'), input(d, 'country', { max: 200, isDraft: true }))),
        btn(t('addTransfer'), { kind: 'primary', icon: 'plus', onclick: add }))),
    A.transfers.length ? A.transfers.map(transferCard) : h('p', { class: 'muted' }, t('noTransfers')));
}
