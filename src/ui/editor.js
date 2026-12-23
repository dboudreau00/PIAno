const CARET = String.fromCharCode(0xe000);
const HIDDEN_CHARS = new RegExp('[' + String.fromCharCode(0x200b) + '-' + String.fromCharCode(0x200d) + String.fromCharCode(0xfeff) + ']', 'g');
const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'MAIN', 'TABLE', 'THEAD', 'TBODY', 'TR', 'DL', 'DT', 'DD', 'FIGURE', 'UL', 'OL']);
const SKIPPED_TAGS = new Set(['SCRIPT', 'STYLE', 'HEAD', 'TITLE', 'META', 'LINK', 'TEMPLATE', 'SVG', 'OBJECT', 'IFRAME', 'NOSCRIPT']);
const BLOCKED_FORMATS = new Set(['formatUnderline', 'formatStrikeThrough', 'formatSuperscript', 'formatSubscript', 'formatFontColor', 'formatBackColor', 'formatFontName', 'formatJustifyFull', 'formatJustifyCenter', 'formatJustifyLeft', 'formatJustifyRight', 'insertHorizontalRule', 'insertLink']);

function inlineNodes(runs) {
  return runs.map((r) => {
    if (r.br) return h('br');
    const text = r.i ? h('em', null, r.text) : document.createTextNode(r.text);
    return r.b ? h('strong', null, text) : text;
  });
}

const markupNodes = (markup) => P.parseMarkup(markup).map((b) => {
  if (b.items) return h(b.type, null, b.items.map((x) => h('li', null, inlineNodes(x))));
  return h(b.type === 'h' ? 'h4' : 'p', null, inlineNodes(b.runs));
});

const isWordChar = (c) => !!c && /[\p{L}\p{N}]/u.test(c);

function runsMarkup(runs) {
  const merged = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (!r.br && last && !last.br && last.b === r.b && last.i === r.i) last.text += r.text;
    else merged.push(Object.assign({}, r));
  }
  return merged.map((r, n) => {
    if (r.br) return '\n';
    const [, lead, body, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(r.text);
    if (!body || (!r.b && !r.i)) return r.text;
    const before = merged[n - 1];
    const after = merged[n + 1];
    const isInsideWord = (!lead && before && !before.br && isWordChar(before.text.slice(-1))) || (!trail && after && !after.br && isWordChar(after.text[0]));
    const italic = r.i && (r.b || !isInsideWord) ? '_' + body + '_' : body;
    return lead + (r.b ? '**' + italic + '**' : italic) + trail;
  }).join('').split('\n').map((line) => line.replace(/ {2,}/g, ' ').trim()).join('\n').trim();
}

// Word puts list items on the clipboard as paragraphs with the marker in a span of its own
function wordListItem(paragraph) {
  const marker = Array.from(paragraph.querySelectorAll('[style]')).find((x) => /mso-list:\s*ignore/i.test(x.getAttribute('style')));
  const type = marker && /[0-9a-z]+[.)]/i.test(marker.textContent) ? 'ol' : 'ul';
  return { type, list: 'word-' + type };
}

// Reads what the browser or the clipboard put in an element back into the small markup PIAno stores
function markupOf(root) {
  const blocks = [];
  let runs = [];
  const end = (type, list) => {
    const text = runsMarkup(runs);
    runs = [];
    if (!text) return;
    const last = blocks[blocks.length - 1];
    // A marker typed or pasted inside a list item would otherwise show twice
    const line = type === 'p' ? text : text.replace(/\n/g, ' ').replace(list ? /^([-*]|\d{1,3}[.)]) +/ : '', '');
    if (list && last && last.list === list) last.lines.push(line);
    else blocks.push({ type, list, lines: [line] });
  };
  const walk = (node, style, block) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        const text = child.data.replace(HIDDEN_CHARS, '').replace(/[\s\u00a0]+/g, ' ');
        const parts = text.split(CARET);
        parts.forEach((part, n) => {
          if (n) runs.push({ text: CARET, b: false, i: false });
          if (part) runs.push({ text: part, b: style.b, i: style.i });
        });
        continue;
      }
      if (child.nodeType !== 1 || SKIPPED_TAGS.has(child.nodeName.toUpperCase())) continue;
      const tag = child.nodeName.toUpperCase();
      if (tag === 'BR') { runs.push({ br: true }); continue; }
      const css = child.getAttribute('style') || '';
      if (/mso-list:\s*ignore/i.test(css)) continue;
      const weight = child.style ? child.style.fontWeight : '';
      const slant = child.style ? child.style.fontStyle : '';
      const isHeading = /^H[1-6]$/.test(tag);
      const next = {
        b: weight ? weight === 'bold' || Number(weight) >= 600 : style.b || tag === 'B' || tag === 'STRONG',
        i: slant ? slant === 'italic' : style.i || tag === 'I' || tag === 'EM'
      };
      if (!BLOCK_TAGS.has(tag)) { walk(child, next, block); continue; }
      end(block.type, block.list);
      if (tag === 'TR') {
        runs.push({ text: Array.from(child.children).map((x) => x.textContent.replace(/[\s\u00a0]+/g, ' ').trim()).filter(Boolean).join(' | '), b: false, i: false });
        end('p');
        continue;
      }
      const list = tag === 'LI' ? block.list || child.parentNode : block.list;
      const inner = isHeading ? { type: 'h' } : tag === 'LI' ? { type: list.nodeName === 'OL' ? 'ol' : 'ul', list } : /mso-list:\s*l\d/i.test(css) ? wordListItem(child) : block;
      walk(child, isHeading ? { b: false, i: false } : next, inner);
      end(inner.type, inner.list);
    }
  };
  walk(root, { b: false, i: false }, { type: 'p' });
  end('p');
  return blocks.map((b) => {
    if (b.type === 'ul') return b.lines.map((x) => '- ' + x).join('\n');
    if (b.type === 'ol') return b.lines.map((x, i) => (i + 1) + '. ' + x).join('\n');
    return (b.type === 'h' ? '### ' : '') + b.lines[0];
  }).join('\n\n');
}

let activeEditor = null;

function markSelection(el) {
  const selection = window.getSelection();
  if (!selection.rangeCount || !el.contains(selection.anchorNode)) return false;
  const range = selection.getRangeAt(0);
  const [start, end] = [range.cloneRange(), range.cloneRange()];
  end.collapse(false);
  end.insertNode(document.createTextNode(CARET));
  if (!range.collapsed) {
    start.collapse(true);
    start.insertNode(document.createTextNode(CARET));
  }
  return true;
}

function selectMarks(el) {
  const spots = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (let at = node.data.indexOf(CARET); at >= 0; at = node.data.indexOf(CARET)) {
      node.deleteData(at, 1);
      spots.push([node, at]);
    }
  }
  if (!spots.length) return;
  const range = document.createRange();
  range.setStart(...spots[0]);
  range.setEnd(...spots[spots.length - 1]);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function richText(get, set, o) {
  const el = h('div', { class: 'rich', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': o.label, 'data-placeholder': o.placeholder, 'aria-placeholder': o.placeholder, id: o.id, lang: A.lang, spellcheck: 'true' });
  const editor = { el, range: null };
  const steps = [];
  let done = 0;
  const show = (markup) => {
    put(el, markupNodes(markup));
    el.classList.toggle('is-empty', !markup.trim());
  };
  editor.store = () => {
    const markup = markupOf(el);
    el.classList.toggle('is-empty', !markup);
    if (markup.length > o.max) toast(t('tooLong', { n: o.max }), 'error');
    if (markup !== get()) set(markup.slice(0, o.max));
  };
  // Redrawing clears the browser's own undo, so these changes keep a history of their own
  const rewrite = (before, marked) => {
    show(marked);
    selectMarks(el);
    editor.store();
    steps.length = done;
    steps.push([before, get()]);
    done = steps.length;
    refreshFormatBar();
  };
  const stepBack = (isRedo) => {
    const step = steps[isRedo ? done : done - 1];
    if (!step || markupOf(el) !== step[isRedo ? 0 : 1]) return false;
    show(step[isRedo ? 1 : 0] + CARET);
    selectMarks(el);
    editor.store();
    done += isRedo ? 1 : -1;
    return true;
  };
  const insert = (markup) => {
    const isBlock = markup.includes('\n') || /^\s*([-*]|\d{1,3}[.)]|#{1,3}) /.test(markup);
    if (!isBlock && !/\*\*|_/.test(markup)) { document.execCommand('insertText', false, markup); return; }
    const old = get();
    if (!document.execCommand('insertText', false, CARET)) return;
    const [before, after = ''] = markupOf(el).split(CARET);
    if (!isBlock) { rewrite(old, before + markup + CARET + after); return; }
    // Pasting at the start of a list item leaves its marker with the text that follows, if there is any
    const opened = /^([\s\S]*\n)?(- |\d{1,3}\. |### )$/.exec(before);
    const kept = opened ? opened[1] || '' : before;
    const rest = opened && after && !after.startsWith('\n') ? opened[2] + after : after;
    rewrite(old, [kept.trim(), markup + CARET, rest.trim()].filter(Boolean).join('\n\n'));
  };
  editor.toggle = (kind) => {
    const old = markupOf(el);
    if (markSelection(el)) rewrite(old, P.toggleBlocks(markupOf(el), kind, CARET));
  };
  el.addEventListener('focus', () => {
    activeEditor = editor;
    if (!el.firstChild) {
      const line = h('p', null, h('br'));
      el.append(line);
      window.getSelection().collapse(line, 0);
    }
    refreshFormatBar();
  });
  el.addEventListener('blur', (e) => {
    if (isWindowSwitch()) return;
    const selection = window.getSelection();
    editor.range = selection.rangeCount && el.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
    if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('#format-bar')) return;
    if (activeEditor === editor) activeEditor = null;
    refreshFormatBar();
    afterClick(() => { if (el.isConnected && document.activeElement !== el) show(get()); });
    if (o.after) o.after();
  });
  el.addEventListener('input', editor.store);
  el.addEventListener('paste', (e) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    insert(html ? markupOf(new DOMParser().parseFromString(html, 'text/html').body) : P.cleanText(e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n').trim(), o.max));
  });
  el.addEventListener('drop', (e) => e.preventDefault());
  el.addEventListener('beforeinput', (e) => { if (BLOCKED_FORMATS.has(e.inputType)) e.preventDefault(); });
  el.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const kind = e.shiftKey && e.code === 'Digit8' ? 'ul' : e.shiftKey && e.code === 'Digit7' ? 'ol' : e.altKey && e.code === 'Digit3' ? 'h' : '';
    if (kind) { e.preventDefault(); format(kind); return; }
    const key = e.key.toLowerCase();
    if ((key === 'z' || key === 'y') && stepBack(key === 'y' || e.shiftKey)) e.preventDefault();
  });
  show(get() || '');
  return el;
}

const ASSESSMENT_TEXT = {
  summary: { owner: () => A.conclusion, max: 20000 },
  conditions: { owner: () => A.conclusion, max: 20000 },
  description: { owner: () => A.project, max: 20000 },
  purpose: { owner: () => A.project, max: 4000 }
};

function assessmentText(key, label, after) {
  const { owner, max } = ASSESSMENT_TEXT[key];
  const set = (v) => {
    owner()[key] = P.cleanText(v, max);
    touch();
  };
  return richText(() => owner()[key], set, { label, id: 'text-' + key, max, placeholder: t('ph_' + key), after });
}

const FORMATS = [['bold', 'bold', 'bold', 'Ctrl+B'], ['italic', 'italic', 'italic', 'Ctrl+I'], ['h', 'heading', 'subheading', 'Ctrl+Alt+3'], ['ul', 'bullets', 'bullets', 'Ctrl+Shift+8'], ['ol', 'numbers', 'numbers', 'Ctrl+Shift+7']];

function hasFormat(command) {
  if (!activeEditor) return false;
  if (command === 'bold' || command === 'italic') return document.queryCommandState(command);
  const at = window.getSelection().anchorNode;
  const el = at && (at.nodeType === 1 ? at : at.parentElement);
  return !!el && activeEditor.el.contains(el) && !!el.closest(command === 'h' ? 'h4' : command);
}

function format(command) {
  if (!activeEditor) return;
  if (document.activeElement !== activeEditor.el) {
    const range = activeEditor.range;
    activeEditor.el.focus();
    if (range) {
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    }
  }
  if (command === 'bold' || command === 'italic') {
    document.execCommand(command);
    activeEditor.store();
  } else activeEditor.toggle(command);
  refreshFormatBar();
}

function formatBar() {
  return h('div', { class: 'format-bar', id: 'format-bar', role: 'toolbar', 'aria-label': t('formatBar') }, FORMATS.map(([command, iconName, key, shortcut]) => {
    const b = btn('', { icon: iconName, kind: 'ghost sm', label: t(key), title: t(key) + ' (' + shortcut + ')', disabled: true, pressed: 'false', onclick: () => format(command) });
    b.dataset.command = command;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    return b;
  }));
}

function refreshFormatBar() {
  const bar = document.getElementById('format-bar');
  if (!bar) return;
  for (const b of bar.children) {
    b.disabled = !activeEditor;
    b.setAttribute('aria-pressed', hasFormat(b.dataset.command) ? 'true' : 'false');
  }
}

document.addEventListener('selectionchange', () => { if (activeEditor) refreshFormatBar(); });

function headingField(get, set, o) {
  const el = growing(h('textarea', { class: 'head-in ' + (o.class || ''), rows: 1, maxlength: 200, 'aria-label': o.label, placeholder: o.placeholder, id: o.id, lang: A.lang }));
  el.value = get();
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
  el.addEventListener('input', () => {
    if (/[\r\n]/.test(el.value)) el.value = el.value.replace(/[\r\n]+/g, ' ');
    set(el.value);
  });
  el.addEventListener('blur', () => {
    if (isWindowSwitch()) return;
    afterClick(() => {
      if (!el.isConnected || document.activeElement === el) return;
      el.value = get();
      fitHeight(el);
    });
    if (o.after) o.after();
  });
  return el;
}
