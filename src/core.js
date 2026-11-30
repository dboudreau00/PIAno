(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PIAno = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERSION = '0.5.0';
  const FRAMEWORK_SCHEMA = 'piano.framework/1';
  const ASSESSMENT_SCHEMA = 'piano.assessment/1';
  const RECORD_SCHEMA = 'piano.record/1';
  const LANGS = ['en', 'fr'];
  const ANSWERS = ['yes', 'partly', 'no', 'na'];
  const SCREEN = ['yes', 'no', 'unsure'];
  const DECISIONS = ['proceed', 'conditions', 'stop'];
  const CATEGORIES = ['identity', 'contact', 'government-id', 'financial', 'health', 'biometric', 'location', 'online', 'employment', 'education', 'children', 'other'];
  const SENSITIVITY = ['low', 'medium', 'high'];
  const RISK_STATUS = ['open', 'treated', 'accepted'];
  const MEDIUM = ['electronic', 'paper', 'both'];
  const LIMITS = { short: 200, text: 4000, note: 2000, long: 20000, list: 200, frameworks: 12 };

  const LABELS = {
    answer: { yes: ['Yes', 'Oui'], partly: ['Partly', 'En partie'], no: ['No', 'Non'], na: ['N.A.', 'S. O.'], '': ['Not answered', 'Sans réponse'] },
    screen: { yes: ['Yes', 'Oui'], no: ['No', 'Non'], unsure: ['Not sure', 'Incertain'], '': ['Not answered', 'Sans réponse'] },
    applies: { applies: ['Applies', "S'applique"], 'not-applicable': ['Does not apply', "Ne s'applique pas"], unknown: ['Not determined yet', 'À déterminer'] },
    obligation: { required: ['Required by law', 'Exigée par la loi'], recommended: ['Recommended', 'Recommandée'] },
    likelihood: { 1: ['Low', 'Faible'], 2: ['Medium', 'Moyenne'], 3: ['High', 'Élevée'] },
    impact: { 1: ['Low', 'Faible'], 2: ['Medium', 'Moyen'], 3: ['High', 'Élevé'] },
    level: { low: ['Low', 'Faible'], medium: ['Medium', 'Moyen'], high: ['High', 'Élevé'] },
    decision: { proceed: ['Proceed', "Aller de l'avant"], conditions: ['Proceed with conditions', "Aller de l'avant sous conditions"], stop: ['Do not proceed', "Ne pas aller de l'avant"], '': ['No decision yet', 'Aucune décision'] },
    category: {
      identity: ['Identity', 'Identité'], contact: ['Contact details', 'Coordonnées'], 'government-id': ['Government identifiers', 'Identifiants gouvernementaux'],
      financial: ['Financial', 'Financiers'], health: ['Health', 'Santé'], biometric: ['Biometric', 'Biométriques'], location: ['Location', 'Localisation'],
      online: ['Online identifiers', 'Identifiants en ligne'], employment: ['Employment', 'Emploi'], education: ['Education', 'Éducation'],
      children: ["Children's information", 'Renseignements sur des enfants'], other: ['Other', 'Autres']
    },
    sensitivity: { low: ['Low', 'Faible'], medium: ['Medium', 'Moyenne'], high: ['High', 'Élevée'] },
    riskStatus: { open: ['Open', 'Ouvert'], treated: ['Treated', 'Traité'], accepted: ['Accepted', 'Accepté'] },
    status: { draft: ['Draft', 'Ébauche'], approved: ['Approved', 'Approuvée'], changed: ['Changed since approval', "Modifiée depuis l'approbation"] },
    role: { owner: ['Project owner', 'Responsable du projet'], privacy: ['Privacy officer', 'Responsable de la protection des renseignements personnels'] },
    medium: { electronic: ['Electronic', 'Électronique'], paper: ['Paper', 'Papier'], both: ['Electronic and paper', 'Électronique et papier'], '': ['', ''] },
    adequate: { yes: ['Adequate', 'Adéquate'], no: ['Not adequate', 'Non adéquate'], '': ['Not concluded', 'Non conclue'] },
    yesno: { true: ['Yes', 'Oui'], false: ['No', 'Non'] }
  };

  const RT = {
    kicker: ['Privacy impact assessment', 'Évaluation des facteurs relatifs à la vie privée'],
    draft: ['Draft, not approved', 'Ébauche, non approuvée'],
    approvedV: ['Approved, version {n}, {date}', 'Approuvée, version {n}, {date}'],
    changedV: ['Changed since version {n} was approved', "Modifiée depuis l'approbation de la version {n}"],
    organization: ['Organization', 'Organisation'],
    owner: ['Project owner', 'Responsable du projet'],
    privacyOfficer: ['Privacy officer', 'Responsable de la protection des renseignements personnels'],
    launch: ['Planned launch', 'Mise en service prévue'],
    decision: ['Decision', 'Décision'],
    description: ['Description', 'Description'],
    purpose: ['Purposes', 'Finalités'],
    proportionality: ['Proportionality', 'Proportionnalité'],
    people: ['People concerned (approximate number)', 'Personnes concernées (nombre approximatif)'],
    storage: ['Where the information is kept and who has it', 'Lieu de conservation et détenteurs des renseignements'],
    medium: ['Medium', 'Support'],
    frameworks: ['Frameworks', 'Cadres'],
    framework: ['Framework', 'Cadre'],
    obligation: ['Obligation', 'Obligation'],
    applicability: ['Applies?', "S'applique?"],
    answered: ['Answered', 'Répondues'],
    data: ['Data inventory', 'Inventaire des renseignements'],
    element: ['Information', 'Renseignement'],
    category: ['Category', 'Catégorie'],
    sensitive: ['Sensitive', 'Sensible'],
    source: ['Source', 'Source'],
    retention: ['Retention', 'Conservation'],
    location: ['Location', 'Emplacement'],
    access: ['Access', 'Accès'],
    recipients: ['Shared with', 'Communiqué à'],
    requirements: ['Requirements', 'Exigences'],
    ref: ['Reference', 'Référence'],
    question: ['Question', 'Question'],
    answer: ['Answer', 'Réponse'],
    note: ['Note', 'Note'],
    transfers: ['Communications outside Quebec', "Communications à l'extérieur du Québec"],
    recipient: ['Recipient', 'Destinataire'],
    country: ['Destination', 'Destination'],
    sensitivity: ['Sensitivity', 'Sensibilité'],
    measures: ['Protection measures', 'Mesures de protection'],
    legal: ['Legal framework at destination', 'Régime juridique à destination'],
    agreement: ['Written agreement', 'Entente écrite'],
    adequate: ['Conclusion', 'Conclusion'],
    risks: ['Risks', 'Risques'],
    risk: ['Risk', 'Risque'],
    before: ['Before measures', 'Avant les mesures'],
    after: ['After measures', 'Après les mesures'],
    mitigation: ['Measures', 'Mesures'],
    due: ['Due', 'Échéance'],
    status: ['Status', 'État'],
    matrix: ['Risk matrix', 'Matrice des risques'],
    likelihood: ['Likelihood', 'Probabilité'],
    impact: ['Impact', 'Impact'],
    conclusion: ['Conclusion', 'Conclusion'],
    summary: ['Summary and recommendation', 'Sommaire et recommandation'],
    conditions: ['Conditions', 'Conditions'],
    review: ['Next review', 'Prochaine révision'],
    approvals: ['Approvals', 'Approbations'],
    role: ['Role', 'Rôle'],
    name: ['Name', 'Nom'],
    date: ['Date', 'Date'],
    history: ['Approved versions', 'Versions approuvées'],
    version: ['Version', 'Version'],
    approvedAt: ['Approved', 'Approuvée le'],
    contentHash: ['Content SHA-256', 'SHA-256 du contenu'],
    integrity: ['Integrity', 'Intégrité'],
    currentHash: ['Current content SHA-256', 'SHA-256 du contenu actuel'],
    lastHash: ['Last approved version hash', 'Empreinte de la dernière version approuvée'],
    hashNote: ['Record the version hash outside this file, such as in a ticket or a register. A hash kept only in the file it protects shows nothing if both are rewritten.', "Consignez l'empreinte de la version ailleurs que dans ce fichier, par exemple dans un billet ou un registre. Une empreinte conservée seulement dans le fichier qu'elle protège ne prouve rien si les deux sont réécrits."],
    checksOk: ['All integrity checks passed.', "Toutes les vérifications d'intégrité ont réussi."],
    checksBad: ['Integrity checks failed: {list}.', "Échec des vérifications d'intégrité : {list}."],
    notes: ['Notes on the frameworks', 'Remarques sur les cadres'],
    generated: ['Generated by PIAno {v}.', 'Produit par PIAno {v}.'],
    none: ['None', 'Aucun'],
    notAnswered: ['Not answered', 'Sans réponse'],
    noApplicable: ['No framework applies yet. Complete the screening.', "Aucun cadre ne s'applique encore. Remplissez le tri préliminaire."],
    yes: ['Yes', 'Oui'],
    no: ['No', 'Non']
  };

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const iso = (ms) => new Date(ms).toISOString();
  const hex = (u8) => Array.prototype.map.call(u8, (b) => b.toString(16).padStart(2, '0')).join('');
  const utf8 = (s) => new TextEncoder().encode(s);
  const li = (lang) => (lang === 'fr' ? 1 : 0);

  function label(kind, value, lang) {
    const set = LABELS[kind];
    const v = set ? set[String(value == null ? '' : value)] : null;
    return v ? v[li(lang)] : String(value == null ? '' : value);
  }

  function rt(key, lang, vars) {
    const v = RT[key];
    let s = v ? v[li(lang)] : key;
    if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
    return s;
  }

  const L = (obj, lang) => (isObj(obj) ? (lang === 'fr' ? obj.fr || obj.en : obj.en || obj.fr) || '' : '');

  const BAD_CHARS = (() => {
    const ranges = [[0, 8], [11, 12], [14, 31], [127, 127], [0x202a, 0x202e], [0x2066, 0x2069]];
    return new RegExp('[' + ranges.map((r) => String.fromCharCode(r[0]) + '-' + String.fromCharCode(r[1])).join('') + ']', 'g');
  })();

  function cleanText(v, max) {
    if (typeof v !== 'string') return '';
    return v.replace(BAD_CHARS, '').slice(0, max == null ? LIMITS.text : max);
  }

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function sha256Bytes(bytes) {
    const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const len = bytes.length;
    const padded = new Uint8Array(Math.ceil((len + 9) / 64) * 64);
    padded.set(bytes);
    padded[len] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, Math.floor((len * 8) / 4294967296));
    view.setUint32(padded.length - 4, (len * 8) >>> 0);
    const w = new Uint32Array(64);
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15];
        const y = w[i - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, h[i]);
    return out;
  }

  const sha256Hex = (str) => hex(sha256Bytes(utf8(str)));

  function canonical(v) {
    if (v === null) return 'null';
    const t = typeof v;
    if (t === 'string') return JSON.stringify(v);
    if (t === 'boolean') return v ? 'true' : 'false';
    if (t === 'number') {
      if (!Number.isFinite(v)) throw new Error('Cannot hash a number that is not finite');
      return JSON.stringify(v);
    }
    if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
    if (t === 'object') {
      const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
      return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
    }
    throw new Error('Cannot hash a value of type ' + t);
  }

  function randomId(len) {
    const n = len || 8;
    const b = new Uint8Array(n);
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    if (c && c.getRandomValues) c.getRandomValues(b);
    else for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
    return hex(b);
  }

  const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const SEMVER_RE = /^\d+\.\d+\.\d+$/;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function validateFramework(input) {
    const errors = [];
    const fail = (path, msg) => errors.push(path + ': ' + msg);
    if (!isObj(input)) return { ok: false, errors: ['framework: must be an object'], framework: null };
    if (poisoned(input, 0)) return { ok: false, errors: ['framework: contains keys that are not allowed or is nested too deeply'], framework: null };
    const text =(v, path, max, required) => {
      if (v === undefined && !required) return '';
      if (typeof v !== 'string') { fail(path, 'must be text'); return ''; }
      if (v.length > max) { fail(path, 'is longer than ' + max + ' characters'); return v.slice(0, max); }
      BAD_CHARS.lastIndex = 0;
      if (BAD_CHARS.test(v)) { fail(path, 'contains control or direction characters'); return ''; }
      if (required && !v.trim()) fail(path, 'is required');
      return v;
    };
    const bi = (v, path, max, required) => {
      if (v === undefined && !required) return { en: '', fr: '' };
      if (!isObj(v)) { fail(path, 'must have en and fr text'); return { en: '', fr: '' }; }
      return { en: text(v.en, path + '.en', max, required), fr: text(v.fr, path + '.fr', max, required) };
    };
    const list = (v, path, max, each) => {
      if (v === undefined) return [];
      if (!Array.isArray(v)) { fail(path, 'must be a list'); return []; }
      if (v.length > max) fail(path, 'has more than ' + max + ' items');
      return v.slice(0, max).map((x, i) => each(x, path + '[' + i + ']'));
    };
    const ident = (v, path, seen) => {
      if (typeof v !== 'string' || !ID_RE.test(v)) { fail(path, 'must be lowercase letters, digits and hyphens'); return ''; }
      if (seen) { if (seen.has(v)) fail(path, 'is used twice'); seen.add(v); }
      return v;
    };

    if (input.schema !== FRAMEWORK_SCHEMA) fail('schema', 'must be "' + FRAMEWORK_SCHEMA + '"');
    const out = { schema: FRAMEWORK_SCHEMA };
    out.id = ident(input.id, 'id');
    out.version = typeof input.version === 'string' && SEMVER_RE.test(input.version) ? input.version : (fail('version', 'must look like 1.0.0'), '');
    out.title = bi(input.title, 'title', LIMITS.short, true);
    out.law = bi(input.law, 'law', 300, true);
    out.obligation = input.obligation === 'required' || input.obligation === 'recommended' ? input.obligation : (fail('obligation', 'must be "required" or "recommended"'), 'recommended');
    out.rule = input.rule === 'all' || input.rule === 'any' ? input.rule : (fail('rule', 'must be "all" or "any"'), 'any');
    out.summary = bi(input.summary, 'summary', 1500, true);
    const sq = new Set();
    out.screening = list(input.screening, 'screening', 10, (s, p) => {
      if (!isObj(s)) { fail(p, 'must be an object'); return { id: '', q: { en: '', fr: '' }, help: { en: '', fr: '' } }; }
      return { id: ident(s.id, p + '.id', sq), q: bi(s.q, p + '.q', 600, true), help: bi(s.help, p + '.help', 600, false) };
    });
    if (!out.screening.length) fail('screening', 'needs at least one question');
    const secIds = new Set();
    const itemIds = new Set();
    out.sections = list(input.sections, 'sections', 20, (s, p) => {
      if (!isObj(s)) { fail(p, 'must be an object'); return null; }
      return {
        id: ident(s.id, p + '.id', secIds),
        title: bi(s.title, p + '.title', LIMITS.short, true),
        items: list(s.items, p + '.items', 40, (it, q) => {
          if (!isObj(it)) { fail(q, 'must be an object'); return null; }
          return {
            id: ident(it.id, q + '.id', itemIds),
            ref: bi(it.ref, q + '.ref', 80, true),
            q: bi(it.q, q + '.q', 1000, true),
            help: bi(it.help, q + '.help', 800, false),
            risk: bi(it.risk, q + '.risk', 400, true)
          };
        }).filter(Boolean)
      };
    }).filter(Boolean);
    if (!out.sections.some((s) => s.items.length)) fail('sections', 'need at least one item');
    out.disclaimer = bi(input.disclaimer, 'disclaimer', 800, false);
    return { ok: errors.length === 0, errors, framework: out };
  }

  const frameworkHash = (fw) => sha256Hex(canonical(fw));
  const items = (fw) => fw.sections.flatMap((s) => s.items.map((it) => Object.assign({ section: s.id }, it)));

  function blankProject() {
    return { name: '', org: '', description: '', purpose: '', owner: '', privacyOfficer: '', launch: '', people: '', storage: '', medium: '' };
  }

  function attachFramework(a, fw, custom) {
    if (a.frameworks.some((f) => f.id === fw.id)) throw new Error('That framework is already in this assessment');
    if (a.frameworks.length >= LIMITS.frameworks) throw new Error('Too many frameworks');
    a.frameworks.push({ id: fw.id, version: fw.version, hash: frameworkHash(fw), custom: !!custom, data: fw });
    a.screening[fw.id] = {};
    for (const s of fw.screening) a.screening[fw.id][s.id] = '';
    a.answers[fw.id] = {};
    for (const it of items(fw)) a.answers[fw.id][it.id] = { status: '', note: '' };
  }

  function newAssessment(opts) {
    const o = opts || {};
    const now = o.now == null ? Date.now() : o.now;
    const a = {
      schema: ASSESSMENT_SCHEMA,
      id: o.id || randomId(),
      tool: 'piano ' + VERSION,
      createdAt: iso(now),
      updatedAt: iso(now),
      lang: o.lang === 'fr' ? 'fr' : 'en',
      project: blankProject(),
      frameworks: [],
      screening: {},
      answers: {},
      data: [],
      transfers: [],
      risks: [],
      conclusion: { summary: '', decision: '', conditions: '', reviewDate: '' },
      approvals: [{ role: 'owner', name: '', date: '' }, { role: 'privacy', name: '', date: '' }],
      revisions: []
    };
    const custom = new Set(o.custom || []);
    for (const fw of o.frameworks || []) attachFramework(a, fw, custom.has(fw.id));
    if (o.name) a.project.name = cleanText(o.name, LIMITS.short);
    return a;
  }

  function addFramework(a, fw, custom) { attachFramework(a, fw, custom); }

  function removeFramework(a, id) {
    a.frameworks = a.frameworks.filter((f) => f.id !== id);
    delete a.screening[id];
    delete a.answers[id];
  }

  const findFramework = (a, id) => a.frameworks.find((f) => f.id === id) || null;

  function applicability(a, id) {
    const f = findFramework(a, id);
    if (!f) return 'not-applicable';
    const vals = f.data.screening.map((s) => (a.screening[id] || {})[s.id] || '');
    if (f.data.rule === 'all') {
      if (vals.some((v) => v === 'no')) return 'not-applicable';
      return vals.every((v) => v === 'yes') ? 'applies' : 'unknown';
    }
    if (vals.some((v) => v === 'yes')) return 'applies';
    return vals.every((v) => v === 'no') ? 'not-applicable' : 'unknown';
  }

  const inScope = (a, id) => applicability(a, id) !== 'not-applicable';

  function progress(a) {
    const out = {};
    for (const f of a.frameworks) {
      const c = { total: 0, answered: 0, yes: 0, partly: 0, no: 0, na: 0, applies: applicability(a, f.id) };
      for (const it of items(f.data)) {
        c.total++;
        const s = ((a.answers[f.id] || {})[it.id] || {}).status || '';
        if (s) { c.answered++; c[s]++; }
      }
      out[f.id] = c;
    }
    return out;
  }

  const riskScore = (l, i) => (Number(l) || 0) * (Number(i) || 0);
  function riskLevel(score) {
    if (!score) return '';
    if (score >= 6) return 'high';
    if (score >= 3) return 'medium';
    return 'low';
  }

  function nextId(list, prefix) {
    let max = 0;
    for (const x of list) {
      const m = /^[a-z]+-?(\d+)$/.exec(x.id || '');
      if (m) max = Math.max(max, Number(m[1]));
    }
    return prefix + (max + 1);
  }

  const level = (v) => ([1, 2, 3].includes(Number(v)) ? Number(v) : 0);
  const pick = (v, set, dflt) => (set.includes(v) ? v : dflt);

  function addData(a, f) {
    if (a.data.length >= LIMITS.list) throw new Error('Too many entries');
    const element = cleanText(f.element, LIMITS.short).trim();
    if (!element) throw new Error('Name the information');
    const item = {
      id: nextId(a.data, 'd'), element, category: pick(f.category, CATEGORIES, 'other'), sensitive: !!f.sensitive,
      purpose: cleanText(f.purpose || '', LIMITS.short).trim(), source: cleanText(f.source || '', LIMITS.short).trim(),
      retention: cleanText(f.retention || '', LIMITS.short).trim(), location: cleanText(f.location || '', LIMITS.short).trim(),
      access: cleanText(f.access || '', LIMITS.short).trim(), recipients: cleanText(f.recipients || '', LIMITS.short).trim()
    };
    a.data.push(item);
    return item;
  }

  function addTransfer(a, f) {
    if (a.transfers.length >= LIMITS.list) throw new Error('Too many entries');
    const recipient = cleanText(f.recipient, LIMITS.short).trim();
    if (!recipient) throw new Error('Name the recipient');
    const item = {
      id: nextId(a.transfers, 't'), recipient, country: cleanText(f.country || '', LIMITS.short).trim(),
      purpose: cleanText(f.purpose || '', LIMITS.short).trim(), data: cleanText(f.data || '', LIMITS.short).trim(),
      sensitivity: pick(f.sensitivity, SENSITIVITY, 'medium'), measures: cleanText(f.measures || '', LIMITS.note).trim(),
      legal: cleanText(f.legal || '', LIMITS.note).trim(), agreement: !!f.agreement, adequate: pick(f.adequate, ['yes', 'no', ''], '')
    };
    a.transfers.push(item);
    return item;
  }

  function addRisk(a, f) {
    if (a.risks.length >= LIMITS.list) throw new Error('Too many entries');
    const title = cleanText(f.title, 400).trim();
    if (!title) throw new Error('Describe the risk');
    const item = {
      id: nextId(a.risks, 'r'), title, source: cleanText(f.source || '', 140),
      likelihood: level(f.likelihood) || 2, impact: level(f.impact) || 2,
      measures: cleanText(f.measures || '', LIMITS.note).trim(), owner: cleanText(f.owner || '', LIMITS.short).trim(),
      due: DATE_RE.test(f.due || '') ? f.due : '',
      residualLikelihood: level(f.residualLikelihood), residualImpact: level(f.residualImpact),
      status: pick(f.status, RISK_STATUS, 'open')
    };
    a.risks.push(item);
    return item;
  }

  function riskFromItem(a, fwId, itemId, lang) {
    const f = findFramework(a, fwId);
    const it = f ? items(f.data).find((x) => x.id === itemId) : null;
    if (!it) throw new Error('No such requirement');
    const source = fwId + ':' + itemId;
    if (a.risks.some((r) => r.source === source)) throw new Error('A risk for this requirement is already listed');
    return addRisk(a, { title: L(it.risk, lang), source, likelihood: 2, impact: 2 });
  }

  function sourceLabel(a, source, lang) {
    const [fwId, itemId] = String(source || '').split(':');
    const f = findFramework(a, fwId);
    const it = f && itemId ? items(f.data).find((x) => x.id === itemId) : null;
    return it ? L(f.data.title, lang) + ', ' + L(it.ref, lang) : '';
  }

  function removeItem(a, listName, id) {
    if (!['data', 'transfers', 'risks'].includes(listName)) throw new Error('Unknown list');
    const i = a[listName].findIndex((x) => x.id === id);
    if (i >= 0) a[listName].splice(i, 1);
  }

  const contentHash = (a) => sha256Hex(canonical(Object.assign({}, a, { revisions: [], updatedAt: '', lang: '' })));
  const genesis = (id) => sha256Hex('piano/1:' + id);
  const lastRevision = (a) => (a.revisions.length ? a.revisions[a.revisions.length - 1] : null);

  function status(a) {
    const last = lastRevision(a);
    if (!last) return 'draft';
    return last.contentHash === contentHash(a) ? 'approved' : 'changed';
  }

  function readiness(a) {
    const prog = progress(a);
    const scoped = a.frameworks.filter((f) => inScope(a, f.id));
    const screened = a.frameworks.length > 0 && a.frameworks.every((f) => applicability(a, f.id) !== 'unknown');
    const answered = scoped.length > 0 && scoped.every((f) => prog[f.id].answered === prog[f.id].total);
    const gapsCovered = scoped.every((f) => items(f.data).every((it) => {
      const ans = (a.answers[f.id] || {})[it.id] || {};
      if (ans.status !== 'no' && ans.status !== 'partly') return true;
      return a.risks.some((r) => r.source === f.id + ':' + it.id) || !!(ans.note || '').trim();
    }));
    const highOwned = a.risks.every((r) => {
      const res = riskLevel(riskScore(r.residualLikelihood || r.likelihood, r.residualImpact || r.impact));
      return res !== 'high' || !!r.owner;
    });
    const transfersNeeded = a.frameworks.some((f) => f.id === 'law25-transfers' && applicability(a, f.id) === 'applies');
    const transfersDone = !transfersNeeded || (a.transfers.length > 0 && a.transfers.every((t) => t.adequate));
    return [
      { key: 'project', ok: !!a.project.name.trim() && !!a.project.description.trim() },
      { key: 'screened', ok: screened },
      { key: 'data', ok: a.data.length > 0 },
      { key: 'answered', ok: answered },
      { key: 'gaps', ok: gapsCovered },
      { key: 'transfers', ok: transfersDone },
      { key: 'owners', ok: highOwned },
      { key: 'decision', ok: !!a.conclusion.decision },
      { key: 'privacy', ok: !!(a.approvals.find((x) => x.role === 'privacy') || {}).name }
    ];
  }

  function approve(a, now) {
    if (!a.conclusion.decision) throw new Error('Choose a decision before approving');
    const privacy = a.approvals.find((x) => x.role === 'privacy');
    if (!privacy || !privacy.name.trim()) throw new Error('Name the privacy officer before approving');
    const last = lastRevision(a);
    const content = contentHash(a);
    if (last && last.contentHash === content) throw new Error('Nothing has changed since version ' + last.n);
    const entry = { n: a.revisions.length + 1, at: iso(now), decision: a.conclusion.decision, by: privacy.name.trim().slice(0, LIMITS.short), contentHash: content, prev: last ? last.hash : genesis(a.id) };
    entry.hash = sha256Hex(canonical(entry));
    a.revisions.push(entry);
    a.updatedAt = iso(now);
    return entry;
  }

  function verifyChain(a) {
    const issues = [];
    let prev = genesis(a.id);
    a.revisions.forEach((r, i) => {
      const lbl = 'version ' + (i + 1);
      if (r.n !== i + 1) issues.push(lbl + ' is numbered ' + r.n);
      if (r.prev !== prev) issues.push(lbl + ' does not follow ' + (i ? 'version ' + i : 'the start of the chain'));
      const rest = Object.assign({}, r);
      delete rest.hash;
      let again = '';
      try { again = sha256Hex(canonical(rest)); } catch (e) { again = ''; }
      if (again !== r.hash) issues.push(lbl + ' was changed');
      prev = r.hash;
    });
    return { ok: issues.length === 0, issues };
  }

  function verifyAssessment(a) {
    const checks = [];
    const add = (key, ok, detail) => checks.push({ key, ok: !!ok, detail: detail || '' });
    add('schema', a.schema === ASSESSMENT_SCHEMA, a.schema);
    const changed = a.frameworks.filter((f) => { try { return frameworkHash(f.data) !== f.hash; } catch (e) { return true; } }).map((f) => f.id);
    add('frameworks', changed.length === 0, changed.length ? changed.join(', ') : a.frameworks.map((f) => f.id + ' ' + f.version).join(', '));
    const last = lastRevision(a);
    if (!last) {
      add('approved', false, 'draft');
    } else {
      const chain = verifyChain(a);
      add('chain', chain.ok, chain.ok ? a.revisions.length + ' / ' + last.hash.slice(0, 16) : chain.issues.join('; '));
      const now = contentHash(a);
      add('content', now === last.contentHash, now === last.contentHash ? 'version ' + last.n : 'changed since version ' + last.n);
    }
    return { ok: checks.every((c) => c.ok), checks };
  }

  function matchesRecorded(a, value) {
    const v = String(value || '').trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(v)) return { ok: false, detail: 'not a 64 character SHA-256 hash' };
    const hit = a.revisions.find((r) => r.hash === v || r.contentHash === v);
    if (!hit) return { ok: false, detail: 'matches no approved version' };
    const last = lastRevision(a);
    return hit === last ? { ok: true, detail: 'version ' + hit.n } : { ok: false, detail: 'matches version ' + hit.n + ', not the latest (' + last.n + ')' };
  }

  function counts(a) {
    const prog = progress(a);
    const ans = { yes: 0, partly: 0, no: 0, na: 0, unanswered: 0 };
    for (const f of a.frameworks) {
      if (!inScope(a, f.id)) continue;
      const p = prog[f.id];
      ans.yes += p.yes; ans.partly += p.partly; ans.no += p.no; ans.na += p.na; ans.unanswered += p.total - p.answered;
    }
    const inherent = a.risks.map((r) => riskLevel(riskScore(r.likelihood, r.impact)));
    const residual = a.risks.map((r) => riskLevel(riskScore(r.residualLikelihood || r.likelihood, r.residualImpact || r.impact)));
    return {
      dataElements: a.data.length,
      sensitive: a.data.filter((d) => d.sensitive).length,
      answers: ans,
      risks: { total: a.risks.length, inherentHigh: inherent.filter((x) => x === 'high').length, residualHigh: residual.filter((x) => x === 'high').length, open: a.risks.filter((r) => r.status === 'open').length },
      transfers: { total: a.transfers.length, adequate: a.transfers.filter((t) => t.adequate === 'yes').length, notAdequate: a.transfers.filter((t) => t.adequate === 'no').length, undecided: a.transfers.filter((t) => !t.adequate).length }
    };
  }

  function buildRecord(a) {
    if (status(a) !== 'approved') throw new Error('Approve the current version first');
    const last = lastRevision(a);
    return {
      schema: RECORD_SCHEMA,
      tool: { name: 'piano', version: VERSION },
      assessment: { id: a.id, name: a.project.name, organization: a.project.org },
      version: { n: last.n, approvedAt: last.at, decision: last.decision, approvedBy: last.by, contentHash: last.contentHash, hash: last.hash },
      frameworks: a.frameworks.map((f) => ({ id: f.id, version: f.version, sha256: f.hash, custom: f.custom, applies: applicability(a, f.id) })),
      counts: counts(a)
    };
  }

  function recordFile(a) {
    const record = buildRecord(a);
    return JSON.stringify({ record, sha256: sha256Hex(canonical(record)) }, null, 2) + '\n';
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const block = (t) => String(t || '').split(/\n{2,}/).filter((x) => x.trim()).map((p) => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('');

  const REPORT_CSS = [
    'body{margin:0;background:#fff;color:#121213;font:14px/1.55 ui-sans-serif,system-ui,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
    'main{max-width:900px;margin:0 auto;padding:32px 28px 56px}',
    '.kicker{margin:0;padding-top:10px;border-top:3px solid #121213;color:#5c584f;font-size:11px;letter-spacing:.1em;text-transform:uppercase}',
    'h1,h2{font-family:"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,Georgia,serif;font-weight:600}',
    'h1{margin:6px 0 2px;font-size:30px;line-height:1.2}',
    'h2{margin:32px 0 8px;padding-bottom:5px;border-bottom:1px solid #d9d5cc;font-size:20px}',
    'h3{margin:18px 0 6px;font-size:14px}',
    '.sub{margin:0 0 16px;color:#4e4a43}',
    'table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13px}',
    'th,td{padding:6px 8px;border:1px solid #d9d5cc;text-align:left;vertical-align:top}',
    'th{background:#f4f2ec;font-weight:600}',
    'dl.glance{display:grid;grid-template-columns:220px 1fr;margin:8px 0;border:1px solid #d9d5cc}',
    'dl.glance dt,dl.glance dd{margin:0;padding:6px 8px;border-bottom:1px solid #e7e4dd}',
    'dl.glance dt{background:#f4f2ec;font-weight:600}',
    'td.c{text-align:center}',
    '.high{background:#f9dcd6}.medium{background:#f6e6c4}.low{background:#e1efe4}',
    '.muted{color:#5c584f}',
    'code{font:12px ui-monospace,Consolas,monospace;word-break:break-all}',
    'tr{break-inside:avoid}',
    '@media print{main{padding:0}h2{break-after:avoid}}'
  ].join('\n');

  function tableHtml(heads, rows) {
    if (!rows.length) return '';
    const cell = (c) => (c && c.cls !== undefined ? '<td class="' + esc(c.cls) + '">' + esc(c.text) + '</td>' : '<td>' + esc(c) + '</td>');
    return '<table><thead><tr>' + heads.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map(cell).join('') + '</tr>').join('') + '</tbody></table>';
  }

  function statusLine(a, lang) {
    const st = status(a);
    const last = lastRevision(a);
    if (st === 'draft') return rt('draft', lang);
    if (st === 'approved') return rt('approvedV', lang, { n: last.n, date: last.at.slice(0, 10) });
    return rt('changedV', lang, { n: last.n });
  }

  const levelText = (l, i, lang) => {
    const lv = riskLevel(riskScore(l, i));
    return lv ? label('level', lv, lang) + ' (' + l + ' x ' + i + ')' : '';
  };

  function matrixHtml(a, lang, residual) {
    const grid = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const r of a.risks) {
      const l = residual ? r.residualLikelihood || r.likelihood : r.likelihood;
      const i = residual ? r.residualImpact || r.impact : r.impact;
      if (l && i) grid[3 - l][i - 1]++;
    }
    const rows = grid.map((row, k) => {
      const l = 3 - k;
      return [label('likelihood', l, lang)].concat(row.map((n, j) => ({ cls: 'c ' + riskLevel(l * (j + 1)), text: n ? String(n) : '' })));
    });
    return tableHtml([rt('likelihood', lang) + ' / ' + rt('impact', lang), label('impact', 1, lang), label('impact', 2, lang), label('impact', 3, lang)], rows);
  }

  function renderReportHtml(a, lang, opts) {
    const o = opts || {};
    const g = (k, v) => rt(k, lang, v);
    const out = [];
    const sec = (title, body) => { if (body) out.push('<h2>' + esc(title) + '</h2>' + body); };
    const prog = progress(a);
    const last = lastRevision(a);
    out.push('<!doctype html><html lang="' + (lang === 'fr' ? 'fr' : 'en') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      esc(a.project.name || 'PIA') + ' - ' + esc(g('kicker')) + '</title><style>' + REPORT_CSS + '</style></head><body><main>');
    out.push('<p class="kicker">' + esc(g('kicker')) + '</p><h1>' + esc(a.project.name) + '</h1><p class="sub">' + esc([a.project.org, statusLine(a, lang)].filter(Boolean).join(' · ')) + '</p>');
    const glance = [
      [g('organization'), a.project.org], [g('owner'), a.project.owner], [g('privacyOfficer'), a.project.privacyOfficer], [g('launch'), a.project.launch],
      [g('decision'), a.conclusion.decision ? label('decision', a.conclusion.decision, lang) : '']
    ].filter((r) => r[1]);
    out.push('<dl class="glance">' + glance.map((r) => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>');
    sec(g('description'), block(a.project.description));
    sec(g('purpose'), block(a.project.purpose));
    const prop = [[g('people'), a.project.people], [g('storage'), a.project.storage], [g('medium'), label('medium', a.project.medium, lang)]].filter((r) => r[1]);
    sec(g('proportionality'), prop.length ? '<dl class="glance">' + prop.map((r) => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>' : '');
    sec(g('frameworks'), tableHtml([g('framework'), g('obligation'), g('applicability'), g('answered')],
      a.frameworks.map((f) => [L(f.data.title, lang) + (f.custom ? ' *' : ''), label('obligation', f.data.obligation, lang), label('applies', prog[f.id].applies, lang), prog[f.id].answered + ' / ' + prog[f.id].total])));
    sec(g('data'), tableHtml([g('element'), g('category'), g('sensitive'), g('purpose'), g('source'), g('retention'), g('location'), g('recipients')],
      a.data.map((d) => [d.element, label('category', d.category, lang), d.sensitive ? g('yes') : g('no'), d.purpose, d.source, d.retention, d.location, d.recipients])));

    const reqParts = [];
    for (const f of a.frameworks) {
      if (!inScope(a, f.id)) continue;
      reqParts.push('<h3>' + esc(L(f.data.title, lang)) + '</h3><p class="muted">' + esc(L(f.data.law, lang)) + '</p>');
      for (const s of f.data.sections) {
        reqParts.push(tableHtml([L(s.title, lang), g('answer'), g('note')], s.items.map((it) => {
          const ans = (a.answers[f.id] || {})[it.id] || {};
          return [L(it.ref, lang) + ': ' + L(it.q, lang), label('answer', ans.status || '', lang), ans.note || ''];
        })));
      }
    }
    sec(g('requirements'), reqParts.length ? reqParts.join('') : '<p>' + esc(g('noApplicable')) + '</p>');

    if (a.transfers.length) {
      sec(g('transfers'), tableHtml([g('recipient'), g('country'), g('purpose'), g('sensitivity'), g('measures'), g('legal'), g('agreement'), g('adequate')],
        a.transfers.map((t) => [t.recipient, t.country, t.purpose + (t.data ? ' (' + t.data + ')' : ''), label('sensitivity', t.sensitivity, lang), t.measures, t.legal, t.agreement ? g('yes') : g('no'), label('adequate', t.adequate, lang)])));
    }
    if (a.risks.length) {
      sec(g('risks'), tableHtml([g('risk'), g('ref'), g('before'), g('mitigation'), g('owner'), g('due'), g('after'), g('status')],
        a.risks.map((r) => [r.id + '. ' + r.title, sourceLabel(a, r.source, lang), { cls: riskLevel(riskScore(r.likelihood, r.impact)), text: levelText(r.likelihood, r.impact, lang) }, r.measures, r.owner, r.due,
          r.residualLikelihood && r.residualImpact ? { cls: riskLevel(riskScore(r.residualLikelihood, r.residualImpact)), text: levelText(r.residualLikelihood, r.residualImpact, lang) } : '', label('riskStatus', r.status, lang)])));
      sec(g('matrix'), '<h3>' + esc(g('before')) + '</h3>' + matrixHtml(a, lang, false) + '<h3>' + esc(g('after')) + '</h3>' + matrixHtml(a, lang, true));
    }
    const concl = block(a.conclusion.summary) +
      (a.conclusion.decision ? '<p><strong>' + esc(g('decision')) + ':</strong> ' + esc(label('decision', a.conclusion.decision, lang)) + '</p>' : '') +
      (a.conclusion.conditions ? '<h3>' + esc(g('conditions')) + '</h3>' + block(a.conclusion.conditions) : '') +
      (a.conclusion.reviewDate ? '<p><strong>' + esc(g('review')) + ':</strong> ' + esc(a.conclusion.reviewDate) + '</p>' : '');
    sec(g('conclusion'), concl);
    sec(g('approvals'), tableHtml([g('role'), g('name'), g('date')], a.approvals.map((x) => [label('role', x.role, lang), x.name, x.date])));
    if (a.revisions.length) {
      sec(g('history'), tableHtml([g('version'), g('approvedAt'), g('decision'), g('name'), g('contentHash')],
        a.revisions.map((r) => [String(r.n), r.at.slice(0, 16).replace('T', ' ') + ' UTC', label('decision', r.decision, lang), r.by, r.contentHash.slice(0, 16)])));
    }
    let integrity = '<p>' + esc(g('currentHash')) + ': <code>' + esc(contentHash(a)) + '</code>';
    if (last) integrity += '<br>' + esc(g('lastHash')) + ' (' + last.n + '): <code>' + esc(last.hash) + '</code>';
    integrity += '</p>';
    if (o.verify) {
      const v = verifyAssessment(a);
      integrity += '<p>' + (v.ok ? esc(g('checksOk')) : esc(g('checksBad', { list: v.checks.filter((c) => !c.ok).map((c) => c.key).join(', ') }))) + '</p>';
    }
    integrity += '<p class="muted">' + esc(g('hashNote')) + '</p>';
    sec(g('integrity'), integrity);
    const notes = a.frameworks.map((f) => L(f.data.disclaimer, lang)).filter(Boolean);
    sec(g('notes'), notes.length ? '<p class="muted">' + Array.from(new Set(notes)).map(esc).join('<br>') + '</p>' : '');
    out.push('<p class="muted">' + esc(g('generated', { v: VERSION })) + '</p></main></body></html>');
    return out.join('');
  }

  const mdc = (v) => String(v == null ? '' : v).replace(/[\\`*_{}\[\]<>|]/g, '\\$&').replace(/\r?\n/g, ' ');

  function renderReportMarkdown(a, lang) {
    const g = (k, v) => rt(k, lang, v);
    const prog = progress(a);
    const out = [];
    const table = (heads, rows) => {
      if (!rows.length) return;
      out.push('| ' + heads.map(mdc).join(' | ') + ' |', '| ' + heads.map(() => '---').join(' | ') + ' |');
      for (const r of rows) out.push('| ' + r.map(mdc).join(' | ') + ' |');
      out.push('');
    };
    out.push('# ' + mdc(a.project.name), '', mdc(g('kicker')) + '. ' + mdc(statusLine(a, lang)), '');
    table([g('organization'), g('owner'), g('privacyOfficer'), g('decision')], [[a.project.org, a.project.owner, a.project.privacyOfficer, a.conclusion.decision ? label('decision', a.conclusion.decision, lang) : '']]);
    if (a.project.description) out.push('## ' + mdc(g('description')), '', mdc(a.project.description), '');
    if (a.project.purpose) out.push('## ' + mdc(g('purpose')), '', mdc(a.project.purpose), '');
    out.push('## ' + mdc(g('frameworks')), '');
    table([g('framework'), g('obligation'), g('applicability'), g('answered')], a.frameworks.map((f) => [L(f.data.title, lang), label('obligation', f.data.obligation, lang), label('applies', prog[f.id].applies, lang), prog[f.id].answered + ' / ' + prog[f.id].total]));
    if (a.data.length) { out.push('## ' + mdc(g('data')), ''); table([g('element'), g('category'), g('sensitive'), g('purpose'), g('retention')], a.data.map((d) => [d.element, label('category', d.category, lang), d.sensitive ? g('yes') : g('no'), d.purpose, d.retention])); }
    for (const f of a.frameworks) {
      if (!inScope(a, f.id)) continue;
      out.push('## ' + mdc(L(f.data.title, lang)), '');
      table([g('ref'), g('question'), g('answer'), g('note')], items(f.data).map((it) => {
        const ans = (a.answers[f.id] || {})[it.id] || {};
        return [L(it.ref, lang), L(it.q, lang), label('answer', ans.status || '', lang), ans.note || ''];
      }));
    }
    if (a.transfers.length) { out.push('## ' + mdc(g('transfers')), ''); table([g('recipient'), g('country'), g('sensitivity'), g('agreement'), g('adequate')], a.transfers.map((t) => [t.recipient, t.country, label('sensitivity', t.sensitivity, lang), t.agreement ? g('yes') : g('no'), label('adequate', t.adequate, lang)])); }
    if (a.risks.length) {
      out.push('## ' + mdc(g('risks')), '');
      table([g('risk'), g('before'), g('mitigation'), g('owner'), g('after')], a.risks.map((r) => [r.id + '. ' + r.title, levelText(r.likelihood, r.impact, lang), r.measures, r.owner, r.residualLikelihood && r.residualImpact ? levelText(r.residualLikelihood, r.residualImpact, lang) : '']));
    }
    out.push('## ' + mdc(g('conclusion')), '');
    if (a.conclusion.summary) out.push(mdc(a.conclusion.summary), '');
    if (a.conclusion.decision) out.push('**' + mdc(g('decision')) + ':** ' + mdc(label('decision', a.conclusion.decision, lang)), '');
    if (a.conclusion.conditions) out.push('**' + mdc(g('conditions')) + ':** ' + mdc(a.conclusion.conditions), '');
    out.push('## ' + mdc(g('integrity')), '', mdc(g('currentHash')) + ': `' + contentHash(a) + '`', '');
    const last = lastRevision(a);
    if (last) out.push(mdc(g('lastHash')) + ' (' + last.n + '): `' + last.hash + '`', '');
    return out.join('\n');
  }

  function csvCell(v) {
    let t = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }

  const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

  function risksCsv(a, lang) {
    const rows = [['id', 'risk', 'requirement', 'likelihood', 'impact', 'level_before', 'measures', 'owner', 'due', 'residual_likelihood', 'residual_impact', 'level_after', 'status', 'assessment', 'assessment_id']];
    for (const r of a.risks) {
      rows.push([r.id, r.title, sourceLabel(a, r.source, lang), r.likelihood, r.impact, riskLevel(riskScore(r.likelihood, r.impact)), r.measures, r.owner, r.due,
        r.residualLikelihood || '', r.residualImpact || '', riskLevel(riskScore(r.residualLikelihood, r.residualImpact)), r.status, a.project.name, a.id]);
    }
    return csv(rows);
  }

  function dataCsv(a) {
    const rows = [['id', 'information', 'category', 'sensitive', 'purpose', 'source', 'retention', 'location', 'access', 'shared_with']];
    for (const d of a.data) rows.push([d.id, d.element, d.category, d.sensitive ? 'yes' : 'no', d.purpose, d.source, d.retention, d.location, d.access, d.recipients]);
    return csv(rows);
  }

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(b) {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function concat(chunks) {
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const out = new Uint8Array(total);
    let at = 0;
    for (const c of chunks) { out.set(c, at); at += c.length; }
    return out;
  }

  function zip(files, now) {
    const d = new Date(now == null ? Date.now() : now);
    const dosTime = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1);
    const dosDate = ((Math.max(1980, d.getUTCFullYear()) - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
    const chunks = [];
    const central = [];
    let offset = 0;
    for (const f of files) {
      const name = utf8(f.name);
      const data = f.data;
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const v = new DataView(local.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
      v.setUint16(10, dosTime, true); v.setUint16(12, dosDate, true); v.setUint32(14, crc, true);
      v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, name.length, true); v.setUint16(28, 0, true);
      local.set(name, 30);
      chunks.push(local, data);
      const cen = new Uint8Array(46 + name.length);
      const c = new DataView(cen.buffer);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      cen.set(name, 46);
      central.push(cen);
      offset += local.length + data.length;
    }
    const cd = concat(central);
    const end = new Uint8Array(22);
    const e = new DataView(end.buffer);
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cd.length, true); e.setUint32(16, offset, true);
    return concat(chunks.concat([cd, end]));
  }

  const COMBINING = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');

  function slug(name) {
    const t = String(name || '').toLowerCase().normalize('NFD').replace(COMBINING, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
    return t || 'assessment';
  }

  function buildBundle(a, lang, now) {
    const base = slug(a.project.name) + '-pia';
    const files = [
      { name: base + '/report.html', data: utf8(renderReportHtml(a, lang, { verify: true })) },
      { name: base + '/report.md', data: utf8(renderReportMarkdown(a, lang)) },
      { name: base + '/risks.csv', data: utf8(risksCsv(a, lang)) },
      { name: base + '/data-inventory.csv', data: utf8(dataCsv(a)) }
    ];
    if (status(a) === 'approved') files.push({ name: base + '/record.json', data: utf8(recordFile(a)) });
    files.push({ name: base + '/assessment.json', data: utf8(JSON.stringify(a, null, 2) + '\n') });
    files.push({ name: base + '/VERIFY.txt', data: utf8('Open assessment.json on the Verify page of piano.html, or run: node verify.mjs assessment.json\n') });
    return zip(files, now);
  }

  function poisoned(v, depth) {
    if (depth > 24) return true;
    if (Array.isArray(v)) return v.some((x) => poisoned(x, depth + 1));
    if (isObj(v)) {
      for (const k of Object.keys(v)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') return true;
        if (poisoned(v[k], depth + 1)) return true;
      }
    }
    return false;
  }

  function sanitizeAssessment(input) {
    const errors = [];
    const fail = (m) => errors.push(m);
    if (!isObj(input)) return { ok: false, errors: ['The file is not an assessment'], assessment: null };
    if (poisoned(input, 0)) return { ok: false, errors: ['The file contains keys that are not allowed or is nested too deeply'], assessment: null };
    if (input.schema !== ASSESSMENT_SCHEMA) return { ok: false, errors: ['Not a PIAno assessment file (schema is ' + String(input.schema).slice(0, 40) + ')'], assessment: null };
    const s = (v, max) => {
      if (v === undefined || v === null) return '';
      if (typeof v !== 'string') { fail('A text field has the wrong type'); return ''; }
      if (v.length > max) { fail('A text field is longer than ' + max + ' characters'); return v.slice(0, max); }
      return v;
    };
    const arr = (v, max, what) => {
      if (v === undefined) return [];
      if (!Array.isArray(v)) { fail(what + ' must be a list'); return []; }
      if (v.length > max) { fail(what + ' has more than ' + max + ' items'); return v.slice(0, max); }
      return v;
    };
    const obj = (v, what) => { if (!isObj(v)) { fail(what + ' is missing'); return {}; } return v; };
    const out = { schema: ASSESSMENT_SCHEMA };
    out.id = /^[a-z0-9-]{4,64}$/.test(input.id) ? input.id : (fail('The assessment id is not valid'), randomId());
    out.tool = s(input.tool, 40);
    out.createdAt = s(input.createdAt, 40);
    out.updatedAt = s(input.updatedAt, 40);
    out.lang = input.lang === 'fr' ? 'fr' : 'en';
    const p = obj(input.project, 'project');
    out.project = {
      name: s(p.name, LIMITS.short), org: s(p.org, LIMITS.short), description: s(p.description, LIMITS.long), purpose: s(p.purpose, LIMITS.text),
      owner: s(p.owner, LIMITS.short), privacyOfficer: s(p.privacyOfficer, LIMITS.short), launch: s(p.launch, 10), people: s(p.people, LIMITS.short),
      storage: s(p.storage, LIMITS.note), medium: pick(p.medium, MEDIUM, '')
    };
    out.frameworks = [];
    out.screening = {};
    out.answers = {};
    const screenIn = obj(input.screening, 'screening');
    const answersIn = obj(input.answers, 'answers');
    for (const f of arr(input.frameworks, LIMITS.frameworks, 'frameworks')) {
      const q = isObj(f) ? f : {};
      const v = validateFramework(q.data);
      if (!v.ok) { v.errors.slice(0, 5).forEach((e) => fail('Framework ' + String(q.id).slice(0, 40) + ': ' + e)); continue; }
      const fw = v.framework;
      if (out.frameworks.some((x) => x.id === fw.id)) { fail('Framework ' + fw.id + ' appears twice'); continue; }
      out.frameworks.push({ id: fw.id, version: fw.version, hash: s(q.hash, 64), custom: !!q.custom, data: fw });
      const sIn = isObj(screenIn[fw.id]) ? screenIn[fw.id] : {};
      out.screening[fw.id] = {};
      for (const sq of fw.screening) out.screening[fw.id][sq.id] = pick(sIn[sq.id], SCREEN, '');
      const aIn = isObj(answersIn[fw.id]) ? answersIn[fw.id] : {};
      out.answers[fw.id] = {};
      for (const it of items(fw)) {
        const x = isObj(aIn[it.id]) ? aIn[it.id] : {};
        out.answers[fw.id][it.id] = { status: pick(x.status, ANSWERS, ''), note: s(x.note, LIMITS.note) };
      }
    }
    out.data = arr(input.data, LIMITS.list, 'data').map((d) => {
      const q = isObj(d) ? d : {};
      return { id: s(q.id, 20), element: s(q.element, LIMITS.short), category: pick(q.category, CATEGORIES, 'other'), sensitive: q.sensitive === true, purpose: s(q.purpose, LIMITS.short), source: s(q.source, LIMITS.short), retention: s(q.retention, LIMITS.short), location: s(q.location, LIMITS.short), access: s(q.access, LIMITS.short), recipients: s(q.recipients, LIMITS.short) };
    });
    out.transfers = arr(input.transfers, LIMITS.list, 'transfers').map((t) => {
      const q = isObj(t) ? t : {};
      return { id: s(q.id, 20), recipient: s(q.recipient, LIMITS.short), country: s(q.country, LIMITS.short), purpose: s(q.purpose, LIMITS.short), data: s(q.data, LIMITS.short), sensitivity: pick(q.sensitivity, SENSITIVITY, 'medium'), measures: s(q.measures, LIMITS.note), legal: s(q.legal, LIMITS.note), agreement: q.agreement === true, adequate: pick(q.adequate, ['yes', 'no', ''], '') };
    });
    out.risks = arr(input.risks, LIMITS.list, 'risks').map((r) => {
      const q = isObj(r) ? r : {};
      return { id: s(q.id, 20), title: s(q.title, 400), source: s(q.source, 140), likelihood: level(q.likelihood) || 2, impact: level(q.impact) || 2, measures: s(q.measures, LIMITS.note), owner: s(q.owner, LIMITS.short), due: DATE_RE.test(q.due || '') ? q.due : '', residualLikelihood: level(q.residualLikelihood), residualImpact: level(q.residualImpact), status: pick(q.status, RISK_STATUS, 'open') };
    });
    const c = obj(input.conclusion, 'conclusion');
    out.conclusion = { summary: s(c.summary, LIMITS.long), decision: pick(c.decision, DECISIONS, ''), conditions: s(c.conditions, LIMITS.long), reviewDate: DATE_RE.test(c.reviewDate || '') ? c.reviewDate : '' };
    out.approvals = arr(input.approvals, 4, 'approvals').map((x) => {
      const q = isObj(x) ? x : {};
      return { role: pick(q.role, ['owner', 'privacy'], 'owner'), name: s(q.name, LIMITS.short), date: DATE_RE.test(q.date || '') ? q.date : '' };
    });
    const KEYS = ['n', 'at', 'decision', 'by', 'contentHash', 'prev', 'hash'];
    out.revisions = arr(input.revisions, 500, 'revisions').map((r, i) => {
      const q = isObj(r) ? r : {};
      const e = {};
      for (const k of KEYS) {
        if (!has(q, k)) continue;
        if (k === 'n') { if (Number.isInteger(q.n)) e.n = q.n; else fail('Version ' + (i + 1) + ' has a bad number'); }
        else if (typeof q[k] === 'string' && q[k].length <= 200) e[k] = q[k];
        else fail('Version ' + (i + 1) + ' has a bad ' + k);
      }
      return e;
    });
    return { ok: errors.length === 0, errors, assessment: out };
  }

  return {
    VERSION, FRAMEWORK_SCHEMA, ASSESSMENT_SCHEMA, RECORD_SCHEMA, LANGS, ANSWERS, SCREEN, DECISIONS, CATEGORIES, SENSITIVITY, RISK_STATUS, MEDIUM, LIMITS,
    label, rt, L, cleanText, sha256Hex, sha256Bytes, canonical, randomId, esc, utf8, slug, crc32, zip,
    validateFramework, frameworkHash, items, newAssessment, addFramework, removeFramework, findFramework, applicability, inScope, progress,
    riskScore, riskLevel, addData, addTransfer, addRisk, riskFromItem, sourceLabel, removeItem,
    contentHash, status, lastRevision, readiness, approve, verifyChain, verifyAssessment, matchesRecorded, counts, buildRecord, recordFile,
    renderReportHtml, renderReportMarkdown, csvCell, risksCsv, dataCsv, buildBundle, sanitizeAssessment
  };
});
