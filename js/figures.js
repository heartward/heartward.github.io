// Teaching diagrams drawn as inline SVG so they stay sharp, work offline and follow the light/dark theme.
// A lesson paragraph written as "[[figure:name]]" is replaced with the figure of that name.
import { esc, t } from './ui.js';
import { icon } from './icons.js';

const txt = (x, y, s, o = {}) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.anchor || 'middle') + '"' +
  (o.rot ? ' transform="rotate(' + o.rot + ' ' + x + ' ' + y + ')"' : '') +
  ' class="' + (o.cls || 'lbl') + '">' + esc(s) + '</text>';

// Several lines of text. "a|b" breaks the line; a Spanish translation may break its lines in other places.
const lines = (x, y, s, cls, lh = 17, anchor = 'start') => { const full = s.split('|').join(' '), tr = t(full), ls = (tr === full ? s : tr).split('|'); return ls.map((l, k) => txt(x, y + k * lh, l, { anchor, cls })).join(''); };
const wrap = s => { const m = s.length / 2; let i = s.lastIndexOf(' ', m + 4); if (i < 4) i = s.indexOf(' ', m); return i > 0 ? s.slice(0, i) + '|' + s.slice(i + 1) : s; };
const ARROW = '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="tip"/></marker></defs>';


// A column of boxes, each [name, one line of text]. Unless "plain", the boxes are numbered and joined by arrows to show an order; the box at "core" is drawn as the summit.
const stepsFigure = (steps, label, { core = -1, plain = false } = {}) => {
  const rtl = document.documentElement.dir === 'rtl', H = 74;
  let out = ARROW;
  steps.forEach(([name, body], i) => {
    const y = 8 + i * H;
    out += '<rect x="24" y="' + y + '" width="312" height="50" rx="14" class="' + (i === core ? 'core' : 'box') + '"/>' +
      (plain ? '' : '<circle cx="' + (rtl ? 312 : 48) + '" cy="' + (y + 25) + '" r="13" class="node"/>' + txt(rtl ? 312 : 48, y + 30, String(i + 1), { cls: 'num' })) +
      txt(190, y + 22, t(name), { cls: 'nm' }) + txt(190, y + 40, t(body), { cls: 'sm' });
    if (!plain && i < steps.length - 1) out += '<line x1="190" y1="' + (y + 52) + '" x2="190" y2="' + (y + H - 3) + '" class="spoke" marker-end="url(#arr)"/>';
  });
  return '<svg viewBox="0 0 360 ' + (steps.length * H + 2) + '" role="img" aria-label="' + esc(t(label)) + '">' + out + '</svg>';
};

// Boxes side by side under a heading pill: colFig({ head, sub, cols: [[name, [items], foot]], aria }). Item text breaks at "|".
const colFig = ({ head, sub, cols, aria }) => {
  const rtl = document.documentElement.dir === 'rtl', n = cols.length, gap = 10, w = (344 - gap * (n - 1)) / n;
  const rows = Math.max(...cols.map(c => c[1].reduce((k, it) => k + it.split('|').length, 0)));
  const h = 66 + rows * 20 + cols[0][1].length * 12 + 34;
  let out = '<rect x="60" y="8" width="240" height="48" rx="24" class="core"/>' + txt(180, 30, t(head), { cls: 'nm' }) + txt(180, 48, t(sub), { cls: 'sm' });
  cols.forEach(([name, items, foot], i) => {
    const x = 8 + (rtl ? n - 1 - i : i) * (w + gap), cx = x + w / 2;
    out += '<line x1="180" y1="58" x2="' + cx + '" y2="76" class="spoke"/>' +
      '<rect x="' + x + '" y="78" width="' + w + '" height="' + h + '" rx="14" class="box"/>' + txt(cx, 102, t(name), { cls: 'nm' }) +
      '<line x1="' + (x + 16) + '" y1="112" x2="' + (x + w - 16) + '" y2="112" class="spoke" style="opacity:.5"/>';
    let y = 136;
    items.forEach(it => { out += '<circle cx="' + cx + '" cy="' + (y - 14) + '" r="3" class="node"/>' + lines(cx, y + 2, it, 'lbl', 16, 'middle'); y += 16 * it.split('|').length + 18; });
    out += txt(cx, 78 + h - 12, t(foot), { cls: 'sm' });
  });
  return '<svg viewBox="0 0 360 ' + (h + 90) + '" role="img" aria-label="' + esc(t(aria)) + '">' + (rtl ? '<g style="direction:rtl">' + out + '</g>' : out) + '</svg>';
};

const FIG = {
  // Shield of the Trinity: each Person "is" God; no Person "is not" another.
  trinity: () => {
    const F = [180, 60], S = [300, 268], H = [60, 268], G = [180, 196];
    const line = (a, b, cls) => '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="' + cls + '"/>';
    const mid = (a, b, k = .5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const onEdge = (a, b, s, dy) => { const m = mid(a, b); let r = ang(a, b); if (r > 90 || r < -90) r += 180; return txt(m[0], m[1] + dy, s, { rot: r, cls: 'edge' }); };
    const spoke = (a, s) => { const m = mid(a, G, .48); return '<rect x="' + (m[0] - 13) + '" y="' + (m[1] - 10) + '" width="26" height="18" rx="9" class="pill"/>' + txt(m[0], m[1] + 3.5, s, { cls: 'is' }); };
    return '<svg viewBox="0 0 360 330" role="img" aria-label="' + esc(t('Shield of the Trinity: the Father, the Son and the Holy Spirit are each God, and each is not the others.')) + '">' +
      line(F, S, 'side') + line(S, H, 'side') + line(H, F, 'side') +
      line(F, G, 'spoke') + line(S, G, 'spoke') + line(H, G, 'spoke') +
      onEdge(H, F, t('is not'), -8) + onEdge(F, S, t('is not'), -8) + onEdge(H, S, t('is not'), 20) +
      spoke(F, t('is')) + spoke(S, t('is')) + spoke(H, t('is')) +
      '<circle cx="' + G[0] + '" cy="' + G[1] + '" r="30" class="core"/>' + txt(G[0], G[1] + 6, t('God'), { cls: 'god' }) +
      '<circle cx="' + F[0] + '" cy="' + F[1] + '" r="9" class="node"/>' + txt(F[0], F[1] - 20, t('Father'), { cls: 'person' }) +
      '<circle cx="' + S[0] + '" cy="' + S[1] + '" r="9" class="node"/>' + txt(S[0], S[1] + 38, t('Son (Jesus)'), { cls: 'person' }) +
      '<circle cx="' + H[0] + '" cy="' + H[1] + '" r="9" class="node"/>' + txt(H[0] + 12, H[1] + 38, t('Holy Spirit'), { cls: 'person' }) +
      '</svg>';
  },
  // Faith involves the whole person: the mind believes and the will entrusts.
  faith: () => '<svg viewBox="0 0 360 230" role="img" aria-label="' + esc(t('Faith involves the intellect, believing, and the will, entrusting ourselves to God.')) + '">' +
    '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="tip"/></marker></defs>' +
    '<rect x="120" y="14" width="120" height="48" rx="24" class="core"/>' + txt(180, 45, t('Faith'), { cls: 'god' }) +
    '<line x1="160" y1="66" x2="102" y2="122" class="spoke" marker-end="url(#arr)"/><line x1="200" y1="66" x2="258" y2="122" class="spoke" marker-end="url(#arr)"/>' +
    '<rect x="12" y="128" width="156" height="84" rx="18" class="box"/>' + txt(90, 158, t('Intellect'), { cls: 'person' }) + txt(90, 180, t('believing what'), { cls: 'lbl' }) + txt(90, 198, t('God reveals'), { cls: 'lbl' }) +
    '<rect x="192" y="128" width="156" height="84" rx="18" class="box"/>' + txt(270, 158, t('Will'), { cls: 'person' }) + txt(270, 180, t('entrusting'), { cls: 'lbl' }) + txt(270, 198, t('ourselves to him'), { cls: 'lbl' }) +
    '</svg>',
  // Three-legged stool: the Church's teaching stands on Scripture, Tradition and the Magisterium together.
  stool: () => '<svg viewBox="0 0 360 290" role="img" aria-label="' + esc(t('A three-legged stool: the seat is the Church; the legs are Scripture, Tradition and the Magisterium. Remove one and it falls.')) + '">' +
    '<path d="M70 120 L52 236" class="leg"/><path d="M290 120 L308 236" class="leg"/><path d="M180 136 L180 252" class="leg"/>' +
    '<ellipse cx="180" cy="104" rx="128" ry="36" class="core"/>' + txt(180, 111, t('Church'), { cls: 'god' }) +
    txt(52, 266, t('Scripture'), { cls: 'person' }) + txt(308, 266, t('Tradition'), { cls: 'person' }) + txt(180, 282, t('Magisterium'), { cls: 'person' }) +
    '</svg>',
  // The 73 books of the Catholic Bible, grouped by kind.
  canon: () => {
    const groups = [
      [t('Old Testament'), 46, [[t('Pentateuch (Law)'), 5], [t('Historical books'), 16], [t('Wisdom books'), 7], [t('Prophets'), 18]]],
      [t('New Testament'), 27, [[t('Gospels'), 4], [t('Acts of the Apostles'), 1], [t('Letters of Paul'), 13], [t('Other letters'), 8], [t('Revelation'), 1]]]
    ];
    let y = 8, out = '';
    groups.forEach(([name, n, parts]) => {
      out += txt(12, y + 20, name, { anchor: 'start', cls: 'person' }) + txt(348, y + 20, n + ' ' + t('books'), { anchor: 'end', cls: 'god' });
      y += 32;
      parts.forEach(([p, k]) => {
        const w = Math.max(30, Math.round(k / 18 * 190));
        out += txt(12, y + 17, p, { anchor: 'start', cls: 'lbl' }) + '<rect x="150" y="' + (y + 4) + '" width="' + w + '" height="18" rx="9" class="core"/>' + txt(150 + w + 8, y + 18, String(k), { anchor: 'start', cls: 'is' });
        y += 26;
      });
      y += 10;
    });
    return '<svg viewBox="0 0 360 ' + y + '" role="img" aria-label="' + esc(t('The 73 books of the Catholic Bible: 46 in the Old Testament and 27 in the New Testament.')) + '">' + out + '</svg>';
  },
  // God's covenants, from Adam to Jesus: each one wider than the last.
  afterdeath: 'Every soul is judged at death. Purgatory is not a third ending: everyone there is on the way to heaven (Catechism 1021-1037).',
  sacraments: 'Your class chart: the sacraments begin our life in Christ, heal us on the way, and send us to serve (Catechism 1210-1211).',
  rosary: 'The map from your parish booklet, My Rosary Book. You can also let the app count the beads for you in Prayers.',
  covenants: () => {
    const rows = [
      ['Adam', 'Husband', 'Marriage', 'Sabbath'], ['Noah', 'Father', 'Household', 'Rainbow'], ['Abram', 'Chieftain', 'Tribe', 'Circumcision'],
      ['Moses', 'Judge', 'Nation', 'Passover'], ['David', 'King', 'National|Kingdom', 'Throne'], ['Jesus', 'Royal High|Priest', 'Catholic|Church', 'Eucharist']
    ];
    const C = [112, 194, 268], H = 50, top = 44;
    const cell = (x, y, s, cls) => { const full = s.replace('|', ' '), tr = t(full), lines = (tr === full ? s : tr).split('|'); return lines.map((l, k) => txt(x, y + 5 + (k - (lines.length - 1) / 2) * 15, l, { anchor: 'start', cls })).join(''); };
    let out = txt(16, 20, t('Mediator'), { anchor: 'start', cls: 'edge' }) + txt(C[0], 20, t('Role'), { anchor: 'start', cls: 'edge' }) + txt(C[1], 20, t('Form'), { anchor: 'start', cls: 'edge' }) + txt(C[2], 20, t('Sign'), { anchor: 'start', cls: 'edge' });
    out += '<line x1="22" y1="' + top + '" x2="22" y2="' + (top + H * 5) + '" class="spoke"/>';
    rows.forEach((r, i) => {
      const y = top + i * H, last = i === rows.length - 1;
      out += '<circle cx="22" cy="' + y + '" r="' + (5 + i * 1.4) + '" class="' + (last ? 'node' : 'core') + '"/>' +
        txt(40, y + 5, t(r[0]), { anchor: 'start', cls: last ? 'nm hi' : 'nm' }) +
        cell(C[0], y, r[1], 'sm') + cell(C[1], y, r[2], 'sm') + cell(C[2], y, r[3], 'sm');
    });
    return '<svg viewBox="0 0 360 ' + (top + H * 5 + 26) + '" role="img" aria-label="' + esc(t('God\'s covenants from Adam to Jesus, each one widening God\'s family.')) + '">' + out + '</svg>';
  },
  // Creation, Fall, Redemption: the bonds with God (up and down) and with each other (side to side).
  salvation: () => {
    const rows = [
      ['Creation', 'Adam and Eve: unity in the|human family.|A united family', 'spoke'],
      ['Fall', 'Sin hurt our relationship with|God and each other, both the|vertical and the horizontal.|A broken human family', 'broken'],
      ['Redemption', 'Jesus restores us to the|Father and each other.|One family of God', 'spoke']
    ];
    const RH = 116;
    let out = ARROW;
    rows.forEach(([name, body, cls], i) => {
      const y = 8 + i * RH, g = [66, y + 16], ps = i === 1 ? [[20, y + 86], [66, y + 96], [112, y + 86]] : [[30, y + 80], [66, y + 90], [102, y + 80]];
      const ln = (a, b) => '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="' + cls + '"/>';
      if (i === 2) out += '<line x1="66" y1="' + (y + 4) + '" x2="66" y2="' + (y + 72) + '" class="side"/><line x1="44" y1="' + (y + 28) + '" x2="88" y2="' + (y + 28) + '" class="side"/>';
      else out += ps.map(p => ln(g, p)).join('');
      out += ln(ps[0], ps[1]) + ln(ps[1], ps[2]);
      if (i !== 2) out += '<circle cx="' + g[0] + '" cy="' + g[1] + '" r="11" class="core"/>';
      out += ps.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" class="node"/>').join('');
      out += txt(146, y + 26, t(name), { anchor: 'start', cls: 'person' }) + lines(146, y + 50, body, 'lbl', 18);
      if (i < 2) out += '<line x1="66" y1="' + (y + 104) + '" x2="66" y2="' + (y + RH + 2) + '" class="spoke" marker-end="url(#arr)"/>';
    });
    return '<svg viewBox="0 0 360 ' + (8 + RH * 3 - 6) + '" role="img" aria-label="' + esc(t('The story of salvation: in creation we are one family with God; the Fall breaks our bond with God and with each other; Jesus restores both.')) + '">' + out + '</svg>';
  },
  // Her drawn chart: God widens his family through certain leaders, up to the one universal Church.
  ladder: () => {
    const steps = [['Adam & Eve', 'couple'], ['Noah', 'one family'], ['Abraham', 'one tribe'], ['Moses', 'one nation'], ['David', 'one kingdom']];
    const yAt = x => 196 - (x - 14) * 0.6;
    let out = '<line x1="10" y1="196" x2="350" y2="196" class="side"/><line x1="14" y1="196" x2="268" y2="' + yAt(268) + '" class="spoke"/>';
    steps.forEach(([who, fam], i) => {
      const x = 36 + i * 50, top = yAt(x);
      out += '<line x1="' + x + '" y1="196" x2="' + x + '" y2="' + top + '" class="side"/>' +
        txt(x + 2, top - 6, t(fam), { anchor: 'start', rot: -62, cls: 'sm' }) +
        lines(x, 214, who === 'Adam & Eve' ? 'Adam|& Eve' : who, 'sm', 14, 'middle');
    });
    out += '<path d="M306 44 V196 M284 84 H328" class="leg"/>' + lines(306, 214, 'One universal|Catholic Church', 'sm', 14, 'middle');
    return '<svg viewBox="0 0 360 276" role="img" aria-label="' + esc(t('God widens his family step by step: a couple, one family, one tribe, one nation, one kingdom, and in Jesus one universal Catholic Church.')) + '"><g transform="translate(0 32)">' + out + '</g></svg>';
  },
  // Jesus: one divine Person, two natures. Each early heresy got one part wrong.
  natures: () => '<svg viewBox="0 0 360 336" role="img" aria-label="' + esc(t('Jesus Christ is one divine Person with two natures, truly God and truly man. Each early heresy denied one part.')) + '">' + ARROW +
    '<rect x="70" y="10" width="220" height="60" rx="30" class="core"/>' + txt(180, 37, t('Jesus Christ'), { cls: 'god' }) + txt(180, 58, t('one divine Person'), { cls: 'is' }) +
    '<line x1="140" y1="72" x2="96" y2="116" class="spoke" marker-end="url(#arr)"/><line x1="220" y1="72" x2="264" y2="116" class="spoke" marker-end="url(#arr)"/>' +
    '<rect x="12" y="122" width="150" height="72" rx="18" class="box"/>' + txt(87, 152, t('Truly God'), { cls: t('Truly God').length > 10 ? 'nm' : 'person' }) + txt(87, 176, t('divine nature'), { cls: 'lbl' }) +
    '<rect x="198" y="122" width="150" height="72" rx="18" class="box"/>' + txt(273, 152, t('Truly man'), { cls: t('Truly man').length > 10 ? 'nm' : 'person' }) + txt(273, 176, t('human nature'), { cls: 'lbl' }) +
    '<rect x="163" y="149" width="34" height="18" rx="9" class="pill"/>' + txt(180, 162, t('and'), { cls: 'is' }) +
    txt(87, 218, t('Denied by'), { cls: 'edge' }) + lines(87, 238, 'Arianism|Adoptionism', 'sm', 16, 'middle') +
    txt(273, 218, t('Denied by'), { cls: 'edge' }) + lines(273, 238, 'Docetism, Gnosticism|Apollinarianism|Monophysitism', 'sm', 16, 'middle') +
    '<line x1="40" y1="284" x2="320" y2="284" class="box"/>' +
    txt(180, 304, t('Distorted the union'), { cls: 'edge' }) + lines(180, 323, 'Nestorianism (two persons)', 'sm', 16, 'middle') +
    '</svg>',
  // Her class chart for Lesson 7: Sin => Waters of Baptism => Journey through Life => Eternal life in Heaven.
  grace: () => {
    const st = [
      ['Sin', 'We lost our inheritance|as children of God.'],
      ['Waters of Baptism', 'The Holy Spirit recreates us:|sons and daughters again.'],
      ['Journey through life', 'Faith and works (love)|go hand in hand, by grace.'],
      ['Eternal life in Heaven', 'Sharing the very life|of God for ever.']
    ];
    const H = 98;
    let out = ARROW;
    st.forEach(([name, body], i) => {
      const y = 8 + i * H, cx = 44, cy = y + 36;
      out += '<rect x="8" y="' + y + '" width="344" height="74" rx="18" class="' + (i === 3 ? 'core' : 'box') + '"/>';
      if (i === 0) out += '<circle cx="' + cx + '" cy="' + cy + '" r="20" class="broken" fill="none"/><path d="M' + (cx - 9) + ' ' + (cy - 9) + 'L' + (cx + 9) + ' ' + (cy + 9) + 'M' + (cx + 9) + ' ' + (cy - 9) + 'L' + (cx - 9) + ' ' + (cy + 9) + '" class="broken"/>';
      if (i === 1) out += [-10, 0, 10].map(d => '<path d="M' + (cx - 22) + ' ' + (cy + d) + 'q5.5 -7 11 0t11 0t11 0t11 0" class="spoke" fill="none"/>').join('');
      if (i === 2) out += '<path d="M' + (cx - 16) + ' ' + (cy + 22) + 'C' + (cx + 22) + ' ' + (cy + 12) + ' ' + (cx - 24) + ' ' + (cy - 6) + ' ' + (cx + 12) + ' ' + (cy - 22) + '" class="leg" style="stroke-width:7"/><circle cx="' + (cx + 12) + '" cy="' + (cy - 22) + '" r="5" class="node"/>';
      if (i === 3) out += [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = a * Math.PI / 180; return '<line x1="' + (cx + 14 * Math.cos(r)).toFixed(1) + '" y1="' + (cy + 14 * Math.sin(r)).toFixed(1) + '" x2="' + (cx + 22 * Math.cos(r)).toFixed(1) + '" y2="' + (cy + 22 * Math.sin(r)).toFixed(1) + '" class="spoke"/>'; }).join('') + '<circle cx="' + cx + '" cy="' + cy + '" r="10" class="node"/>';
      const rtl = document.documentElement.dir === 'rtl', tx = rtl ? 340 : 80;
      out += (rtl ? '<g style="direction:rtl">' : '') + txt(tx, y + 27, t(name), { anchor: 'start', cls: 'nm' }) + lines(tx, y + 49, body, 'lbl', 17) + (rtl ? '</g>' : '');
      if (i < 3) out += '<line x1="' + cx + '" y1="' + (y + 76) + '" x2="' + cx + '" y2="' + (y + H - 2) + '" class="spoke" marker-end="url(#arr)"/>';
    });
    return '<svg viewBox="0 0 360 ' + (8 + H * 4 - 14) + '" role="img" aria-label="' + esc(t('Sin, then the waters of Baptism, then the journey through life, then eternal life in Heaven.')) + '">' + out + '</svg>';
  },
  // Lesson 8 handout: the three ways the unity of the Church is made manifest, all from Jesus.
  unity: () => {
    const cols = [['Leadership', 'the 12 Apostles|and their|successors'], ['Common|worship', 'the liturgy and|sacraments'], ['Common|beliefs', 'what Jesus|taught, for all|nations']];
    let out = '<path d="M20 70 L180 12 L340 70 Z" class="core"/>' + txt(180, 56, t('One Church'), { cls: 'god' });
    const rtl = document.documentElement.dir === 'rtl';
    cols.forEach(([name, body], i) => {
      const x = 22 + (rtl ? 2 - i : i) * 108;
      out += '<rect x="' + x + '" y="80" width="100" height="140" rx="10" class="box"/>' + lines(x + 50, 108, name, 'nm', 18, 'middle') + lines(x + 50, 166, body, 'sm', 16, 'middle');
    });
    out += '<rect x="12" y="230" width="336" height="50" rx="12" class="core"/>' + txt(180, 252, t('All three come from Jesus himself,'), { cls: 'edge' }) + txt(180, 270, t('instituted through human elements'), { cls: 'edge' });
    return '<svg viewBox="0 0 360 288" role="img" aria-label="' + esc(t('The unity of the Church is made manifest in three ways: leadership, common worship and a common set of beliefs. All three come from Jesus himself.')) + '">' + (rtl ? '<g style="direction:rtl">' + out + '</g>' : out) + '</svg>';
  },
  // Lesson 9: the four Marian dogmas, each with when the Church solemnly taught it.
  dogmas: () => {
    const rtl = document.documentElement.dir === 'rtl';
    const ds = [['Mother of God', 'Council of Ephesus, 431'], ['Perpetual virginity', 'Lateran Council, 649'], ['Immaculate Conception', 'Pope Pius IX, 1854'], ['Assumption into heaven', 'Pope Pius XII, 1950']];
    let out = '';
    ds.forEach(([name, when], i) => {
      const c = rtl ? 1 - (i % 2) : i % 2, x = 10 + c * 174, y = 10 + Math.floor(i / 2) * 100;
      out += '<rect x="' + x + '" y="' + y + '" width="166" height="90" rx="14" class="' + (i === 0 ? 'core' : 'box') + '"/>' +
        txt(x + 83, y + 22, String(i + 1), { cls: 'is' }) + lines(x + 83, y + 46, t(name).length > 16 ? name.replace(' ', '|') : name, 'nm', 18, 'middle') + txt(x + 83, y + 80, t(when), { cls: 'sm' });
    });
    return '<svg viewBox="0 0 360 212" role="img" aria-label="' + esc(t('The four Marian dogmas: Mother of God, perpetual virginity, the Immaculate Conception and the Assumption.')) + '">' + (rtl ? '<g style="direction:rtl">' + out + '</g>' : out) + '</svg>';
  },
  // Lesson 9: one family in three places, joined by prayer.
  communion: () => {
    const rtl = document.documentElement.dir === 'rtl', tx = rtl ? 344 : 16;
    const band = (y, cls, name, sub) => '<rect x="8" y="' + y + '" width="250" height="70" rx="14" class="' + cls + '"/>' +
      (rtl ? '<g style="direction:rtl">' : '') + txt(rtl ? 250 : 20, y + 28, t(name), { anchor: 'start', cls: 'nm' }) + txt(rtl ? 250 : 20, y + 52, t(sub), { anchor: 'start', cls: 'sm' }) + (rtl ? '</g>' : '');
    let out = ARROW + band(8, 'core', 'In heaven', 'the saints, with Mary') + band(118, 'box', 'Being purified', 'souls in purgatory') + band(228, 'box', 'On earth', 'us, the pilgrim Church');
    out += '<path d="M268 270 C290 210 290 80 268 40" class="spoke" fill="none" marker-end="url(#arr)"/>' +
      '<path d="M318 40 C340 80 340 210 318 270" class="spoke" fill="none" marker-end="url(#arr)" style="opacity:.55"/>' +
      '<path d="M236 228 L236 192" class="spoke" marker-end="url(#arr)"/>';
    out += (rtl ? '<g style="direction:rtl">' : '') + lines(rtl ? 222 : 140, 212, 'we pray|for them', 'sm', 14, rtl ? 'start' : 'middle') + (rtl ? '</g>' : '');
    out += txt(306, 143, t('we ask their prayers'), { rot: -90, cls: 'sm' }) + txt(340, 143, t('they pray for us'), { rot: 90, cls: 'sm' });
    return '<svg viewBox="0 0 360 306" role="img" aria-label="' + esc(t('The communion of saints: one family of God in heaven, in purgatory and on earth, joined by prayer.')) + '">' + out + '</svg>';
  },
  // Lesson 10: what happens after death, and at the end of time.
  afterdeath: () => {
    const rtl = document.documentElement.dir === 'rtl';
    const col = i => 8 + (rtl ? 2 - i : i) * 118;
    let out = ARROW + '<rect x="110" y="8" width="140" height="40" rx="20" class="box"/>' + txt(180, 33, t('Death'), { cls: 'nm' }) +
      '<line x1="180" y1="50" x2="180" y2="70" class="spoke" marker-end="url(#arr)"/>' +
      '<rect x="70" y="74" width="220" height="54" rx="14" class="box"/>' + txt(180, 97, t('Particular judgment'), { cls: 'nm' }) + txt(180, 117, t('right after death'), { cls: 'sm' });
    const ends = [['Heaven', 'for ever|with God', 'core'], ['Purgatory', 'made clean,|then heaven', 'box'], ['Hell', 'chose to be|apart from God', 'box']];
    ends.forEach(([name, body, cls], i) => {
      const x = col(i);
      out += '<line x1="180" y1="130" x2="' + (x + 52) + '" y2="160" class="spoke" marker-end="url(#arr)"/>' +
        '<rect x="' + x + '" y="164" width="104" height="80" rx="14" class="' + cls + '"' + (i === 2 ? ' style="opacity:.75"' : '') + '/>' +
        txt(x + 52, 188, t(name), { cls: 'nm' }) + lines(x + 52, 210, body, 'sm', 15, 'middle');
    });
    const a = col(1) + 52, b = col(0) + 52;
    out += '<path d="M' + a + ' 246 C' + a + ' 268 ' + b + ' 268 ' + b + ' 250" class="spoke" fill="none" marker-end="url(#arr)"/>';
    out += '<rect x="8" y="276" width="344" height="52" rx="14" class="core"/>' + txt(180, 298, t('At the end of time: Jesus comes again,'), { cls: 'edge' }) + txt(180, 317, t('our bodies rise, and the Last Judgment'), { cls: 'edge' });
    return '<svg viewBox="0 0 360 336" role="img" aria-label="' + esc(t('After death comes the particular judgment, then heaven, purgatory leading to heaven, or hell. At the end of time Jesus comes again, our bodies rise, and the Last Judgment takes place.')) + '">' + (rtl ? '<g style="direction:rtl">' + out + '</g>' : out) + '</svg>';
  },
  // Lesson 11 handout: the seven sacraments in three groups.
  sacraments: () => {
    const rtl = document.documentElement.dir === 'rtl';
    const cols = [['Initiation', ['Baptism', 'Confirmation', 'Holy Eucharist'], 'new life'], ['Healing', ['Reconciliation', 'Anointing|of the Sick'], 'healing'], ['Service', ['Matrimony', 'Holy Orders'], 'mission']];
    let out = '<rect x="60" y="8" width="240" height="48" rx="24" class="core"/>' + txt(180, 30, t('Seven sacraments'), { cls: 'nm' }) + txt(180, 48, t('signs of grace from Christ'), { cls: 'sm' });
    cols.forEach(([name, items, gift], i) => {
      const x = 8 + (rtl ? 2 - i : i) * 118, cx = x + 52;
      out += '<line x1="180" y1="58" x2="' + cx + '" y2="76" class="spoke"/>' +
        '<rect x="' + x + '" y="78" width="104" height="186" rx="14" class="box"/>' + txt(cx, 102, t(name), { cls: 'nm' }) +
        '<line x1="' + (x + 16) + '" y1="112" x2="' + (x + 88) + '" y2="112" class="spoke" style="opacity:.5"/>';
      let y = 136;
      items.forEach(it => { out += '<circle cx="' + cx + '" cy="' + (y - 14) + '" r="3" class="node"/>' + lines(cx, y + 2, it, 'lbl', 16, 'middle'); y += it.includes('|') ? 50 : 36; });
      out += txt(cx, 252, t(gift), { cls: 'sm' });
    });
    out += txt(180, 290, t('They cover every stage of the Christian life'), { cls: 'edge' });
    return '<svg viewBox="0 0 360 304" role="img" aria-label="' + esc(t('The seven sacraments in three groups: initiation (Baptism, Confirmation, Eucharist), healing (Reconciliation, Anointing of the Sick) and service (Matrimony, Holy Orders).')) + '">' + (rtl ? '<g style="direction:rtl">' + out + '</g>' : out) + '</svg>';
  },
  // Lesson 12, from the parish's My Rosary Book: the beads numbered 1 to 9.
  rosary: () => {
    const rtl = document.documentElement.dir === 'rtl';
    const cx = rtl ? 262 : 98, cy = 128, rx = 78, ry = 108, mx = cx, my = cy + ry, side = rtl ? -1 : 1;
    let out = '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" class="spoke" fill="none" style="opacity:.45"/>';
    // Five decades: 5 large beads and 50 small ones spaced around the loop, leaving a gap at the medal.
    const N = 55;
    for (let k = 0; k < N; k++) {
      const a = Math.PI / 2 + (k + 0.5) / N * 2 * Math.PI * 0.94 + Math.PI * 0.06;
      const x = cx + side * rx * Math.cos(a), y = cy + ry * Math.sin(a), big = k % 11 === 0;
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (big ? 6 : 3.2) + '" class="node"' + (big ? '' : ' style="opacity:.8"') + '/>';
    }
    out += '<ellipse cx="' + mx + '" cy="' + my + '" rx="11" ry="14" class="core"/>';
    // The pendant: medal, Glory Be space, three small beads, large bead, crucifix.
    const py = [my + 26, my + 40, my + 52, my + 64, my + 80];
    out += '<line x1="' + mx + '" y1="' + (my + 14) + '" x2="' + mx + '" y2="' + (my + 96) + '" class="spoke" style="opacity:.45"/>';
    out += [py[1], py[2], py[3]].map(y => '<circle cx="' + mx + '" cy="' + y + '" r="3.2" class="node"/>').join('') + '<circle cx="' + mx + '" cy="' + py[4] + '" r="6" class="node"/>';
    out += '<path d="M' + mx + ' ' + (my + 92) + 'V' + (my + 132) + 'M' + (mx - 11) + ' ' + (my + 104) + 'H' + (mx + 11) + '" class="leg" style="stroke-width:5"/>';
    // Number tags beside the beads, as in the booklet.
    const tag = (n, x, y) => '<circle cx="' + x + '" cy="' + y + '" r="9" class="pill"/>' + txt(x, y + 4, String(n), { cls: 'is' });
    const a1 = Math.PI / 2 + (0 + 0.5) / N * 2 * Math.PI * 0.94 + Math.PI * 0.06, a7 = Math.PI / 2 + (10.5 + 0.5) / N * 2 * Math.PI * 0.94 + Math.PI * 0.06;
    out += tag(1, mx + 22 * side, my + 112) + tag(9, mx - 22 * side, my + 112) + tag(2, mx + 22 * side, py[4]) + tag(3, mx + 22 * side, py[2]) + tag(4, mx - 22 * side, py[1] - 4) +
      tag(5, mx - 30 * side, my + 16) + tag(8, mx + 30 * side, my + 16);
    const b1 = [cx + rx * Math.cos(a1), cy + ry * Math.sin(a1)], b7 = [cx + side * rx * Math.cos(a7), cy + ry * Math.sin(a7)];
    out += tag(6, cx + side * (rx - 22) * Math.cos((a1 + a7) / 2), cy + (ry - 22) * Math.sin((a1 + a7) / 2)) + tag(7, b7[0] - side * 18 * Math.cos(a7), b7[1] - 18 * Math.sin(a7));
    // The key.
    const keys = [['1', "Sign of the Cross, Apostles' Creed"], ['2', 'Our Father'], ['3', 'Three Hail Marys'], ['4', 'Glory Be (and Fatima Prayer)'], ['5', 'Announce the mystery, Our Father'], ['6', 'Ten Hail Marys'], ['7', 'Glory Be, Fatima Prayer'], ['', 'Repeat 5 to 7 for each mystery'], ['8', 'Hail, Holy Queen, closing prayer'], ['9', 'Sign of the Cross']];
    const kx = rtl ? 176 : 184;
    let key = '';
    keys.forEach(([n, s2], i) => {
      const y = 22 + i * 34;
      key += (n ? '<circle cx="' + (rtl ? kx - 9 : kx + 9) + '" cy="' + (y - 4) + '" r="9" class="pill"/>' + txt(rtl ? kx - 9 : kx + 9, y, n, { cls: 'is' }) : '') +
        lines(rtl ? kx - 24 : kx + 24, y, t(s2).length > 20 ? wrap(t(s2)) : t(s2), n ? 'sm' : 'edge', 14, 'start');
    });
    out += rtl ? '<g style="direction:rtl">' + key + '</g>' : key;
    return '<svg viewBox="0 0 360 380" role="img" aria-label="' + esc(t('How to pray the Rosary: on the crucifix the Sign of the Cross and the Creed; an Our Father, three Hail Marys and a Glory Be; then five decades, each an Our Father, ten Hail Marys, a Glory Be and the Fatima Prayer; then the Hail, Holy Queen and the Sign of the Cross.')) + '">' + out + '</svg>';
  },
  // Lesson 17: the order of the Mass, from the Catechism's outline (1346-1355).
  mass: () => stepsFigure([
    ['Introductory Rites', 'we gather, ask mercy, pray'], ['Liturgy of the Word', 'God speaks to us'],
    ['Liturgy of the Eucharist', 'Jesus gives himself'], ['Concluding Rites', 'blessed and sent out']
  ], 'The Mass has four parts: the Introductory Rites, the Liturgy of the Word, the Liturgy of the Eucharist and the Concluding Rites.', { core: 2 }),
  // Lesson 18: the five movements of Confession.
  reconcile: () => stepsFigure([
    ['Examine', 'look at my life in God\'s light'], ['Contrition', 'be sorry, and resolve to change'],
    ['Confession', 'tell my sins to the priest'], ['Penance', 'the priest gives a prayer or act to do'],
    ['Absolution', 'Christ forgives through the priest']
  ], 'Confession in five steps: examine, be sorry, confess, receive a penance, and receive absolution.', { core: 4 }),
  // Lesson 20: what makes an act good (Catechism 1750-1756).
  moral: () => stepsFigure([
    ['The act itself', 'what I choose to do'], ['My intention', 'why I do it'], ['The circumstances', 'who, when, how, what follows']
  ], 'Three things decide whether an act is good: the act itself, the intention and the circumstances. All three must be good.', { plain: true }),
  // Session 3: a simple pattern for prayer.
  acts: () => stepsFigure([
    ['Adoration', 'praise God for who he is'], ['Contrition', 'say sorry for what I have done'],
    ['Thanksgiving', 'thank him for his gifts'], ['Supplication', 'ask for what I and others need']
  ], 'A simple pattern for prayer: adoration, contrition, thanksgiving and supplication.'),
  // Lesson 23: the principles of Catholic social teaching, all resting on the dignity of each person.
  social: () => {
    const rtl = document.documentElement.dir === 'rtl';
    const cells = [['Common good', 'everyone can flourish'], ['Solidarity', 'one human family'], ['Subsidiarity', 'decide close to home'], ['The poor first', 'care for the weakest']];
    let out = '<rect x="60" y="8" width="240" height="56" rx="28" class="core"/>' + txt(180, 32, t('Dignity of every person'), { cls: 'nm' }) + txt(180, 51, t('made in the image of God'), { cls: 'sm' });
    cells.forEach(([name, body], i) => {
      const col = rtl ? 1 - (i % 2) : i % 2, x = 12 + col * 172, y = 92 + Math.floor(i / 2) * 84;
      out += '<rect x="' + x + '" y="' + y + '" width="164" height="62" rx="14" class="box"/>' +
        txt(x + 82, y + 26, t(name), { cls: 'nm' }) + txt(x + 82, y + 46, t(body), { cls: 'sm' });
    });
    out += '<line x1="180" y1="64" x2="180" y2="92" class="spoke"/>';
    return '<svg viewBox="0 0 360 260" role="img" aria-label="' + esc(t('Catholic social teaching rests on the dignity of every person. Four principles follow: the common good, solidarity, subsidiarity and care for the poor first.')) + '">' + out + '</svg>';
  },
  // Lessons 26 to 32 follow the rites of Lent and Easter, not a handout.
  lent: () => colFig({ head: 'Lent', sub: 'forty days to Easter', aria: 'Three Lenten practices: prayer turns us to God, fasting turns us to ourselves, and almsgiving turns us to our neighbour.', cols: [
    ['Prayer', ['Gospel|reading', 'Quiet time', 'Stations|on Fridays'], 'with God'],
    ['Fasting', ['One meal|less', 'No meat|on Fridays', 'A comfort|given up'], 'with myself'],
    ['Almsgiving', ['Money', 'Time', 'Attention'], 'with my neighbour']] }),
  scrutinies: () => colFig({ head: 'The scrutinies', sub: 'Sundays 3, 4 and 5 of Lent', aria: 'The three scrutinies: the woman at the well and living water, the man born blind and the light of the world, Lazarus and the resurrection and the life.', cols: [
    ['Sunday 3', ['The woman|at the well', 'John 4', 'Living water'], 'I am thirsty'],
    ['Sunday 4', ['The man|born blind', 'John 9', 'The light|of the world'], 'I cannot see'],
    ['Sunday 5', ['Lazarus', 'John 11', 'The resurrection|and the life'], 'I am bound']] }),
  creed: () => colFig({ head: 'I believe', sub: 'the Creed in three parts', aria: 'The Creed has three parts: God the Father and creation, God the Son and our redemption, God the Holy Spirit and our sanctification.', cols: [
    ['Father', ['Almighty', 'Creator of|heaven and|earth'], 'creation'],
    ['Son', ['Born of Mary', 'Crucified,|died, rose', 'Will come|again'], 'redemption'],
    ['Holy Spirit', ['The Church', 'Forgiveness|of sins', 'Life|everlasting'], 'sanctification']] }),
  ourfather: () => colFig({ head: 'Our Father', sub: 'seven petitions', aria: 'The Our Father has seven petitions. The first three are about God: his name, his kingdom, his will. The last four are about us: bread, forgiveness, temptation, evil.', cols: [
    ['About God', ['Hallowed be|thy name', 'Thy kingdom|come', 'Thy will|be done'], 'three petitions'],
    ['About us', ['Daily bread', 'Forgive us,|as we forgive', 'Lead us not|into temptation', 'Deliver us|from evil'], 'four petitions']] }),
  triduum: () => stepsFigure([
    ['Holy Thursday', 'the Lord\'s Supper and the washing of feet'], ['Good Friday', 'the Passion, and the Cross venerated'],
    ['Holy Saturday', 'silence at the tomb'], ['The Easter Vigil', 'light, Word, Baptism, Eucharist']
  ], 'The Easter Triduum: Holy Thursday, the Lord\'s Supper; Good Friday, the Lord\'s Passion; Holy Saturday, waiting at the tomb; the Easter Vigil, the Resurrection and the new sacraments.', { core: 3 }),
  newlife: () => stepsFigure([
    ['Baptism', 'a new creation, a child of God'], ['Confirmation', 'sealed with the Holy Spirit'],
    ['Eucharist', 'united to Jesus, fed for the road'], ['Sent', 'to live it out at home, work and parish']
  ], 'What the Easter sacraments did: Baptism made you a new creation, Confirmation sealed you with the Spirit, the Eucharist united you to Christ, and you are sent into daily life.', { core: 3 }),
  // The gap of sin, and the Cross that bridges it.
  bridge: () => '<svg viewBox="0 0 360 226" role="img" aria-label="' + esc(t('Sin opened a gap between God and humanity. The Cross of Jesus, true God and true man, bridges it.')) + '">' +
    '<path d="M8 74 H122 V218 H8 Z" class="core"/><path d="M238 74 H352 V218 H238 Z" class="box"/>' +
    txt(65, 150, t('God'), { cls: 'god' }) + lines(295, 144, 'Humanity', 'person', 20, 'middle') +
    '<path d="M180 16 L180 160" class="leg"/><path d="M30 64 L330 64" class="leg"/>' +
    txt(180, 196, t('the gap of sin'), { cls: 'edge' }) +
    '</svg>'
};

const CAPTION = {
  mass: 'The four parts of the Mass (Catechism 1346-1355).',
  reconcile: 'Five movements of the sacrament. The priest speaks the words of absolution, but it is Christ who forgives (Catechism 1449, 1451-1460).',
  moral: 'All three are judged together (Catechism 1750-1756).',
  social: 'Every principle of Catholic social teaching grows from one root: each person is made in God\'s image (Catechism 1700, 1905-1948).',
  lent: 'Three practices, three relationships: each one turns us back toward someone (Catechism 1434).',
  scrutinies: 'Each Gospel meets one need: thirst, darkness, death. Jesus answers each with himself.',
  creed: 'One Creed, three Persons. Each part tells what one Person of the Trinity does for us (Catechism 190).',
  ourfather: 'First God, then us: the Lord\'s Prayer puts things in that order (Catechism 2803-2806).',
  triduum: 'The Triduum is one celebration over three days, and it opens into Easter (Catechism 1168).',
  newlife: 'What Easter gave you, in the order you received it (Catechism 1212).',
  trinity: 'Read each line out loud: "The Father is God. The Father is not the Son." Three Persons, one God.',
  faith: 'Faith uses the whole person: the mind believes, and the will trusts.',
  stool: 'Take away any one leg and the stool falls. We need all three.',
  canon: 'The Catholic Bible has 73 books. Most Protestant Bibles have 66.',
  salvation: 'Creation, Fall, Redemption: the whole Bible in three words.',
  natures: 'Each early heresy got one part wrong. The Church holds it all together: one Person, truly God and truly man.',
  bridge: 'Sin opened a gap no human could close. Jesus, God and man, bridges it with his Cross.',
  ladder: 'God had a plan to restore humanity to Him and each other through certain leaders.',
  grace: 'Your class chart: through the waters of Baptism the Holy Spirit lifts us out of sin, walks with us through life, and brings us home to Heaven.',
  unity: 'Leadership, worship and belief: three bonds that hold the one Church together (Catechism 815).',
  dogmas: 'Four truths about Mary that the Church solemnly teaches. Each one is really about Jesus.',
  communion: 'One family of God in three places. Death does not break it, and prayer joins it together (Catechism 954-959).',
  covenants: 'Each covenant widens God\'s family, from one couple to the whole world. Jesus fulfills them all.'
};

export function figure(name) {
  if (!FIG[name]) return '';
  return '<figure class="diagram">' + FIG[name]() + (CAPTION[name] ? '<figcaption>' + esc(t(CAPTION[name])) + '</figcaption>' : '') + '</figure>';
}

// A public-domain painting from Wikimedia Commons, written as "[[art:File_name.jpg|Caption]]".
// The phone loads it once and the service worker keeps it for offline use. If it cannot load, the figure hides itself.
export function art(file, caption) {
  const src = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=800';
  return '<figure class="art"><img src="' + src + '" alt="' + esc(t(caption)) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.hidden=true">' +
    '<figcaption>' + esc(t(caption)) + '</figcaption></figure>';
}

// Turns lesson paragraphs into HTML. Plain paragraphs stay paragraphs; a few simple markers add structure:
// "## Heading", "### Subheading", "> Quote — Author", "- List item", "[[figure:name]]", "[[art:File.jpg|Caption]]" and "[[link:#/page|Label]]" (a link to a page in the app).
export function lessonHtml(paras) {
  let html = '', list = [];
  const flush = () => { if (list.length) { html += '<ul class="lesson-list">' + list.map(li => '<li>' + li + '</li>').join('') + '</ul>'; list = []; } };
  paras.forEach(p => {
    const fig = p.match(/^\[\[figure:([\w-]+)\]\]$/), pic = p.match(/^\[\[art:([^|\]]+)\|([^\]]+)\]\]$/), go = p.match(/^\[\[link:(#\/[\w\/-]*)\|([^\]]+)\]\]$/);
    if (p.startsWith('- ')) {
      const m = p.slice(2).match(/^([^:]{2,40}):\s(.*)$/);
      list.push(m ? '<strong>' + esc(m[1]) + ':</strong> ' + esc(m[2]) : esc(p.slice(2)));
      return;
    }
    flush();
    if (fig) html += figure(fig[1]);
    else if (pic) html += art(pic[1], pic[2]);
    else if (go) html += '<a class="card row lesson-link" href="' + go[1] + '"><span class="grow"><span class="title">' + esc(go[2]) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
    else if (p.startsWith('### ')) html += '<h3 class="lh3">' + esc(p.slice(4)) + '</h3>';
    else if (p.startsWith('## ')) html += '<h2 class="lh">' + esc(p.slice(3)) + '</h2>';
    else if (p.startsWith('> ')) {
      const [q, who] = p.slice(2).split(' — ');
      html += '<blockquote><p>' + esc(q) + '</p>' + (who ? '<cite>' + esc(who) + '</cite>' : '') + '</blockquote>';
    } else html += '<p>' + esc(p) + '</p>';
  });
  flush();
  return html;
}

// Plain text of a lesson, for search.
export const lessonText = paras => (paras || []).filter(p => !p.startsWith('[[')).map(p => p.replace(/^(### |## |> |- )/, '')).join(' ');
