const dataDraft = { element: '', category: 'contact', sensitive: false, purpose: '', source: '', retention: '', location: '', access: '', recipients: '' };
const transferDraft = { recipient: '', country: '' };

function dataView() {
  const p = A.project;
  const d = dataDraft;
  const add = () => {
    if (act(() => P.addData(A, d))) {
      Object.assign(d, { element: '', sensitive: false, purpose: '', source: '', retention: '', location: '', access: '', recipients: '' });
      rerender('#d-element');
    }
  };
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
  const elementEl = input(d, 'element', { max: 200, id: 'd-element', placeholder: t('elementPlaceholder'), label: t('element') });
  elementEl.addEventListener('keydown', enter);
  const rows = A.data.map((x) => h('tr', null,
    h('td', null, h('strong', null, x.element), x.source ? h('div', { class: 'muted small' }, t('source') + ': ' + x.source) : null),
    h('td', null, lbl('category', x.category)),
    h('td', null, x.sensitive ? chip(t('sensitive'), 'lvl high') : ''),
    h('td', null, x.purpose),
    h('td', null, x.retention),
    h('td', null, x.location, x.access ? h('div', { class: 'muted small' }, t('access') + ': ' + x.access) : null),
    h('td', null, x.recipients),
    h('td', { class: 'right' }, btn('', { icon: 'trash', kind: 'ghost', label: t('removeName', { name: x.element }), onclick: () => { if (act(() => P.removeItem(A, 'data', x.id))) rerender(); } }))));
  const sens = A.data.filter((x) => x.sensitive).length;
  return h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('h2', null, t('proportionality')),
      h('div', { class: 'grid3' },
        field(t('people'), input(p, 'people', { max: 200, inputmode: 'numeric' })),
        field(t('medium'), select([['', ''], ...P.MEDIUM.map((m) => [m, lbl('medium', m)])], p.medium, (v) => { p.medium = v; touch(); }, { label: t('medium') })),
        field(t('storage'), area(p, 'storage', { rows: 2, max: 2000, label: t('storage') })))),
    h('section', { class: 'card', id: 'inventory' },
      h('div', { class: 'card-head' }, h('h2', null, t('inventory')), A.data.length ? chip(t('dataCount', { n: A.data.length, s: sens })) : null),
      rows.length ? tableWrap([t('element'), t('category'), t('sensitive'), t('purpose'), t('retention'), t('location'), t('recipients'), ''], rows) : h('p', { class: 'muted' }, t('noData')),
      h('div', { class: 'addform' },
        h('div', { class: 'grid3' },
          field(t('element'), elementEl),
          field(t('category'), select(P.CATEGORIES.map((c) => [c, lbl('category', c)]), d.category, (v) => { d.category = v; }, { label: t('category') })),
          h('label', { class: 'check field-check' }, h('input', { type: 'checkbox', checked: d.sensitive, onchange: (e) => { d.sensitive = e.target.checked; } }), h('span', null, t('sensitive')))),
        h('div', { class: 'grid3' },
          field(t('purpose'), input(d, 'purpose', { max: 200 })),
          field(t('source'), input(d, 'source', { max: 200 })),
          field(t('retention'), input(d, 'retention', { max: 200 })),
          field(t('location'), input(d, 'location', { max: 200 })),
          field(t('access'), input(d, 'access', { max: 200 })),
          field(t('recipients'), input(d, 'recipients', { max: 200 }))),
        h('div', { class: 'rowline end' }, btn(t('addData'), { kind: 'primary', icon: 'plus', onclick: add })))));
}

function transferCard(x) {
  return h('article', { class: 'card sub' },
    h('div', { class: 'card-head' },
      h('h3', null, x.recipient + (x.country ? ', ' + x.country : '')),
      btn('', { icon: 'trash', kind: 'ghost', label: t('removeName', { name: x.recipient }), onclick: () => { if (act(() => P.removeItem(A, 'transfers', x.id))) rerender(); } })),
    h('div', { class: 'grid3' },
      field(t('purpose'), input(x, 'purpose', { max: 200 })),
      field(t('dataSent'), input(x, 'data', { max: 200 })),
      field(t('sensitivity'), select(P.SENSITIVITY.map((v) => [v, lbl('sensitivity', v)]), x.sensitivity, (v) => { x.sensitivity = v; touch(); }, { label: t('sensitivity') }))),
    h('div', { class: 'grid2' },
      field(t('measures'), area(x, 'measures', { rows: 3, max: 2000, label: t('measures') })),
      field(t('legal'), area(x, 'legal', { rows: 3, max: 2000, label: t('legal') }))),
    h('div', { class: 'rowline' },
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.agreement, onchange: (e) => { x.agreement = e.target.checked; touch(); } }), h('span', null, t('agreement'))),
      h('span', { class: 'spacer' }),
      h('span', { class: 'lbl' }, t('conclusionLbl')),
      seg([['yes', lbl('adequate', 'yes')], ['no', lbl('adequate', 'no')]], () => x.adequate, (v) => { x.adequate = v; }, { label: t('conclusionLbl') + ', ' + x.recipient })));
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
      h('div', { class: 'rowline' },
        h('div', { class: 'grow' }, field(t('recipient'), input(d, 'recipient', { max: 200, id: 't-recipient' }))),
        h('div', { class: 'grow' }, field(t('country'), input(d, 'country', { max: 200 }))),
        btn(t('addTransfer'), { kind: 'primary', icon: 'plus', onclick: add }))),
    A.transfers.length ? A.transfers.map(transferCard) : h('p', { class: 'muted' }, t('noTransfers')));
}
