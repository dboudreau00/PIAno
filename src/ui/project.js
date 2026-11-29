let addPick = '';

function projectView() {
  const p = A.project;
  const present = new Set(A.frameworks.map((f) => f.id));
  const options = availablePacks().filter((f) => !present.has(f.id));
  if (!options.some((f) => f.id === addPick)) addPick = options.length ? options[0].id : '';

  const fwRows = A.frameworks.map((f) => h('div', { class: 'fwrow' },
    h('div', { class: 'grow' },
      h('strong', null, tx(f.data.title)),
      h('div', { class: 'muted small' }, tx(f.data.law)),
      h('div', { class: 'chips' }, chip(lbl('obligation', f.data.obligation), 'ob ' + f.data.obligation), appliesChip(A, f.id), f.custom ? chip(t('customPack')) : null)),
    btn('', { icon: 'trash', kind: 'ghost', label: t('removeName', { name: tx(f.data.title) }), onclick: async () => {
      const ok = await confirmDialog(t('removeFrameworkTitle'), t('removeFrameworkText'), t('remove'), 'danger');
      if (ok && act(() => P.removeFramework(A, f.id))) rerender();
    } })));

  return h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('h2', null, t('projectCard')),
      h('div', { class: 'grid2' },
        field(t('name'), input(p, 'name', { max: 200, label: t('projectName'), after: renderHeader })),
        field(t('org'), input(p, 'org', { max: 200 })),
        field(t('owner'), input(p, 'owner', { max: 200 })),
        field(t('privacyOfficer'), input(p, 'privacyOfficer', { max: 200 })),
        field(t('launch'), input(p, 'launch', { type: 'date', max: 10 }))),
      h('div', { class: 'grid2' },
        field(t('description'), area(p, 'description', { rows: 5, max: 20000, label: t('description') }), t('descriptionHint')),
        field(t('purpose'), area(p, 'purpose', { rows: 5, max: 4000, label: t('purpose') }), t('purposeHint')))),
    h('section', { class: 'card', id: 'frameworks' }, h('h2', null, t('frameworksCard')),
      fwRows.length ? h('div', { class: 'rows' }, fwRows) : h('p', { class: 'muted' }, t('noFrameworks')),
      options.length
        ? h('div', { class: 'rowline' },
          h('div', { class: 'grow' }, select(options.map((f) => [f.id, tx(f.title)]), addPick, (v) => { addPick = v; }, { label: t('addFramework') })),
          btn(t('add'), { icon: 'plus', onclick: () => {
            const fw = availablePacks().find((f) => f.id === addPick);
            if (fw && act(() => P.addFramework(A, fw, isCustom(fw.id)))) rerender();
          } }))
        : h('p', { class: 'muted small' }, t('allAdded'))));
}

function screeningQuestion(f, s) {
  const store = A.screening[f.id];
  return h('div', { class: 'req' },
    h('p', { class: 'req-q' }, tx(s.q)),
    tx(s.help) ? h('p', { class: 'muted small' }, tx(s.help)) : null,
    seg(P.SCREEN.map((v) => [v, lbl('screen', v)]), () => store[s.id], (v) => { store[s.id] = v; }, {
      label: tx(s.q),
      after: () => { put(document.getElementById('ap-' + f.id), appliesChip(A, f.id)); refreshStatus(); }
    }));
}

function screeningView() {
  if (!A.frameworks.length) return h('section', { class: 'card empty' }, h('p', null, t('noFrameworks')));
  return h('div', { class: 'stack' }, A.frameworks.map((f) => h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('h2', null, tx(f.data.title)), h('span', { class: 'chips' }, chip(lbl('obligation', f.data.obligation), 'ob ' + f.data.obligation), h('span', { id: 'ap-' + f.id }, appliesChip(A, f.id)))),
    h('p', { class: 'muted small' }, tx(f.data.law)),
    paras(tx(f.data.summary)),
    h('p', { class: 'small rule' }, f.data.rule === 'all' ? t('ruleAll') : t('ruleAny')),
    h('div', { class: 'reqs' }, f.data.screening.map((s) => screeningQuestion(f, s))),
    tx(f.data.disclaimer) ? h('p', { class: 'muted small' }, tx(f.data.disclaimer)) : null)));
}
