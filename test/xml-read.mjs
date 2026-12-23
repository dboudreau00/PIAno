import assert from 'node:assert/strict';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeText(text, name) {
  assert.equal(/</.test(text), false, name + ': a raw < in text');
  return text.replace(/&([^;]{0,8});?/g, (whole, entity) => {
    if (/^#\d+$/.test(entity) && whole.endsWith(';')) return String.fromCodePoint(Number(entity.slice(1)));
    assert.ok(whole.endsWith(';') && ENTITIES[entity], name + ': a raw & near ' + JSON.stringify(whole));
    return ENTITIES[entity];
  });
}

class Node {
  constructor(name, attrs) { this.name = name; this.attrs = attrs; this.children = []; this.own = ''; }

  all(name) { return this.children.flatMap((x) => (x.name === name ? [x] : []).concat(x.all(name))); }

  text() { return this.own + this.children.map((x) => x.text()).join(''); }
}

// Strict on the parts of XML that Office files use: nesting, quoting, entities, duplicate attributes and allowed characters
export function parseXml(source, name) {
  const forbidden = [...source].find((c) => { const n = c.codePointAt(0); return (n < 32 && n !== 9 && n !== 10 && n !== 13) || n === 0xfffe || n === 0xffff; });
  assert.equal(forbidden, undefined, name + ': a character XML does not allow');
  assert.ok(source.startsWith('<?xml '), name + ': no XML declaration');
  const root = new Node('#document', {});
  const open = [root];
  const tag = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>/y;
  let at = source.indexOf('?>') + 2;
  while (at < source.length) {
    const next = source.indexOf('<', at);
    const text = source.slice(at, next < 0 ? source.length : next);
    if (text.trim() || open.length > 1) open.at(-1).own += decodeText(text, name);
    if (next < 0) break;
    tag.lastIndex = next;
    const m = tag.exec(source);
    assert.ok(m, name + ': a malformed tag near ' + JSON.stringify(source.slice(next, next + 80)));
    at = tag.lastIndex;
    if (m[1]) {
      assert.equal(open.at(-1).name, m[2], name + ': closing tags out of order');
      open.pop();
      continue;
    }
    const attrs = {};
    for (const [, key, value] of m[3].matchAll(/([\w:.-]+)="([^"]*)"/g)) {
      assert.equal(key in attrs, false, name + ': attribute ' + key + ' twice');
      attrs[key] = decodeText(value, name);
    }
    const node = new Node(m[2], attrs);
    open.at(-1).children.push(node);
    if (!m[4]) open.push(node);
  }
  assert.equal(open.length, 1, name + ': unclosed tags');
  assert.equal(root.children.length, 1, name + ': one root element');
  return root;
}
