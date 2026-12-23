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

function refreshProgress(f) {
  const el = document.getElementById('pg-' + f.id);
  const pg = P.progress(A)[f.id];
  if (el && pg) el.textContent = t('answered', { a: pg.answered, t: pg.total });
}

let answerFilter = 'all';

const isGap = (status) => status === 'no' || status === 'partly';
const inFilter = (status, filter) => filter === 'all' || (filter === 'open' ? !status : isGap(status));

function openQuestions() {
  return A.frameworks.filter((f) => P.inScope(A, f.id)).flatMap((f) => P.items(f.data).filter((it) => !A.answers[f.id][it.id].status).map((it) => 'req-' + f.id + '-' + it.id));
}

function showNextUnanswered() {
  const open = openQuestions();
  if (!open.length) return;
  const from = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.req') : null;
  const all = Array.from(document.querySelectorAll('#main .req')).map((x) => x.id);
  const next = open.find((id) => !from || all.indexOf(id) > all.indexOf(from.id)) || open[0];
  if (!document.getElementById(next)) { answerFilter = 'all'; rerender(); }
  focusOn('#' + next);
}

function answerTools() {
  const all = A.frameworks.filter((f) => P.inScope(A, f.id)).flatMap((f) => P.items(f.data).map((it) => A.answers[f.id][it.id].status));
  const open = all.filter((s) => !s).length;
  return h('section', { class: 'card tools', id: 'answer-tools' },
    h('div', { class: 'seg', role: 'group', 'aria-label': t('filterLabel') }, ['all', 'open', 'gaps'].map((v) => h('button', {
      type: 'button', class: 'seg-b', id: 'filter-' + v, 'aria-pressed': answerFilter === v ? 'true' : 'false', onclick: () => { answerFilter = v; rerender('#filter-' + v); }
    }, t('filter_' + v) + ' ' + all.filter((s) => inFilter(s, v)).length))),
    h('span', { class: 'spacer' }),
    btn(t('nextUnanswered'), { icon: 'down', disabled: open === 0, id: 'next-open', onclick: showNextUnanswered }));
}

function refreshAnswerTools() {
  const el = document.getElementById('answer-tools');
  if (el) el.replaceWith(answerTools());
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
        after: () => { refreshRiskAction(f, it); refreshProgress(f); refreshAnswerTools(); refreshStatus(); }
      }),
      h('div', { class: 'grow' }, cell(ans, 'note', { max: 2000, hasLines: true, placeholder: t('notePlaceholder'), label: t('notePlaceholder') + ', ' + tx(it.ref) })),
      h('span', { id: 'ra-' + f.id + '-' + it.id }, riskAction(f, it))));
}

function requirementsView() {
  const prog = P.progress(A);
  const scoped = A.frameworks.filter((f) => P.inScope(A, f.id));
  const out = A.frameworks.filter((f) => !P.inScope(A, f.id));
  if (!scoped.length) {
    return h('section', { class: 'card empty' }, h('p', null, A.frameworks.length ? t('noneApplies') : t('noFrameworks')));
  }
  const shown = (f, s) => s.items.filter((it) => inFilter(A.answers[f.id][it.id].status, answerFilter));
  const visible = scoped.filter((f) => answerFilter === 'all' || f.data.sections.some((s) => shown(f, s).length));
  return h('div', { class: 'stack' }, answerTools(),
    visible.length ? null : h('section', { class: 'card empty' }, h('p', null, t(answerFilter === 'open' ? 'noneOpen' : 'noneGaps'))),
    visible.map((f) => h('section', { class: 'card' },
      h('div', { class: 'card-head' },
        h('h2', null, tx(f.data.title)),
        h('span', { class: 'chips' }, chip(lbl('obligation', f.data.obligation), 'ob ' + f.data.obligation), appliesChip(A, f.id), h('span', { class: 'chip', id: 'pg-' + f.id }, t('answered', { a: prog[f.id].answered, t: prog[f.id].total })))),
      h('p', { class: 'muted small' }, tx(f.data.law)),
      P.applicability(A, f.id) === 'unknown' ? h('p', { class: 'note' }, t('screeningOpen')) : null,
      f.data.sections.filter((s) => shown(f, s).length).map((s) => h('div', { class: 'section' }, h('h3', null, tx(s.title)), h('div', { class: 'reqs' }, shown(f, s).map((it) => requirementItem(f, it))))))),
    out.length ? h('p', { class: 'muted small' }, t('notApplicableList', { list: out.map((f) => tx(f.data.title)).join(', ') })) : null);
}
