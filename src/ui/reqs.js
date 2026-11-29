function riskAction(f, it) {
  const ans = A.answers[f.id][it.id];
  if (ans.status !== 'no' && ans.status !== 'partly') return null;
  const existing = A.risks.find((r) => r.source === f.id + ':' + it.id);
  if (existing) return chip(t('riskListed', { id: existing.id }), 'lvl medium');
  return btn(t('addAsRisk'), { icon: 'flag', kind: 'sm', onclick: () => {
    if (act(() => P.riskFromItem(A, f.id, it.id, lang))) { refreshRiskAction(f, it); refreshStatus(); }
  } });
}

function refreshRiskAction(f, it) {
  const el = document.getElementById('ra-' + f.id + '-' + it.id);
  if (el) put(el, riskAction(f, it));
}

function keybar(f, pg) {
  return h('div', { class: 'keybar', id: 'kb-' + f.id, 'aria-hidden': 'true' },
    Array.from({ length: pg.total }, (_, i) => h('span', { class: 'k' + (i < pg.answered ? ' on' : '') })));
}

function refreshProgress(f) {
  const el = document.getElementById('pg-' + f.id);
  const pg = P.progress(A)[f.id];
  if (el && pg) el.textContent = t('answered', { a: pg.answered, t: pg.total });
  const bar = document.getElementById('kb-' + f.id);
  if (bar && pg) bar.replaceWith(keybar(f, pg));
}

function requirementItem(f, it) {
  const ans = A.answers[f.id][it.id];
  const help = tx(it.help);
  return h('div', { class: 'req', id: 'req-' + f.id + '-' + it.id },
    h('p', { class: 'req-q' }, chip(tx(it.ref), 'ref'), ' ', tx(it.q)),
    help ? h('details', { class: 'help' }, h('summary', null, t('guidance')), h('p', null, help)) : null,
    h('div', { class: 'rowline' },
      seg(P.ANSWERS.map((v) => [v, lbl('answer', v)]), () => ans.status, (v) => { ans.status = v; }, {
        label: t('answerFor', { ref: tx(it.ref) }),
        after: () => { refreshRiskAction(f, it); refreshProgress(f); refreshStatus(); }
      }),
      h('div', { class: 'grow' }, input(ans, 'note', { max: 2000, placeholder: t('notePlaceholder'), label: t('notePlaceholder') + ', ' + tx(it.ref) })),
      h('span', { id: 'ra-' + f.id + '-' + it.id }, riskAction(f, it))));
}

function requirementsView() {
  const prog = P.progress(A);
  const scoped = A.frameworks.filter((f) => P.inScope(A, f.id));
  const out = A.frameworks.filter((f) => !P.inScope(A, f.id));
  if (!scoped.length) {
    return h('section', { class: 'card empty' }, h('p', null, A.frameworks.length ? t('noneApplies') : t('noFrameworks')));
  }
  return h('div', { class: 'stack' },
    scoped.map((f) => h('section', { class: 'card' },
      h('div', { class: 'card-head' },
        h('h2', null, tx(f.data.title)),
        h('span', { class: 'chips' }, chip(lbl('obligation', f.data.obligation), 'ob ' + f.data.obligation), appliesChip(A, f.id), h('span', { class: 'chip', id: 'pg-' + f.id }, t('answered', { a: prog[f.id].answered, t: prog[f.id].total })))),
      keybar(f, prog[f.id]),
      h('p', { class: 'muted small' }, tx(f.data.law)),
      P.applicability(A, f.id) === 'unknown' ? h('p', { class: 'note' }, t('screeningOpen')) : null,
      f.data.sections.map((s) => h('div', { class: 'section' }, h('h3', null, tx(s.title)), h('div', { class: 'reqs' }, s.items.map((it) => requirementItem(f, it))))))),
    out.length ? h('p', { class: 'muted small' }, t('notApplicableList', { list: out.map((f) => tx(f.data.title)).join(', ') })) : null);
}
