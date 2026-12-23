const riskDraft = { title: '', likelihood: '2', impact: '2', measures: '', owner: '', due: '' };

function matrixGrid(residual) {
  const grid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const r of A.risks) {
    const l = residual ? r.residualLikelihood || r.likelihood : r.likelihood;
    const i = residual ? r.residualImpact || r.impact : r.impact;
    if (l && i) grid[3 - l][i - 1]++;
  }
  const cells = [h('span', { class: 'mx-corner' }, t('likelihood') + ' / ' + t('impact'))];
  for (let j = 1; j <= 3; j++) cells.push(h('span', { class: 'mx-head' }, lbl('impact', j)));
  grid.forEach((row, k) => {
    const l = 3 - k;
    cells.push(h('span', { class: 'mx-head' }, lbl('likelihood', l)));
    row.forEach((n, j) => cells.push(h('span', { class: 'mx-cell ' + P.riskLevel(l * (j + 1)), role: 'img', 'aria-label': lbl('likelihood', l) + ', ' + lbl('impact', j + 1) + ': ' + n }, n ? String(n) : '')));
  });
  return h('div', { class: 'matrix-wrap' }, h('h3', null, residual ? t('after') : t('before')), h('div', { class: 'matrix' }, cells));
}

function refreshMatrix() {
  const el = document.getElementById('matrix');
  if (el) put(el, matrixGrid(false), matrixGrid(true));
}

const levelOptions = (kind, blank) => (blank ? [['', t('notRated')]] : []).concat([1, 2, 3].map((n) => [String(n), lbl(kind, n)]));

function riskCard(r) {
  const head = h('span', { class: 'chips', id: 'rk-' + r.id });
  const paint = () => {
    put(head,
      chip(t('before') + ': ', 'plain'), levelChip(r.likelihood, r.impact),
      chip(t('after') + ': ', 'plain'), r.residualLikelihood && r.residualImpact ? levelChip(r.residualLikelihood, r.residualImpact) : chip(t('notRated')));
    refreshMatrix();
  };
  paint();
  const lv = (key, kind, blank) => select(levelOptions(kind, blank), r[key] ? String(r[key]) : '', (v) => { r[key] = v ? Number(v) : 0; touch(); paint(); }, { label: (key.startsWith('residual') ? t('after') + ', ' : '') + t(kind) + ', ' + r.id });
  const src = P.sourceLabel(A, r.source, lang);
  return h('article', { class: 'card sub risk', id: 'risk-' + r.id },
    h('div', { class: 'card-head' },
      h('span', { class: 'chips' }, chip(r.id, 'ref'), src ? chip(t('fromRequirement', { ref: src })) : null),
      head,
      btn('', { icon: 'trash', kind: 'ghost', label: t('removeRisk', { id: r.id }), onclick: () => removeWithUndo('risks', r, r.id) })),
    field(t('riskTitle'), input(r, 'title', { max: 400, label: t('riskTitle') + ' ' + r.id })),
    h('div', { class: 'grid4' },
      field(t('likelihood'), lv('likelihood', 'likelihood', false)),
      field(t('impact'), lv('impact', 'impact', false)),
      field(t('after') + ': ' + t('likelihood').toLowerCase(), lv('residualLikelihood', 'likelihood', true)),
      field(t('after') + ': ' + t('impact').toLowerCase(), lv('residualImpact', 'impact', true))),
    field(t('riskMeasures'), growing(area(r, 'measures', { rows: 2, max: 2000, label: t('riskMeasures') + ' ' + r.id }))),
    h('div', { class: 'grid3' },
      field(t('riskOwner'), input(r, 'owner', { max: 200, label: t('riskOwner') + ' ' + r.id, id: 'owner-' + r.id })),
      field(t('due'), input(r, 'due', { type: 'date', max: 10, label: t('due') + ' ' + r.id })),
      field(t('status'), select(P.RISK_STATUS.map((v) => [v, lbl('riskStatus', v)]), r.status, (v) => { r.status = v; touch(); }, { label: t('status') + ' ' + r.id }))));
}

function risksView() {
  const d = riskDraft;
  const add = () => {
    const ok = act(() => P.addRisk(A, { title: d.title, likelihood: Number(d.likelihood), impact: Number(d.impact), measures: d.measures, owner: d.owner, due: d.due }));
    if (ok) {
      Object.assign(d, { title: '', measures: '', owner: '', due: '' });
      rerender('#r-title');
    }
  };
  return h('div', { class: 'stack' },
    A.risks.length ? h('section', { class: 'card' }, h('h2', null, t('matrix')), h('div', { class: 'matrices', id: 'matrix' }, matrixGrid(false), matrixGrid(true))) : null,
    A.risks.length ? A.risks.map(riskCard) : h('section', { class: 'card' }, h('p', { class: 'muted' }, t('noRisks'))),
    h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', null, t('addRisk')), btn(t('chooseFromList'), { icon: 'list', id: 'pick-risks', onclick: pickCommonRisks })),
      field(t('riskTitle'), input(d, 'title', { max: 400, id: 'r-title', isDraft: true })),
      h('div', { class: 'grid4' },
        field(t('likelihood'), select(levelOptions('likelihood', false), d.likelihood, (v) => { d.likelihood = v; }, { label: t('likelihood') })),
        field(t('impact'), select(levelOptions('impact', false), d.impact, (v) => { d.impact = v; }, { label: t('impact') })),
        field(t('riskOwner'), input(d, 'owner', { max: 200, isDraft: true })),
        field(t('due'), input(d, 'due', { type: 'date', max: 10, isDraft: true }))),
      field(t('riskMeasures'), area(d, 'measures', { rows: 2, max: 2000, label: t('riskMeasures'), isDraft: true })),
      h('div', { class: 'rowline end' }, btn(t('addRisk'), { kind: 'primary', icon: 'plus', onclick: add }))));
}
