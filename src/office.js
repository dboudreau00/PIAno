(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(Object.assign({}, require('./core.js'), require('./document.js')));
  else Object.assign(root.PIAno, factory(root.PIAno));
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  const { L, label, rt, utf8 } = P;
  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const OOXML = 'http://schemas.openxmlformats.org/';
  const RELATIONSHIP = OOXML + 'officeDocument/2006/relationships';
  const MAIN_TYPE = 'application/vnd.openxmlformats-officedocument.';
  const INCH = 1440;
  const EMU_PER_INCH = 914400;
  const MARGIN = 1296;
  const PAGES = { letter: [12240, 15840], a4: [11906, 16838] };
  const FILL = { head: 'F4F2EC', high: 'F9DCD6', medium: 'F6E6C4', low: 'E1EFE4' };
  const LINE = 'D9D5CC';
  const QUIET = '5C584F';
  const BODY_FONT = 'Calibri';
  const HEADING_FONT = 'Cambria';
  const CODE_FONT = 'Consolas';

  const NOT_XML = new RegExp('[' + [[0, 8], [11, 12], [14, 31], [0xfffe, 0xffff]].map((r) => String.fromCharCode(r[0]) + '-' + String.fromCharCode(r[1])).join('') + ']', 'g');
  const xml = (v) => String(v == null ? '' : v).replace(NOT_XML, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const relationships = (list) => XML_HEAD + '<Relationships xmlns="' + OOXML + 'package/2006/relationships">' +
    list.map((r) => '<Relationship Id="' + r[0] + '" Type="' + (r[1].includes('/') ? OOXML + r[1] : RELATIONSHIP + '/' + r[1]) + '" Target="' + r[2] + '"/>').join('') + '</Relationships>';

  const contentTypes = (overrides) => XML_HEAD + '<Types xmlns="' + OOXML + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
    overrides.concat([['/docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml'], ['/docProps/app.xml', MAIN_TYPE + 'extended-properties+xml']])
      .map((o) => '<Override PartName="' + o[0] + '" ContentType="' + (o[1].includes('/') ? o[1] : MAIN_TYPE + o[1]) + '"/>').join('') + '</Types>';

  function properties(a, m, now) {
    const at = new Date(now).toISOString().slice(0, 19) + 'Z';
    const author = xml(a.project.owner || a.project.org || 'PIAno');
    return [
      ['docProps/core.xml', XML_HEAD + '<cp:coreProperties xmlns:cp="' + OOXML + 'package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<dc:title>' + xml(m.title) + '</dc:title><dc:subject>' + xml(rt('kicker', m.lang)) + '</dc:subject><dc:creator>' + author + '</dc:creator><cp:lastModifiedBy>' + author + '</cp:lastModifiedBy>' +
        '<dcterms:created xsi:type="dcterms:W3CDTF">' + at + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + at + '</dcterms:modified><cp:contentStatus>' + xml(m.status) + '</cp:contentStatus><dc:language>' + m.lang + '-CA</dc:language></cp:coreProperties>'],
      ['docProps/app.xml', XML_HEAD + '<Properties xmlns="' + OOXML + 'officeDocument/2006/extended-properties"><Application>PIAno</Application><Company>' + xml(a.project.org) + '</Company></Properties>']
    ];
  }

  function pack(parts, now) {
    return P.zip(parts.map((p) => ({ name: p[0], data: typeof p[1] === 'string' ? utf8(p[1]) : p[1] })), now);
  }

  const val = (name, value) => '<w:' + name + ' w:val="' + xml(value) + '"/>';
  const fonts = (name) => '<w:rFonts w:ascii="' + name + '" w:hAnsi="' + name + '" w:eastAsia="' + name + '" w:cs="' + name + '"/>';

  function run(text, props) {
    const rPr = props ? '<w:rPr>' + props + '</w:rPr>' : '';
    return String(text == null ? '' : text).replace(/\r\n?/g, '\n').replace(/\t/g, ' ').split('\n')
      .map((line) => '<w:r>' + rPr + '<w:t xml:space="preserve">' + xml(line) + '</w:t></w:r>').join('<w:r><w:br/></w:r>');
  }

  const inlineRuns = (runs) => runs.map((r) => (r.br ? '<w:r><w:br/></w:r>' : run(r.text, (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '')))).join('');

  function para(style, content, o) {
    const x = o || {};
    return '<w:p><w:pPr>' + val('pStyle', style) + (x.isKept ? '<w:keepNext/>' : '') + (x.isNewPage ? '<w:pageBreakBefore/>' : '') +
      (x.numId ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + x.numId + '"/></w:numPr>' : '') + (x.numId && x.isInCell ? '<w:ind w:left="227" w:hanging="227"/>' : '') +
      (x.isCentred ? val('jc', 'center') : '') + (x.section || '') + '</w:pPr>' + content + '</w:p>';
  }

  const field = (code, shown) => '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ' + code + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' + run(shown) + '<w:r><w:fldChar w:fldCharType="end"/></w:r>';

  function pngSize(dataUrl) {
    const text = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
    const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
    if (bytes.length < 24) return null;
    const view = new DataView(bytes.buffer);
    const [width, height] = [view.getUint32(16), view.getUint32(20)];
    return width && height ? { bytes, width, height } : null;
  }

  function stylesXml(m) {
    const accent = P.accentOf(m.layout);
    const paragraph = (id, name, o) => '<w:style w:type="paragraph"' + (o.isDefault ? ' w:default="1"' : '') + (o.isOwn ? ' w:customStyle="1"' : '') + ' w:styleId="' + id + '">' + val('name', name) +
      (o.isDefault ? '' : val('basedOn', o.base || 'Normal')) + (o.next ? val('next', o.next) : '') + (o.rank ? val('uiPriority', o.rank) : '') + (o.isHidden ? '' : '<w:qFormat/>') +
      (o.p ? '<w:pPr>' + o.p + '</w:pPr>' : '') + (o.r ? '<w:rPr>' + o.r + '</w:rPr>' : '') + '</w:style>';
    const spacing = (before, after, line) => '<w:spacing w:before="' + before + '" w:after="' + after + '"' + (line ? ' w:line="' + line + '" w:lineRule="auto"' : '') + '/>';
    const size = (halfPoints) => val('sz', halfPoints) + val('szCs', halfPoints);
    const headed = (level, before, after, points, isRuled) => paragraph('Heading' + level, 'heading ' + level, {
      next: 'Normal', rank: 9,
      p: '<w:keepNext/><w:keepLines/>' + (level === 1 && m.layout.numbered ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '') +
        (isRuled ? '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="' + LINE + '"/></w:pBdr>' : '') + spacing(before, after) + val('outlineLvl', level - 1),
      r: fonts(HEADING_FONT) + '<w:b/>' + val('color', accent.text.toUpperCase()) + size(points * 2)
    });
    const border = (side) => '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="' + LINE + '"/>';
    const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('');
    return XML_HEAD + '<w:styles xmlns:w="' + OOXML + 'wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr>' + fonts(BODY_FONT) + size(22) + '<w:lang w:val="' + m.lang + '-CA" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr>' + spacing(0, 120, 264) + '</w:pPr></w:pPrDefault></w:docDefaults>' +
      paragraph('Normal', 'Normal', { isDefault: true }) +
      '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont">' + val('name', 'Default Paragraph Font') + val('uiPriority', 1) + '<w:semiHidden/><w:unhideWhenUsed/></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal">' + val('name', 'Normal Table') + val('uiPriority', 99) + '<w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      '<w:style w:type="numbering" w:default="1" w:styleId="NoList">' + val('name', 'No List') + val('uiPriority', 99) + '<w:semiHidden/><w:unhideWhenUsed/></w:style>' +
      paragraph('Title', 'Title', { next: 'Normal', rank: 10, p: '<w:keepNext/>' + spacing(60, 80, 240), r: fonts(HEADING_FONT) + '<w:b/>' + val('color', accent.text.toUpperCase()) + size(60) }) +
      paragraph('Subtitle', 'Subtitle', { next: 'Normal', rank: 11, p: spacing(0, 0), r: '<w:caps/>' + val('color', QUIET) + val('spacing', 24) + size(20) }) +
      headed(1, 360, 140, 16, true) + headed(2, 240, 80, 12.5) + headed(3, 160, 60, 11) +
      paragraph('ListBullet', 'List Bullet', { rank: 36, p: '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr>' + spacing(0, 60) + '<w:contextualSpacing/>' }) +
      paragraph('ListNumber', 'List Number', { rank: 36, p: spacing(0, 60) + '<w:contextualSpacing/>' }) +
      paragraph('TOCHeading', 'TOC Heading', { next: 'Normal', rank: 39, p: '<w:keepNext/>' + spacing(240, 160), r: fonts(HEADING_FONT) + '<w:b/>' + val('color', accent.text.toUpperCase()) + size(32) }) +
      paragraph('TOC1', 'toc 1', { next: 'Normal', rank: 39, isHidden: true, p: '<w:tabs><w:tab w:val="left" w:pos="440"/><w:tab w:val="right" w:leader="dot" w:pos="' + (PAGES[m.layout.page][0] - 2 * MARGIN) + '"/></w:tabs>' + spacing(60, 60) }) +
      paragraph('TOC2', 'toc 2', { next: 'Normal', rank: 39, isHidden: true, p: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + (PAGES[m.layout.page][0] - 2 * MARGIN) + '"/></w:tabs>' + spacing(0, 30) + '<w:ind w:left="440"/>', r: val('color', QUIET) + size(20) }) +
      paragraph('Header', 'header', { rank: 99, isHidden: true, p: spacing(0, 0, 240), r: val('color', QUIET) + size(17) }) +
      paragraph('Footer', 'footer', { rank: 99, isHidden: true, p: spacing(0, 0, 240), r: val('color', QUIET) + size(17) }) +
      paragraph('Organization', 'Organization', { isOwn: true, p: spacing(0, 240), r: val('color', '4E4A43') + size(28) }) +
      paragraph('Marking', 'Marking', { isOwn: true, p: spacing(0, 120), r: '<w:b/><w:caps/>' + val('spacing', 30) + size(20) }) +
      paragraph('QuietText', 'Quiet Text', { isOwn: true, p: spacing(0, 80), r: val('color', QUIET) + size(19) }) +
      paragraph('TableText', 'Table Text', { isOwn: true, p: spacing(0, 0, 250), r: size(18) }) +
      paragraph('TableHeading', 'Table Heading', { isOwn: true, base: 'TableText', p: '<w:keepNext/>', r: '<w:b/>' }) +
      paragraph('TableNote', 'Table Note', { isOwn: true, base: 'TableText', r: val('color', QUIET) + size(16) }) +
      paragraph('CoverText', 'Cover Text', { isOwn: true, p: '<w:spacing w:before="40" w:after="40"/>', r: size(21) }) +
      paragraph('TableGap', 'Table Gap', { isOwn: true, isHidden: true, p: '<w:spacing w:before="0" w:after="0" w:line="160" w:lineRule="exact"/>', r: size(8) }) +
      '<w:style w:type="character" w:styleId="Hyperlink">' + val('name', 'Hyperlink') + val('uiPriority', 99) + '<w:unhideWhenUsed/><w:rPr>' + val('color', '0563C1') + val('u', 'single') + '</w:rPr></w:style>' +
      '<w:style w:type="character" w:customStyle="1" w:styleId="Code">' + val('name', 'Code') + '<w:qFormat/><w:rPr>' + fonts(CODE_FONT) + size(16) + '</w:rPr></w:style>' +
      '<w:style w:type="table" w:customStyle="1" w:styleId="PIAnoTable">' + val('name', 'PIAno Table') + val('basedOn', 'TableNormal') + val('uiPriority', 59) + '<w:qFormat/><w:tblPr><w:tblBorders>' + borders + '</w:tblBorders><w:tblCellMar><w:top w:w="55" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="55" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      ['firstRow', 'firstCol'].map((part) => '<w:tblStylePr w:type="' + part + '"><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="' + FILL.head + '"/></w:tcPr></w:tblStylePr>').join('') + '</w:style></w:styles>';
  }

  function numberingXml(orderedLists) {
    const levels = (make) => [0, 1, 2].map((n) => '<w:lvl w:ilvl="' + n + '"><w:start w:val="1"/>' + make(n) + '</w:lvl>').join('');
    const indent = (n, step) => '<w:pPr><w:ind w:left="' + step * (n + 1) + '" w:hanging="' + step + '"/></w:pPr>';
    const abstract = (id, type, body) => '<w:abstractNum w:abstractNumId="' + id + '"><w:multiLevelType w:val="' + type + '"/>' + body + '</w:abstractNum>';
    const bullets = ['&#8226;', '&#9702;', '&#9642;'];
    return XML_HEAD + '<w:numbering xmlns:w="' + OOXML + 'wordprocessingml/2006/main">' +
      abstract(0, 'multilevel', '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:pStyle w:val="Heading1"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="640" w:hanging="640"/></w:pPr></w:lvl>') +
      abstract(1, 'hybridMultilevel', levels((n) => '<w:numFmt w:val="bullet"/><w:lvlText w:val="' + bullets[n] + '"/><w:lvlJc w:val="left"/>' + indent(n, 340) + '<w:rPr>' + fonts(BODY_FONT) + '</w:rPr>')) +
      abstract(2, 'hybridMultilevel', levels((n) => '<w:numFmt w:val="' + ['decimal', 'lowerLetter', 'lowerRoman'][n] + '"/><w:lvlText w:val="%' + (n + 1) + '."/><w:lvlJc w:val="left"/>' + indent(n, 380))) +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>' +
      orderedLists.map((id) => '<w:num w:numId="' + id + '"><w:abstractNumId w:val="2"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>').join('') + '</w:numbering>';
  }

  const settingsXml = (lang) => XML_HEAD + '<w:settings xmlns:w="' + OOXML + 'wordprocessingml/2006/main"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat>' +
    [['compatibilityMode', 15], ['overrideTableStyleFontSizeAndJustification', 1], ['enableOpenTypeFeatures', 1], ['doNotFlipMirrorIndents', 1], ['differentiateMultirowTableHeaders', 1]]
      .map((c) => '<w:compatSetting w:name="' + c[0] + '" w:uri="http://schemas.microsoft.com/office/word" w:val="' + c[1] + '"/>').join('') +
    '</w:compat><w:themeFontLang w:val="' + lang + '-CA"/><w:decimalSymbol w:val="' + (lang === 'fr' ? ',' : '.') + '"/><w:listSeparator w:val="' + (lang === 'fr' ? ';' : ',') + '"/></w:settings>';

  function renderDocx(a, lang, now) {
    const at = now == null ? Date.now() : now;
    const m = P.buildDocument(a, lang);
    const layout = m.layout;
    const [pageWidth, pageHeight] = PAGES[layout.page];
    const widthOf = (isWide) => (isWide ? pageHeight : pageWidth) - 2 * MARGIN;
    const orderedLists = [];
    const contents = [];
    const newOrderedList = () => {
      orderedLists.push(3 + orderedLists.length);
      return orderedLists[orderedLists.length - 1];
    };

    const markupParas = (markup, isInCell) => P.parseMarkup(markup).map((b) => {
      const body = isInCell ? 'TableText' : 'Normal';
      if (b.type === 'ul') return b.items.map((x) => para(isInCell ? body : 'ListBullet', inlineRuns(x), isInCell ? { numId: 2, isInCell } : null)).join('');
      if (b.type === 'ol') {
        const numId = newOrderedList();
        return b.items.map((x) => para(isInCell ? body : 'ListNumber', inlineRuns(x), { numId, isInCell })).join('');
      }
      return para(b.type === 'h' && !isInCell ? 'Heading3' : body, inlineRuns(b.runs));
    }).join('');

    function cellParas(cell, isHead, ownStyle) {
      const style = ownStyle || (isHead ? 'TableHeading' : 'TableText');
      if (cell === null || typeof cell !== 'object') return para(style, run(cell));
      const body = cell.markup !== undefined ? markupParas(cell.markup, true)
        : para(style, (cell.lead ? run(cell.lead + '  ', '<w:b/>' + val('color', QUIET)) : '') + run(cell.text, cell.isCode ? val('rStyle', 'Code') : ''), { isCentred: cell.isCentred });
      return (body || para(style, '')) + (cell.note ? para('TableNote', run(cell.note)) : '');
    }

    function tableXml(rows, widths, total, o) {
      const x = o || {};
      const sum = widths.reduce((n, w) => n + w, 0);
      const cols = widths.map((w) => Math.floor((total * w) / sum));
      cols[cols.length - 1] += total - cols.reduce((n, w) => n + w, 0);
      const cell = (c, i, isHead) => {
        const fill = isHead ? FILL.head : c && c.level ? FILL[c.level] : '';
        return '<w:tc><w:tcPr><w:tcW w:w="' + cols[i] + '" w:type="dxa"/>' + (fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>' : '') + '</w:tcPr>' + cellParas(c, isHead, x.style) + '</w:tc>';
      };
      return '<w:tbl><w:tblPr>' + val('tblStyle', 'PIAnoTable') + '<w:tblW w:w="' + total + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>' +
        '<w:tblLook w:val="' + (x.hasHeadColumn ? '0680' : '0620') + '" w:firstRow="' + (x.hasHeadColumn ? 0 : 1) + '" w:lastRow="0" w:firstColumn="' + (x.hasHeadColumn ? 1 : 0) + '" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr>' +
        '<w:tblGrid>' + cols.map((w) => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>' +
        rows.map((r, n) => {
          const isHeadRow = !x.hasHeadColumn && n === 0;
          return '<w:tr><w:trPr><w:cantSplit/>' + (x.isTall && !isHeadRow ? '<w:trHeight w:val="620" w:hRule="atLeast"/>' : '') + (isHeadRow ? '<w:tblHeader/>' : '') + '</w:trPr>' + r.map((c, i) => cell(c, i, isHeadRow || (x.hasHeadColumn && i === 0))).join('') + '</w:tr>';
        }).join('') + '</w:tbl>' + para('TableGap', '');
    }

    function headingPara(level, text, number, isNewPage) {
      const id = contents.length + 1;
      contents.push({ level, id, text, number });
      return para('Heading' + level, '<w:bookmarkStart w:id="' + id + '" w:name="_Toc' + String(id).padStart(9, '0') + '"/>' + run(text) + '<w:bookmarkEnd w:id="' + id + '"/>', { isNewPage });
    }

    function blockXml(b, isWide) {
      const total = widthOf(isWide);
      if (b.type === 'heading') return headingPara(2, b.text);
      if (b.type === 'plain') return para(b.isQuiet ? 'QuietText' : 'Normal', run(b.text), { isKept: b.isKept });
      if (b.type === 'text') return (b.title ? headingPara(2, b.title) : '') + markupParas(b.markup);
      if (b.type === 'facts') return tableXml(b.rows, [29, 71], total, { hasHeadColumn: true });
      return tableXml([b.heads].concat(b.rows), b.widths, b.isMatrix ? Math.min(total, 5.2 * INCH) : total, { isTall: b.isTall });
    }

    const logo = layout.logo ? pngSize(layout.logo) : null;
    const logoPara = () => {
      const scale = Math.min(1, (2.6 * 96) / logo.width, (0.9 * 96) / logo.height) * (EMU_PER_INCH / 96);
      const size = 'cx="' + Math.round(logo.width * scale) + '" cy="' + Math.round(logo.height * scale) + '"';
      return para('Normal', '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ' + size + '/><wp:docPr id="1" name="Logo" descr="' + xml(m.org || 'Logo') + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
        '<a:graphic><a:graphicData uri="' + OOXML + 'drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ' + size + '/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>');
    };

    const accent = P.accentOf(layout);
    const rule = '<w:p><w:pPr><w:pStyle w:val="TableGap"/><w:pBdr><w:bottom w:val="single" w:sz="18" w:space="1" w:color="' + accent.line.toUpperCase() + '"/></w:pBdr></w:pPr></w:p>';
    const space = (twips) => '<w:p><w:pPr><w:pStyle w:val="TableGap"/><w:spacing w:before="0" w:after="' + twips + '" w:line="160" w:lineRule="exact"/></w:pPr></w:p>';
    const front = (logo ? logoPara() : '') + (layout.cover ? space(logo ? 1900 : 2900) : '') + (m.marking ? para('Marking', run(m.marking)) : '') + para('Subtitle', run(m.subtitle)) + para('Title', run(m.title)) +
      (layout.cover ? (m.org ? para('Organization', run(m.org)) : '') + rule + para('TableGap', '') + tableXml(m.cover.slice(m.org ? 1 : 0), [29, 71], widthOf(false), { hasHeadColumn: true, style: 'CoverText' })
        : para('QuietText', run([m.org, m.status].filter(Boolean).join(', '))) + rule);

    const chunks = [{ isWide: false, xml: '' }];
    m.sections.forEach((s, n) => {
      if (chunks[chunks.length - 1].isWide !== s.isWide) chunks.push({ isWide: s.isWide, xml: '' });
      const chunk = chunks[chunks.length - 1];
      const isNewPage = n === 0 && layout.cover && chunks.length === 1;
      chunk.xml += headingPara(1, s.title, s.number, isNewPage) + s.blocks.map((b) => blockXml(b, s.isWide)).join('');
    });
    chunks[chunks.length - 1].xml += para('TableGap', '') + m.closing.map((x) => para('QuietText', run(x))).join('');

    const tocText = (c) => (c.level === 1 && layout.numbered ? run(c.number + '.') + '<w:r><w:tab/></w:r>' : '') + run(c.text);
    const toc = layout.contents ? '<w:sdt><w:sdtPr><w:docPartObj><w:docPartGallery w:val="Table of Contents"/><w:docPartUnique/></w:docPartObj></w:sdtPr><w:sdtContent>' +
      para('TOCHeading', run(rt('contents', lang)), { isNewPage: layout.cover }) +
      contents.map((c, n) => para('TOC' + c.level, (n === 0 ? '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-2" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' : '') +
        '<w:hyperlink w:anchor="_Toc' + String(c.id).padStart(9, '0') + '" w:history="1">' + tocText(c) + '</w:hyperlink>' + (n === contents.length - 1 ? '<w:r><w:fldChar w:fldCharType="end"/></w:r>' : ''))).join('') +
      '</w:sdtContent></w:sdt>' : '';
    chunks[0].xml = front + toc + chunks[0].xml;

    const hasWide = chunks.some((c) => c.isWide);
    const section = (isWide, isFirst) => '<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader' + (isWide ? 2 : 1) + '"/><w:footerReference w:type="default" r:id="rIdFooter' + (isWide ? 2 : 1) + '"/>' +
      (isFirst ? '' : '<w:type w:val="nextPage"/>') + '<w:pgSz w:w="' + (isWide ? pageHeight : pageWidth) + '" w:h="' + (isWide ? pageWidth : pageHeight) + '"' + (isWide ? ' w:orient="landscape"' : '') + '/>' +
      '<w:pgMar w:top="1440" w:right="' + MARGIN + '" w:bottom="' + MARGIN + '" w:left="' + MARGIN + '" w:header="708" w:footer="652" w:gutter="0"/><w:cols w:space="720"/>' + (isFirst && layout.cover ? '<w:titlePg/>' : '') + '</w:sectPr>';
    const body = chunks.map((c, n) => c.xml + (n < chunks.length - 1 ? para('TableGap', '', { section: section(c.isWide, n === 0) }) : section(c.isWide, n === 0))).join('');

    const namespaces = 'xmlns:w="' + OOXML + 'wordprocessingml/2006/main" xmlns:r="' + RELATIONSHIP + '"';
    const edge = (tag, isWide, left, right) => XML_HEAD + '<w:' + tag + ' ' + namespaces + '><w:p><w:pPr>' + val('pStyle', tag === 'hdr' ? 'Header' : 'Footer') +
      '<w:pBdr><w:' + (tag === 'hdr' ? 'bottom' : 'top') + ' w:val="single" w:sz="4" w:space="5" w:color="' + LINE + '"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="' + widthOf(isWide) + '"/></w:tabs></w:pPr>' + left + '<w:r><w:tab/></w:r>' + right + '</w:p></w:' + tag + '>';
    const pageNumber = run(rt('page', lang) + ' ') + field('PAGE', '1') + run(' ' + rt('pageOf', lang) + ' ') + field('NUMPAGES', '1');

    const parts = [];
    const overrides = [['/word/document.xml', 'wordprocessingml.document.main+xml'], ['/word/styles.xml', 'wordprocessingml.styles+xml'], ['/word/numbering.xml', 'wordprocessingml.numbering+xml'], ['/word/settings.xml', 'wordprocessingml.settings+xml']];
    const documentRels = [['rIdStyles', 'styles', 'styles.xml'], ['rIdNumbering', 'numbering', 'numbering.xml'], ['rIdSettings', 'settings', 'settings.xml']];
    parts.push(['word/document.xml', XML_HEAD + '<w:document ' + namespaces + ' xmlns:wp="' + OOXML + 'drawingml/2006/wordprocessingDrawing" xmlns:a="' + OOXML + 'drawingml/2006/main" xmlns:pic="' + OOXML + 'drawingml/2006/picture"><w:body>' + body + '</w:body></w:document>']);
    parts.push(['word/styles.xml', stylesXml(m)], ['word/numbering.xml', numberingXml(orderedLists)], ['word/settings.xml', settingsXml(m.lang)]);
    for (const isWide of hasWide ? [false, true] : [false]) {
      const n = isWide ? 2 : 1;
      parts.push(['word/header' + n + '.xml', edge('hdr', isWide, run(m.title), run(m.marking))], ['word/footer' + n + '.xml', edge('ftr', isWide, run(m.status), pageNumber)]);
      overrides.push(['/word/header' + n + '.xml', 'wordprocessingml.header+xml'], ['/word/footer' + n + '.xml', 'wordprocessingml.footer+xml']);
      documentRels.push(['rIdHeader' + n, 'header', 'header' + n + '.xml'], ['rIdFooter' + n, 'footer', 'footer' + n + '.xml']);
    }
    if (logo) {
      parts.push(['word/media/logo.png', logo.bytes]);
      documentRels.push(['rIdLogo', 'image', 'media/logo.png']);
    }
    parts.push(['word/_rels/document.xml.rels', relationships(documentRels)]);
    return assemble(a, m, at, 'word/document.xml', overrides, parts);
  }

  function assemble(a, m, now, main, overrides, parts) {
    const root = relationships([['rId1', 'officeDocument', main], ['rId2', 'package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'extended-properties', 'docProps/app.xml']]);
    return pack([['[Content_Types].xml', contentTypes(overrides)], ['_rels/.rels', root]].concat(parts, properties(a, m, now)), now);
  }

  const SHEET_STYLE = { text: 0, head: 1, date: 2, high: 3, medium: 4, low: 5 };

  function sheetXml(sheet, isFirst) {
    const letter = (i) => String.fromCharCode(65 + i);
    const cell = (v, r, c) => {
      const ref = letter(c) + r;
      const text = (shown, style) => '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t>' + xml(String(shown).replace(/\r\n?/g, '\n').trim()) + '</t></is></c>';
      if (r === 1) return text(v, SHEET_STYLE.head);
      if (v === '' || v === null || v === undefined) return '<c r="' + ref + '" s="0"/>';
      if (typeof v === 'number') return '<c r="' + ref + '" s="0"><v>' + v + '</v></c>';
      if (v.date) return '<c r="' + ref + '" s="' + SHEET_STYLE.date + '"><v>' + v.date + '</v></c>';
      return v.level ? text(v.text, SHEET_STYLE[v.level]) : text(v, SHEET_STYLE.text);
    };
    const rows = [sheet.columns.map((c) => c[0])].concat(sheet.rows);
    const range = 'A1:' + letter(sheet.columns.length - 1) + rows.length;
    return XML_HEAD + '<worksheet xmlns="' + OOXML + 'spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="' + range + '"/><sheetViews><sheetView' + (isFirst ? ' tabSelected="1"' : '') + ' workbookViewId="0">' +
      '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
      '<cols>' + sheet.columns.map((c, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + c[1] + '" customWidth="1"/>').join('') + '</cols>' +
      '<sheetData>' + rows.map((r, n) => '<row r="' + (n + 1) + '">' + r.map((v, i) => cell(v, n + 1, i)).join('') + '</row>').join('') + '</sheetData>' +
      (sheet.rows.length && !sheet.isPlain ? '<autoFilter ref="' + range + '"/>' : '') + '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  }

  function sheetsOf(a, m, lang) {
    const g = (key) => rt(key, lang);
    const name = (en, fr) => (lang === 'fr' ? fr : en);
    const date = (v) => {
      const ms = /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? Date.parse(v + 'T00:00:00Z') : NaN;
      return Number.isNaN(ms) ? '' : { date: ms / 86400000 + 25569 };
    };
    const level = (likelihood, impact) => {
      const key = P.riskLevel(P.riskScore(likelihood, impact));
      return key ? { text: label('level', key, lang), level: key } : '';
    };
    const yesNo = (v) => g(v ? 'yes' : 'no');
    const scoped = a.frameworks.filter((f) => P.inScope(a, f.id));
    return [
      { name: name('Overview', 'Vue d\'ensemble'), isPlain: true, columns: [[g('kicker'), 38], [m.title, 70]], rows: [
        [g('organization'), a.project.org], [g('owner'), a.project.owner], [g('privacyOfficer'), a.project.privacyOfficer], [g('status'), m.status], [g('lastChanged'), date(P.lastChanged(a))],
        [g('decision'), label('decision', a.conclusion.decision, lang)], [g('conditions'), P.plainText(a.conclusion.conditions)], [g('review'), date(a.conclusion.reviewDate)], [g('currentHash'), P.contentHash(a)]
      ] },
      { name: name('Data inventory', 'Inventaire'), columns: [['ID', 7], [g('element'), 28], [g('category'), 22], [g('sensitive'), 11], [g('purpose'), 30], [g('source'), 22], [g('retention'), 26], [g('location'), 22], [g('access'), 22], [g('recipients'), 24]],
        rows: a.data.map((x) => [x.id, x.element, label('category', x.category, lang), yesNo(x.sensitive), x.purpose, x.source, x.retention, x.location, x.access, x.recipients]) },
      { name: name('Requirements', 'Exigences'), columns: [[g('framework'), 30], [g('ref'), 18], [g('question'), 70], [g('answer'), 14], [g('note'), 40]],
        rows: scoped.flatMap((f) => P.items(f.data).map((it) => {
          const answer = (a.answers[f.id] || {})[it.id] || {};
          return [L(f.data.title, lang), L(it.ref, lang), L(it.q, lang), label('answer', answer.status || '', lang), answer.note || ''];
        })) },
      { name: name('Transfers', 'Communications'), columns: [['ID', 7], [g('recipient'), 26], [g('country'), 22], [g('purpose'), 28], [g('dataSent'), 28], [g('sensitivity'), 13], [g('measures'), 46], [g('legal'), 46], [g('agreement'), 16], [g('adequate'), 18]],
        rows: a.transfers.map((x) => [x.id, x.recipient, x.country, x.purpose, x.data, label('sensitivity', x.sensitivity, lang), P.plainText(x.measures), P.plainText(x.legal), yesNo(x.agreement), label('adequate', x.adequate, lang)]) },
      { name: name('Risks', 'Risques'), columns: [['ID', 7], [g('risk'), 46], [g('ref'), 34], [g('likelihood'), 12], [g('impact'), 10], [g('before'), 16], [g('mitigation'), 50], [g('riskOwner'), 20], [g('due'), 12],
        [g('likelihood') + ' (2)', 14], [g('impact') + ' (2)', 12], [g('after'), 16], [g('status'), 12]],
        rows: a.risks.map((r) => [r.id, r.title, P.sourceLabel(a, r.source, lang), r.likelihood, r.impact, level(r.likelihood, r.impact), P.plainText(r.measures), r.owner, date(r.due),
          r.residualLikelihood || '', r.residualImpact || '', level(r.residualLikelihood, r.residualImpact), label('riskStatus', r.status, lang)]) }
    ];
  }

  function renderXlsx(a, lang, now) {
    const at = now == null ? Date.now() : now;
    const m = P.buildDocument(a, lang);
    const sheets = sheetsOf(a, m, lang);
    const wrap = '<alignment vertical="top" wrapText="1"/>';
    const xf = (o) => '<xf numFmtId="' + (o.format || 0) + '" fontId="' + (o.font || 0) + '" fillId="' + (o.fill || 0) + '" borderId="0" xfId="0"' + (o.format ? ' applyNumberFormat="1"' : '') + (o.font ? ' applyFont="1"' : '') + (o.fill ? ' applyFill="1"' : '') + ' applyAlignment="1">' + wrap + '</xf>';
    const fill = (rgb) => '<fill><patternFill patternType="solid"><fgColor rgb="FF' + rgb + '"/><bgColor indexed="64"/></patternFill></fill>';
    const styles = XML_HEAD + '<styleSheet xmlns="' + OOXML + 'spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts>' +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>' +
      '<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + [FILL.head, FILL.high, FILL.medium, FILL.low].map(fill).join('') + '</fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="6">' + [{}, { font: 1, fill: 2 }, { format: 164 }, { fill: 3 }, { fill: 4 }, { fill: 5 }].map(xf).join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    const workbook = XML_HEAD + '<workbook xmlns="' + OOXML + 'spreadsheetml/2006/main" xmlns:r="' + RELATIONSHIP + '"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews><sheets>' +
      sheets.map((s, i) => '<sheet name="' + xml(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>';
    const parts = [['xl/workbook.xml', workbook], ['xl/styles.xml', styles]].concat(sheets.map((s, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(s, i === 0)]));
    parts.push(['xl/_rels/workbook.xml.rels', relationships(sheets.map((s, i) => ['rId' + (i + 1), 'worksheet', 'worksheets/sheet' + (i + 1) + '.xml']).concat([['rIdStyles', 'styles', 'styles.xml']]))]);
    const overrides = [['/xl/workbook.xml', 'spreadsheetml.sheet.main+xml'], ['/xl/styles.xml', 'spreadsheetml.styles+xml']].concat(sheets.map((s, i) => ['/xl/worksheets/sheet' + (i + 1) + '.xml', 'spreadsheetml.worksheet+xml']));
    return assemble(a, m, at, 'xl/workbook.xml', overrides, parts);
  }

  function buildBundle(a, lang, now) {
    const base = P.slug(a.project.name) + '-pia';
    const file = (name, data) => ({ name: base + '/' + name, data: typeof data === 'string' ? utf8(data) : data });
    const files = [
      file('report.docx', renderDocx(a, lang, now)), file('registers.xlsx', renderXlsx(a, lang, now)), file('report.html', P.renderReportHtml(a, lang)), file('report.md', P.renderReportMarkdown(a, lang)),
      file('risks.csv', P.risksCsv(a, lang)), file('data-inventory.csv', P.dataCsv(a))
    ];
    if (P.status(a) === 'approved') files.push(file('record.json', P.recordFile(a)));
    files.push(file('assessment.json', JSON.stringify(a, null, 2) + '\n'));
    files.push(file('VERIFY.txt', 'Open assessment.json on the Verify page of piano.html, or run: node verify.mjs assessment.json\n'));
    return P.zip(files, now);
  }

  return { renderDocx, renderXlsx, buildBundle };
});
