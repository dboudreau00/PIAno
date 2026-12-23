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
  const entry = act(() => {
    const privacy = A.approvals.find((x) => x.role === 'privacy');
    if (privacy && !privacy.date) privacy.date = localDay(now());
    return P.approve(A, now());
  });
  if (entry && entry.n) {
    toast(t('approvedToast', { n: entry.n }));
    rerender();
  }
}

// The approver types a name on purpose; this only saves retyping one given on the Project tab
function approverField(x) {
  const known = x.role === 'owner' ? A.project.owner : A.project.privacyOfficer;
  const id = 'approver-' + x.role;
  const fill = btn(t('useName', { name: known }), { kind: 'sm', onclick: () => { if (act(() => { x.name = known; if (!x.date) x.date = localDay(now()); })) rerender('#' + id); } });
  const refresh = () => { fill.hidden = !known || !!x.name.trim(); };
  refresh();
  return h('div', { class: 'grid2 tight' },
    h('div', { class: 'with-fill' }, field(lbl('role', x.role), input(x, 'name', { max: 200, label: lbl('role', x.role), id, after: refresh })), fill),
    field(t('date'), input(x, 'date', { type: 'date', max: 10, label: lbl('role', x.role) + ', ' + t('date') })));
}

const readyList = () => P.readiness(A).map((r) => h('li', { class: r.ok ? 'ok' : 'todo' }, icon(r.ok ? 'check' : 'circle', 14),
  r.ok ? h('span', null, t('r_' + r.key)) : h('button', { type: 'button', class: 'link', onclick: () => goToOpen(r.key) }, t('r_' + r.key))));

function approvalCard() {
  const status = P.status(A);
  return h('section', { class: 'card', id: 'approval' }, h('h2', null, t('approveCard')),
    h('p', { class: status === 'changed' ? 'warn' : 'muted' }, approvalStatusText()),
    btn(t('approveBtn', { n: A.revisions.length + 1 }), { kind: 'primary', icon: 'lock', disabled: status === 'approved', onclick: approveNow }));
}

// What still blocks an approval, and whether there is anything to approve, change with every answer on this tab
function refreshApproval() {
  const ready = document.getElementById('ready');
  const card = document.getElementById('approval');
  if (ready) redraw(ready, readyList());
  if (card) redraw(card, Array.from(approvalCard().childNodes));
}

function conclusionView() {
  const c = A.conclusion;
  const history = A.revisions.slice().reverse().map((r) => h('tr', null,
    h('td', null, String(r.n)), h('td', null, r.at.slice(0, 16).replace('T', ' ') + ' UTC'), h('td', null, lbl('decision', r.decision)), h('td', null, r.by), h('td', null, h('code', null, r.hash.slice(0, 16)))));
  return h('div', { class: 'conclusion' },
    h('div', { class: 'stack' },
      h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h2', null, t('summary')), formatBar()),
        assessmentText('summary', t('summary')),
        h('div', { class: 'rowline gap-top', id: 'decision' }, h('span', { class: 'lbl' }, t('decision')),
          seg(P.DECISIONS.map((v) => [v, lbl('decision', v)]), () => c.decision, (v) => { c.decision = v; }, { label: t('decision'), after: refreshStatus })),
        h('div', { class: 'grid2 gap-top' },
          richField('conditions'),
          field(t('reviewDate'), input(c, 'reviewDate', { type: 'date', max: 10, label: t('reviewDate') })))),
      h('section', { class: 'card' }, h('h2', null, t('approvalsCard')),
        A.approvals.map(approverField)),
      history.length ? h('section', { class: 'card' }, h('h2', null, t('history')),
        tableWrap([t('version'), t('date'), t('decision'), t('approvedBy'), 'SHA-256'], history)) : null),
    h('aside', { class: 'side stack' },
      h('section', { class: 'card' }, h('h2', null, t('readinessCard')),
        h('ul', { class: 'ready', id: 'ready' }, readyList())),
      approvalCard()));
}
