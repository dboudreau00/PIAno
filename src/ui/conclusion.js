function approvalStatusText() {
  const st = P.status(A);
  const last = P.lastRevision(A);
  if (st === 'draft') return t('statusDraft');
  if (st === 'approved') return t('statusApproved', { n: last.n, date: last.at.slice(0, 10) });
  return t('statusChanged', { n: last.n });
}

async function approveNow() {
  const n = A.revisions.length + 1;
  const missing = P.readiness(A).filter((r) => !r.ok).map((r) => t('r_' + r.key));
  const body = h('div', { class: 'stack' },
    h('p', null, t('approveText', { n })),
    missing.length ? h('div', null, h('p', { class: 'strong' }, t('stillOpen')), h('ul', null, missing.map((m) => h('li', null, m)))) : null);
  const ok = await openDialog(t('approveTitle', { n }), body, [{ label: t('cancel'), value: false }, { label: t('approve'), value: true, kind: 'primary' }]);
  if (ok !== true) return;
  const entry = act(() => P.approve(A, now()));
  if (entry && entry.n) {
    toast(t('approvedToast', { n: entry.n }));
    rerender();
  }
}

function conclusionView() {
  const c = A.conclusion;
  const ready = P.readiness(A);
  const st = P.status(A);
  const history = A.revisions.slice().reverse().map((r) => h('tr', null,
    h('td', null, String(r.n)), h('td', null, r.at.slice(0, 16).replace('T', ' ') + ' UTC'), h('td', null, lbl('decision', r.decision)), h('td', null, r.by), h('td', null, h('code', null, r.hash.slice(0, 16)))));
  return h('div', { class: 'conclusion' },
    h('div', { class: 'stack' },
      h('section', { class: 'card' }, h('h2', null, t('summary')),
        area(c, 'summary', { rows: 6, max: 20000, label: t('summary') }),
        h('div', { class: 'rowline gap-top' }, h('span', { class: 'lbl' }, t('decision')),
          seg(P.DECISIONS.map((v) => [v, lbl('decision', v)]), () => c.decision, (v) => { c.decision = v; }, { label: t('decision') })),
        h('div', { class: 'grid2 gap-top' },
          field(t('conditions'), area(c, 'conditions', { rows: 3, max: 20000, label: t('conditions') })),
          field(t('reviewDate'), input(c, 'reviewDate', { type: 'date', max: 10, label: t('reviewDate') })))),
      h('section', { class: 'card' }, h('h2', null, t('approvalsCard')),
        A.approvals.map((x) => h('div', { class: 'grid2 tight' },
          field(lbl('role', x.role), input(x, 'name', { max: 200, label: lbl('role', x.role) })),
          field(t('date'), input(x, 'date', { type: 'date', max: 10, label: lbl('role', x.role) + ', ' + t('date') }))))),
      history.length ? h('section', { class: 'card' }, h('h2', null, t('history')),
        tableWrap([t('version'), t('date'), t('decision'), t('approvedBy'), 'SHA-256'], history)) : null),
    h('aside', { class: 'side stack' },
      h('section', { class: 'card' }, h('h2', null, t('readinessCard')),
        h('ul', { class: 'ready' }, ready.map((r) => h('li', { class: r.ok ? 'ok' : 'todo' }, icon(r.ok ? 'check' : 'circle', 14), t('r_' + r.key))))),
      h('section', { class: 'card' }, h('h2', null, t('approveCard')),
        h('p', { class: st === 'changed' ? 'warn' : 'muted' }, approvalStatusText()),
        btn(t('approveBtn', { n: A.revisions.length + 1 }), { kind: 'primary', icon: 'lock', disabled: st === 'approved', onclick: approveNow }))));
}
