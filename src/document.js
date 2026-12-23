(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else Object.assign(root.PIAno, factory(root.PIAno));
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  const { esc, label, L } = P;
  const INK = '121213';
  const WIDE_SECTIONS = ['data', 'risks'];
  const REPEATING_SECTIONS = ['matrix', 'actions'];
  const GAPS = ['partly', 'no', ''];

  const isSpace = (c) => c === undefined || /\s/.test(c);
  const isWord = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

  // Markup: a blank line ends a paragraph, "- " and "1. " start list items, "### " a subheading, **bold** and _italic_ mark text.
  function parseInline(text) {
    const parts = [];
    const open = { b: -1, i: -1 };
    let plain = '';
    const flush = () => {
      if (plain) parts.push({ text: plain, b: false, i: false });
      plain = '';
    };
    for (let at = 0; at < text.length;) {
      const key = text.startsWith('**', at) ? 'b' : text[at] === '_' ? 'i' : '';
      const size = key === 'b' ? 2 : 1;
      const before = text[at - 1];
      const after = text[at + size];
      const from = key ? open[key] : -1;
      if (from >= 0 && !isSpace(before) && (key === 'b' || !isWord(after)) && (plain || parts.length > from + 1)) {
        flush();
        parts.splice(from, 1);
        for (let n = from; n < parts.length; n++) parts[n][key] = true;
        const other = key === 'b' ? 'i' : 'b';
        if (open[other] > from) open[other]--;
        open[key] = -1;
      } else if (key && from < 0 && !isSpace(after) && (key === 'b' || !isWord(before))) {
        flush();
        open[key] = parts.length;
        parts.push({ text: text.slice(at, at + size), b: false, i: false });
      } else {
        plain += text.slice(at, at + size);
      }
      at += size;
    }
    flush();
    const runs = [];
    for (const part of parts) {
      const last = runs[runs.length - 1];
      if (last && last.b === part.b && last.i === part.i) last.text += part.text;
      else runs.push(part);
    }
    return runs;
  }

  function parseMarkup(markup) {
    const blocks = [];
    let paragraph = null;
    let list = null;
    const endParagraph = () => { paragraph = null; };
    const addItem = (type, text) => {
      endParagraph();
      if (!list || list.type !== type) { list = { type, items: [] }; blocks.push(list); }
      list.items.push(parseInline(text));
    };
    for (const line of String(markup || '').replace(/\r\n?/g, '\n').split('\n')) {
      const bullet = /^\s*[-*] +(\S.*)$/.exec(line);
      const numbered = /^\s*\d{1,3}[.)] +(\S.*)$/.exec(line);
      const subheading = /^#{1,3} +(\S.*)$/.exec(line);
      if (bullet) { addItem('ul', bullet[1]); continue; }
      if (numbered) { addItem('ol', numbered[1]); continue; }
      list = null;
      if (!line.trim()) { endParagraph(); continue; }
      if (subheading) {
        endParagraph();
        blocks.push({ type: 'h', runs: parseInline(subheading[1]) });
      } else if (paragraph) {
        paragraph.runs.push({ br: true }, ...parseInline(line));
      } else {
        paragraph = { type: 'p', runs: parseInline(line) };
        blocks.push(paragraph);
      }
    }
    return blocks;
  }

  const runsText = (runs) => runs.map((r) => (r.br ? '\n' : r.text)).join('');

  function plainText(markup) {
    return parseMarkup(markup).map((b) => {
      if (b.type === 'ul') return b.items.map((x) => '- ' + runsText(x)).join('\n');
      if (b.type === 'ol') return b.items.map((x, i) => (i + 1) + '. ' + runsText(x)).join('\n');
      return runsText(b.runs);
    }).join('\n');
  }

  const PREFIX = { ul: /^- /, ol: /^\d{1,3}\. /, h: /^### / };

  function unitsOf(markup) {
    return markup.split('\n\n').filter(Boolean).flatMap((block) => {
      const kind = Object.keys(PREFIX).find((k) => PREFIX[k].test(block)) || 'p';
      return kind === 'p' ? [{ kind, text: block }] : block.split('\n').map((line) => ({ kind, text: line.replace(PREFIX[kind], '') }));
    });
  }

  function markupFrom(units) {
    let number = 0;
    return units.map((u, i) => {
      const isNext = i > 0 && units[i - 1].kind === u.kind && (u.kind === 'ul' || u.kind === 'ol');
      number = isNext ? number + 1 : 1;
      return (i === 0 ? '' : isNext ? '\n' : '\n\n') + { ul: '- ', ol: number + '. ', h: '### ', p: '' }[u.kind] + u.text;
    }).join('');
  }

  // Makes the marked paragraphs a list or a subheading, or plain again when they all are one already
  function toggleBlocks(markup, kind, mark) {
    const units = unitsOf(markup);
    let from = units.findIndex((u) => u.text.includes(mark));
    let to = units.length - 1 - units.slice().reverse().findIndex((u) => u.text.includes(mark));
    if (from < 0) return markup;
    if (to > from && units[to].text.startsWith(mark)) {
      units[to].text = units[to].text.slice(mark.length);
      units[to - 1].text += mark;
      if (!units[to].text) units.splice(to, 1);
      to--;
    }
    if (to > from && units[from].text === mark) {
      units.splice(from, 1);
      units[from].text = mark + units[from].text;
      to--;
    }
    const chosen = units.slice(from, to + 1);
    const wanted = chosen.every((u) => u.kind === kind) ? 'p' : kind;
    const changed = chosen.flatMap((u) => (wanted === 'p' ? [u.text] : u.text.split('\n')).map((text) => ({ kind: wanted, text })));
    return markupFrom(units.slice(0, from).concat(changed, units.slice(to + 1)));
  }

  const isBlank = (cell) => {
    if (cell === null || cell === undefined) return true;
    if (typeof cell === 'string') return !cell.trim();
    return !String(cell.markup !== undefined ? cell.markup : cell.text || '').trim() && !cell.note;
  };

  const hasContent = (b) => {
    if (b.type === 'text') return !!b.markup.trim();
    if (b.type === 'plain') return !!b.text;
    return b.type !== 'heading' && b.rows.length > 0;
  };

  const add = (n, x) => n + x;
  const cellText = (c) => (c === null || typeof c !== 'object' ? String(c == null ? '' : c) : [c.lead, c.markup !== undefined ? plainText(c.markup) : c.text, c.note].filter(Boolean).join(' '));
  const longestWord = (text) => text.split(/\s+|-(?!\d\d)/).reduce((n, word) => Math.max(n, word.length), 0);

  // Widths in percent: the asked share, but never narrower than the longest word when the page has room for it
  function fitWidths(shares, heads, rows, pageChars) {
    const asked = shares.map((w) => (w / shares.reduce(add, 0)) * pageChars);
    const least = shares.map((_, i) => Math.min(18, Math.max(longestWord(heads[i]) * 1.2, ...rows.map((r) => longestWord(cellText(r[i]))))) + 2.4);
    let widths = asked.map((w, i) => Math.max(w, least[i]));
    const spare = widths.map((w, i) => w - least[i]);
    const excess = widths.reduce(add, 0) - pageChars;
    if (excess > 0 && spare.reduce(add, 0) > 0) widths = widths.map((w, i) => w - spare[i] * Math.min(1, excess / spare.reduce(add, 0)));
    return widths.map((w) => Math.round((w / widths.reduce(add, 0)) * 1000) / 10);
  }

  // A column nobody filled in is left out, so the others get its width
  function tableOf(items, columns, pageChars) {
    const shown = columns.filter((c) => c.isKept || items.some((x) => !isBlank(c.cell(x))));
    const heads = shown.map((c) => c.head);
    const rows = items.map((x) => shown.map((c) => c.cell(x)));
    const shares = shown.map((c) => c.width);
    return { type: 'table', heads, rows, widths: pageChars ? fitWidths(shares, heads, rows, pageChars) : shares };
  }

  function statusLine(a, lang) {
    const last = P.lastRevision(a);
    const status = P.status(a);
    if (status === 'draft') return P.rt('draft', lang);
    if (status === 'approved') return P.rt('approvedV', lang, { n: last.n, date: last.at.slice(0, 10) });
    return P.rt('changedV', lang, { n: last.n });
  }

  // A layout choice made after approval moves updatedAt without changing anything that was approved
  const lastChanged = (a) => (P.status(a) === 'approved' ? '' : a.updatedAt.slice(0, 10));

  function buildDocument(a, lang, o) {
    const opts = o || {};
    const g = (key, vars) => P.rt(key, lang, vars);
    const layout = P.layoutOf(a);
    const typedDocument = P.documentOf(a);
    const progress = P.progress(a);
    const counts = P.counts(a);
    const last = P.lastRevision(a);
    const pageChars = layout.landscape ? 138 : 100;

    const heading = (text) => ({ type: 'heading', text });
    const plain = (text, isQuiet, isKept) => ({ type: 'plain', text, isQuiet: !!isQuiet, isKept: !!isKept });
    const typed = (markup, key, title) => ({ type: 'text', markup: markup || '', key, title: title || '' });
    const facts = (rows) => ({ type: 'facts', rows: rows.filter((r) => !isBlank(r[1])) });
    const yesNo = (v) => g(v ? 'yes' : 'no');
    const labelled = (key, value) => (value ? g(key) + (lang === 'fr' ? ' : ' : ': ') + value : '');
    const answersText = (c) => g('answersCount', { yes: c.yes, partly: c.partly, no: c.no, na: c.na, open: c.unanswered });
    const levelCell = (likelihood, impact) => {
      const level = P.riskLevel(P.riskScore(likelihood, impact));
      return level ? { text: label('level', level, lang), note: likelihood + ' x ' + impact, level } : '';
    };

    function matrixOf(title, likelihoodOf, impactOf) {
      const rows = [3, 2, 1].map((likelihood) => [label('likelihood', likelihood, lang)].concat([1, 2, 3].map((impact) => ({
        text: a.risks.filter((r) => likelihoodOf(r) === likelihood && impactOf(r) === impact).map((r) => r.id).join(', '),
        level: P.riskLevel(P.riskScore(likelihood, impact)), isCentred: true
      }))));
      return [heading(title), { type: 'table', isMatrix: true, heads: [g('likelihood') + ' / ' + g('impact')].concat([1, 2, 3].map((i) => label('impact', i, lang))), widths: [34, 22, 22, 22], rows }];
    }

    const make = {
      summary: () => [
        typed(a.conclusion.summary, 'summary'),
        heading(g('glance')),
        facts([
          [g('decision'), label('decision', a.conclusion.decision, lang)],
          [g('review'), a.conclusion.reviewDate],
          [g('laws'), a.frameworks.filter((f) => progress[f.id].applies === 'applies').map((f) => L(f.data.title, lang)).join('\n')],
          [g('listed'), g('listedCount', { n: counts.dataElements, s: counts.sensitive })],
          [g('answers'), answersText(counts.answers)],
          [g('risks'), g('risksCount', { n: counts.risks.total, b: counts.risks.inherentHigh, a: counts.risks.residualHigh })],
          [g('destinations'), counts.transfers.total ? g('destinationsCount', { n: counts.transfers.total, y: counts.transfers.adequate, x: counts.transfers.notAdequate, u: counts.transfers.undecided }) : '']
        ])
      ],
      project: () => [
        facts([[g('organization'), a.project.org], [g('owner'), a.project.owner], [g('privacyOfficer'), a.project.privacyOfficer], [g('launch'), a.project.launch]]),
        typed(a.project.description, 'description', g('description')),
        typed(a.project.purpose, 'purpose', g('purpose'))
      ],
      proportionality: () => [facts([[g('people'), a.project.people], [g('medium'), label('medium', a.project.medium, lang)], [g('storage'), { markup: a.project.storage }]])],
      frameworks: () => [tableOf(a.frameworks, [
        { head: g('framework'), width: 40, isKept: true, cell: (f) => ({ text: L(f.data.title, lang) + (f.custom ? ' *' : ''), note: L(f.data.law, lang) }) },
        { head: g('obligation'), width: 22, isKept: true, cell: (f) => label('obligation', f.data.obligation, lang) },
        { head: g('applicability'), width: 22, isKept: true, cell: (f) => label('applies', progress[f.id].applies, lang) },
        { head: g('answered'), width: 16, isKept: true, cell: (f) => progress[f.id].answered + ' / ' + progress[f.id].total }
      ])],
      data: () => (a.data.length ? [tableOf(a.data, [
        { head: g('element'), width: 21, isKept: true, cell: (x) => ({ text: x.element, note: labelled('source', x.source) }) },
        { head: g('category'), width: 14, isKept: true, cell: (x) => label('category', x.category, lang) },
        { head: g('sensitive'), width: 9, isKept: true, cell: (x) => yesNo(x.sensitive) },
        { head: g('purpose'), width: 18, cell: (x) => x.purpose },
        { head: g('retention'), width: 15, cell: (x) => x.retention },
        { head: g('location'), width: 17, cell: (x) => ({ text: x.location, note: labelled('access', x.access) }) },
        { head: g('recipients'), width: 13, cell: (x) => x.recipients }
      ], pageChars)] : [plain(g('noneRecorded'))]),
      requirements() {
        const scoped = a.frameworks.filter((f) => P.inScope(a, f.id));
        if (!scoped.length) return [plain(g('noApplicable'))];
        const blocks = layout.answers === 'gaps' ? [plain(g('gapsOnly'))] : [];
        for (const f of scoped) {
          const c = progress[f.id];
          const answerOf = (it) => (a.answers[f.id] || {})[it.id] || {};
          const shown = (s) => s.items.filter((it) => layout.answers === 'all' || GAPS.includes(answerOf(it).status || ''));
          const hasNotes = f.data.sections.some((s) => shown(s).some((it) => (answerOf(it).note || '').trim()));
          blocks.push(heading(L(f.data.title, lang)), plain(L(f.data.law, lang), true, true), plain(answersText(Object.assign({ unanswered: c.total - c.answered }, c)), false, layout.answers !== 'totals'));
          if (layout.answers === 'totals') continue;
          for (const s of f.data.sections) {
            if (!shown(s).length) continue;
            blocks.push(tableOf(shown(s), [
              { head: g('ref'), width: 14, isKept: true, cell: (it) => L(it.ref, lang) },
              { head: L(s.title, lang), width: 50, isKept: true, cell: (it) => L(it.q, lang) },
              { head: g('answer'), width: 13, isKept: true, cell: (it) => label('answer', answerOf(it).status || '', lang) },
              { head: g('note'), width: 23, isKept: hasNotes, cell: (it) => answerOf(it).note || '' }
            ]));
          }
        }
        return blocks;
      },
      transfers() {
        if (!a.transfers.length) return a.frameworks.some((f) => f.id === 'law25-transfers' && P.inScope(a, f.id)) ? [plain(g('noneRecorded'))] : [];
        return a.transfers.flatMap((x) => [heading([x.recipient, x.country].filter(Boolean).join(', ')), facts([
          [g('purpose'), x.purpose], [g('dataSent'), x.data], [g('sensitivity'), label('sensitivity', x.sensitivity, lang)], [g('measures'), { markup: x.measures }],
          [g('legal'), { markup: x.legal }], [g('agreement'), yesNo(x.agreement)], [g('adequate'), label('adequate', x.adequate, lang)]
        ])]);
      },
      risks: () => (a.risks.length ? [tableOf(a.risks, [
        { head: g('risk'), width: 25, isKept: true, cell: (r) => ({ lead: r.id, text: r.title, note: P.sourceLabel(a, r.source, lang) }) },
        { head: g('before'), width: 12, isKept: true, cell: (r) => levelCell(r.likelihood, r.impact) },
        { head: g('mitigation'), width: 26, cell: (r) => ({ markup: r.measures }) },
        { head: g('riskOwner'), width: 15, cell: (r) => ({ text: r.owner, note: labelled('due', r.due) }) },
        { head: g('after'), width: 12, isKept: true, cell: (r) => (r.residualLikelihood && r.residualImpact ? levelCell(r.residualLikelihood, r.residualImpact) : '') },
        { head: g('status'), width: 10, isKept: true, cell: (r) => label('riskStatus', r.status, lang) }
      ], pageChars)] : [plain(g('noneRecorded'))]),
      matrix: () => (a.risks.length ? matrixOf(g('before'), (r) => r.likelihood, (r) => r.impact)
        .concat(matrixOf(g('after'), (r) => r.residualLikelihood || r.likelihood, (r) => r.residualImpact || r.impact)) : []),
      actions() {
        const planned = a.risks.filter((r) => r.measures || r.owner || r.due).sort((x, y) => (x.due || '9').localeCompare(y.due || '9'));
        return planned.length ? [tableOf(planned, [
          { head: g('mitigation'), width: 34, isKept: true, cell: (r) => ({ markup: r.measures }) },
          { head: g('risk'), width: 28, isKept: true, cell: (r) => ({ lead: r.id, text: r.title }) },
          { head: g('riskOwner'), width: 15, isKept: true, cell: (r) => r.owner },
          { head: g('due'), width: 12, isKept: true, cell: (r) => r.due },
          { head: g('status'), width: 11, isKept: true, cell: (r) => label('riskStatus', r.status, lang) }
        ], 100)] : [];
      },
      decision: () => [
        facts([[g('decision'), label('decision', a.conclusion.decision, lang)], [g('review'), a.conclusion.reviewDate]]),
        typed(a.conclusion.conditions, 'conditions', g('conditions'))
      ],
      approvals: () => [Object.assign(tableOf(a.approvals, [
        { head: g('role'), width: 30, isKept: true, cell: (x) => label('role', x.role, lang) },
        { head: g('name'), width: 24, isKept: true, cell: (x) => x.name },
        { head: g('date'), width: 16, isKept: true, cell: (x) => x.date },
        { head: g('signature'), width: 30, isKept: layout.signatures, cell: () => '' }
      ]), { isTall: layout.signatures })],
      history: () => (a.revisions.length ? [tableOf(a.revisions, [
        { head: g('version'), width: 11, isKept: true, cell: (r) => String(r.n) },
        { head: g('approvedAt'), width: 24, isKept: true, cell: (r) => r.at.slice(0, 16).replace('T', ' ') + ' UTC' },
        { head: g('decision'), width: 23, isKept: true, cell: (r) => label('decision', r.decision, lang) },
        { head: g('name'), width: 19, isKept: true, cell: (r) => r.by },
        { head: g('contentHash'), width: 23, isKept: true, cell: (r) => ({ text: r.contentHash.slice(0, 16), isCode: true }) }
      ])] : []),
      integrity() {
        const blocks = [facts([
          [g('currentHash'), { text: P.contentHash(a), isCode: true }],
          last ? [g('lastHash') + ' (' + last.n + ')', { text: last.hash, isCode: true }] : ['', '']
        ])];
        if (last) {
          const v = P.verifyAssessment(a);
          blocks.push(plain(v.ok ? g('checksOk') : g('checksBad', { list: v.checks.filter((c) => !c.ok).map((c) => c.key).join(', ') })));
        }
        return blocks.concat(plain(g('hashScope'), true), plain(g('hashNote'), true));
      },
      notes: () => Array.from(new Set(a.frameworks.map((f) => L(f.data.disclaimer, lang)).filter(Boolean))).map((text) => plain(text, true))
    };

    const sections = [];
    const leftOut = [];
    let count = 0;
    for (const id of layout.order) {
      const own = typedDocument.sections.find((x) => x.id === id) || null;
      const title = own ? own.title || g('untitledSection') : typedDocument.headings[id] || g(id);
      const blocks = own ? [typed(own.text, 'section:' + id)] : [typed(typedDocument.notes[id], 'note:' + id)].concat(make[id]());
      const isEmpty = own ? !own.title && !own.text.trim() : !blocks.some(hasContent);
      const isOn = !layout.off.includes(id);
      if (!isOn && !isEmpty && !REPEATING_SECTIONS.includes(id)) leftOut.push(title);
      const isShown = isOn && !isEmpty;
      if (!isShown && !opts.isEditing) continue;
      sections.push({
        id, title, isOwn: !!own, kind: own ? own.kind : '', defaultTitle: own ? '' : g(id), number: isShown ? ++count : 0, isOn, isEmpty,
        isWide: layout.landscape && WIDE_SECTIONS.includes(id),
        blocks: opts.isEditing ? blocks : blocks.filter((b) => b.type === 'heading' || hasContent(b))
      });
    }

    return {
      lang: lang === 'fr' ? 'fr' : 'en', layout, sections,
      title: typedDocument.title || a.project.name || g('kicker'), subtitle: typedDocument.subtitle || g('kicker'), marking: typedDocument.marking,
      org: a.project.org, status: statusLine(a, lang),
      cover: [[g('organization'), a.project.org], [g('owner'), a.project.owner], [g('privacyOfficer'), a.project.privacyOfficer], [g('status'), statusLine(a, lang)], [g('lastChanged'), lastChanged(a)]].filter((r) => r[1]),
      closing: [leftOut.length ? g('leftOut', { list: leftOut.join(', ') }) : '', g('generated', { v: P.VERSION })].filter(Boolean)
    };
  }

  const sectionTitle = (m, s) => (m.layout.numbered && s.number ? s.number + '. ' : '') + s.title;

  function accentOf(layout) {
    if (!layout.accent) return { line: INK, text: INK };
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(layout.accent.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    const contrastOnWhite = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
    return { line: layout.accent, text: contrastOnWhite >= 4.5 ? layout.accent : INK };
  }

  const inlineHtml = (runs) => runs.map((r) => {
    if (r.br) return '<br>';
    const text = r.i ? '<em>' + esc(r.text) + '</em>' : esc(r.text);
    return r.b ? '<strong>' + text + '</strong>' : text;
  }).join('');

  const markupHtml = (markup) => parseMarkup(markup).map((b) => {
    if (b.items) return '<' + b.type + '>' + b.items.map((x) => '<li>' + inlineHtml(x) + '</li>').join('') + '</' + b.type + '>';
    return b.type === 'h' ? '<h4>' + inlineHtml(b.runs) + '</h4>' : '<p>' + inlineHtml(b.runs) + '</p>';
  }).join('');

  const linesHtml = (text) => esc(text).replace(/\r?\n/g, '<br>');

  function cellHtml(cell) {
    if (cell === null || typeof cell !== 'object') return linesHtml(cell);
    const body = cell.markup !== undefined ? markupHtml(cell.markup) : cell.isCode ? '<code>' + esc(cell.text) + '</code>' : linesHtml(cell.text);
    return (cell.lead ? '<b class="lead">' + esc(cell.lead) + '</b> ' : '') + body + (cell.note ? '<div class="note">' + esc(cell.note).replace(/\d{4}-\d\d-\d\d/g, '<span class="day">$&</span>') + '</div>' : '');
  }

  function tableHtml(b) {
    const cols = b.widths.map((w) => '<col style="width:' + Number(w) + '%">').join('');
    const cls = (c) => (c && (c.level || c.isCentred) ? ' class="' + esc([c.level, c.isCentred ? 'c' : ''].filter(Boolean).join(' ')) + '"' : '');
    return '<table' + (b.isMatrix ? ' class="matrix"' : b.isTall ? ' class="tall"' : '') + '><colgroup>' + cols + '</colgroup><thead><tr>' + b.heads.map((x) => '<th scope="col">' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
      b.rows.map((r) => '<tr>' + r.map((c) => '<td' + cls(c) + '>' + cellHtml(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  }

  const factsHtml = (rows) => (rows.length ? '<table class="facts"><tbody>' + rows.map((r) => '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + cellHtml(r[1]) + '</td></tr>').join('') + '</tbody></table>' : '');

  function blockHtml(b) {
    if (b.type === 'heading') return '<h3>' + esc(b.text) + '</h3>';
    if (b.type === 'plain') {
      const cls = [b.isQuiet ? 'quiet' : '', b.isKept ? 'kept' : ''].filter(Boolean).join(' ');
      return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + linesHtml(b.text) + '</p>';
    }
    if (b.type === 'text') return (b.title ? '<h3>' + esc(b.title) + '</h3>' : '') + markupHtml(b.markup);
    return b.type === 'facts' ? factsHtml(b.rows) : tableHtml(b);
  }

  const reportCss = (layout) => {
    const accent = accentOf(layout);
    const page = layout.page === 'a4' ? 'A4' : 'letter';
    return [
      'body{margin:0;background:#fff;color:#121213;font:14px/1.55 ui-sans-serif,system-ui,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
      'main{max-width:900px;margin:0 auto;padding:40px 28px 56px}',
      'h1,h2,h3{font-family:"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,Georgia,serif;font-weight:600;color:#' + accent.text + '}',
      'h1{margin:4px 0;font-size:34px;line-height:1.2;overflow-wrap:anywhere}',
      'h2{margin:36px 0 10px;padding-bottom:5px;border-bottom:1px solid #d9d5cc;font-size:21px}',
      'h3{margin:22px 0 6px;font-size:16px}',
      'h4{margin:14px 0 4px;font-size:14px}',
      'p{margin:0 0 .7em}ul,ol{margin:0 0 .7em;padding-left:22px}td p:last-child,td ul:last-child,td ol:last-child{margin-bottom:0}',
      '.cover{padding-bottom:22px;border-bottom:3px solid #' + accent.line + '}',
      '.logo{display:block;max-width:240px;max-height:84px;margin-bottom:28px}',
      '.marking{margin:0 0 10px;font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase}',
      '.kicker{margin:0;color:#5c584f;font-size:12px;letter-spacing:.1em;text-transform:uppercase}',
      '.org{margin:0 0 18px;font-size:17px;color:#4e4a43}',
      '.toc{margin:28px 0}.toc ol{list-style:none;padding:0}.toc li{padding:4px 0;border-bottom:1px solid #eeebe4}.toc a{color:inherit;text-decoration:none}',
      'table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:13px;table-layout:fixed}',
      'th,td{padding:6px 8px;border:1px solid #d9d5cc;text-align:left;vertical-align:top;overflow-wrap:anywhere}',
      'th{background:#f4f2ec;font-weight:600}',
      '.facts th{width:30%}.matrix{max-width:560px}.tall td{height:34px}td.c{text-align:center}',
      '.high{background:#f9dcd6}.medium{background:#f6e6c4}.low{background:#e1efe4}',
      '.day{white-space:nowrap}.quiet,.note{color:#5c584f}.note{margin-top:2px;font-size:12px}.lead{color:#5c584f;font-weight:600}',
      'code{font:11px ui-monospace,Consolas,monospace;word-break:break-all}',
      '.closing{margin-top:32px;padding-top:10px;border-top:1px solid #d9d5cc;color:#5c584f;font-size:12px}',
      '@page{size:' + page + ';margin:18mm 16mm;@bottom-right{content:counter(page) " / " counter(pages);font-size:9px;color:#5c584f}}',
      '@page wide{size:' + page + ' landscape}',
      '@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}main{max-width:none;padding:0}h2,h3,h4,.kept{break-after:avoid}tr{break-inside:avoid}thead{display:table-header-group}.wide{page:wide}' + (layout.cover ? '.front{break-after:page}.cover{padding-top:26vh}.toc{break-before:page}' : '') + '}'
    ].join('\n');
  };

  function renderReportHtml(a, lang) {
    const m = buildDocument(a, lang);
    const l = m.layout;
    const front = '<header class="cover">' + (l.logo ? '<img class="logo" src="' + esc(l.logo) + '" alt="">' : '') + (m.marking ? '<p class="marking">' + esc(m.marking) + '</p>' : '') +
      '<p class="kicker">' + esc(m.subtitle) + '</p><h1>' + esc(m.title) + '</h1>' + (l.cover ? '<p class="org">' + esc(m.org) + '</p>' + factsHtml(m.cover.slice(m.org ? 1 : 0)) : '<p class="org">' + esc([m.org, m.status].filter(Boolean).join(' \u00b7 ')) + '</p>') + '</header>';
    const toc = l.contents ? '<nav class="toc"><h2>' + esc(P.rt('contents', lang)) + '</h2><ol>' + m.sections.map((s) => '<li><a href="#s-' + esc(s.id) + '">' + esc(sectionTitle(m, s)) + '</a></li>').join('') + '</ol></nav>' : '';
    return '<!doctype html><html lang="' + m.lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">' +
      '<title>' + esc(m.title) + ' - ' + esc(P.rt('kicker', lang)) + '</title><style>' + reportCss(l) + '</style></head><body><main><div class="front">' + front + toc + '</div>' +
      m.sections.map((s) => '<section id="s-' + esc(s.id) + '"' + (s.isWide ? ' class="wide"' : '') + '><h2>' + esc(sectionTitle(m, s)) + '</h2>' + s.blocks.map(blockHtml).join('') + '</section>').join('') +
      '<footer class="closing">' + m.closing.map((x) => '<p>' + esc(x) + '</p>').join('') + '</footer></main></body></html>';
  }

  const mdText = (v) => String(v == null ? '' : v).replace(/[\\`*_{}[\]<>|]/g, '\\$&');
  const mdLine = (v) => mdText(v).replace(/\r?\n/g, ' ');

  function inlineMarkdown(runs, br) {
    return runs.map((r) => {
      if (r.br) return br;
      const mark = (r.b ? '**' : '') + (r.i ? '_' : '');
      const [, lead, body, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(r.text);
      return body && mark ? lead + mark + mdLine(body) + mark.split('').reverse().join('') + trail : mdLine(r.text);
    }).join('');
  }

  const markupMarkdown = (markup) => parseMarkup(markup).map((b) => {
    if (b.items) return b.items.map((x, i) => (b.type === 'ol' ? (i + 1) + '. ' : '- ') + inlineMarkdown(x, ' ')).join('\n');
    return b.type === 'h' ? '#### ' + inlineMarkdown(b.runs, ' ') : inlineMarkdown(b.runs, '  \n');
  }).join('\n\n');

  function cellMarkdown(cell) {
    if (cell === null || typeof cell !== 'object') return mdLine(cell);
    const body = cell.markup !== undefined ? mdLine(plainText(cell.markup)) : cell.isCode ? '`' + String(cell.text).replace(/`/g, '') + '`' : mdLine(cell.text);
    return (cell.lead ? mdLine(cell.lead) + '. ' : '') + body + (cell.note ? ' (' + mdLine(cell.note) + ')' : '');
  }

  function blockMarkdown(b) {
    if (b.type === 'heading') return '### ' + mdLine(b.text);
    if (b.type === 'plain') return mdLine(b.text);
    if (b.type === 'text') return (b.title ? '### ' + mdLine(b.title) + '\n\n' : '') + markupMarkdown(b.markup);
    if (b.type === 'facts') return b.rows.map((r) => '- **' + mdLine(r[0]) + ':** ' + cellMarkdown(r[1])).join('\n');
    return ['| ' + b.heads.map(mdLine).join(' | ') + ' |', '| ' + b.heads.map(() => '---').join(' | ') + ' |'].concat(b.rows.map((r) => '| ' + r.map(cellMarkdown).join(' | ') + ' |')).join('\n');
  }

  function renderReportMarkdown(a, lang) {
    const m = buildDocument(a, lang);
    const parts = ['# ' + mdLine(m.title), [m.marking, m.subtitle, m.org, m.status].filter(Boolean).map((x) => mdLine(x)).join('. ')];
    for (const s of m.sections) parts.push('## ' + mdLine(sectionTitle(m, s)), ...s.blocks.map(blockMarkdown));
    return parts.concat(m.closing.map(mdLine)).join('\n\n') + '\n';
  }

  return { parseMarkup, plainText, toggleBlocks, lastChanged, buildDocument, sectionTitle, accentOf, renderReportHtml, renderReportMarkdown };
});
