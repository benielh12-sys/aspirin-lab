// Draws the website's figures as SVG files in research/fig/.  node research/tools/figures.mjs
// Labels use the same words as the website text. Fonts are system Helvetica/Arial so the files work as <img>.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'fig');
mkdirSync(OUT, { recursive: true });

const INK = '#15203A', MUTED = '#5B6478', RED = '#C2262E', BLUE = '#2C55D6', ACC = '#D2601F', ACC_F = 'rgba(210,96,31,0.16)';
const MIST = '#BCD0DC', MIST_F = '#DFE9EF', SP2 = '#5B47D6', SP3 = '#0F8A74', GOLD = '#B8860B', PINK = '#C4418F', LINE = 'rgba(21,32,58,0.22)';
const FONT = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;
const R = (n) => Math.round(n * 10) / 10;

// "C_9H_8O_4^-" → text with sub/superscript tspans.
function fmt(s) {
  return s.replace(/&/g, '&amp;').replace(/<(?!\/?tspan)/g, '&lt;')
    .replace(/_\{([^}]*)\}|_(\d+)/g, (_, a, b) => `<tspan baseline-shift="sub" font-size="72%">${a ?? b}</tspan>`)
    .replace(/\^\{([^}]*)\}|\^([+\-−0-9])/g, (_, a, b) => `<tspan baseline-shift="super" font-size="72%">${(a ?? b).replace('-', '−')}</tspan>`);
}
const text = (x, y, s, { size = 26, fill = INK, anchor = 'middle', weight = 400, italic = false, ls = 0 } = {}) =>
  `<text x="${R(x)}" y="${R(y)}" ${FONT} font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}"${italic ? ' font-style="italic"' : ''}${ls ? ` letter-spacing="${ls}"` : ''}>${fmt(s)}</text>`;
const line = (x1, y1, x2, y2, { stroke = INK, w = 3.2, dash = '', cap = 'round' } = {}) =>
  `<line x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="${cap}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const arrowHead = (id, color) => `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${color}"/></marker>`;
const arrow = (x1, y1, x2, y2, { stroke = INK, w = 3, id = 'ah' } = {}) =>
  `<line x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}" stroke="${stroke}" stroke-width="${w}" marker-end="url(#${id})"/>`;
const curved = (x1, y1, cx, cy, x2, y2, { stroke = ACC, w = 3.2, id = 'aha' } = {}) =>
  `<path d="M${R(x1)} ${R(y1)} Q${R(cx)} ${R(cy)} ${R(x2)} ${R(y2)}" fill="none" stroke="${stroke}" stroke-width="${w}" marker-end="url(#${id})"/>`;
const halo = (pts, w = 64, color = ACC_F) => pts.length === 1
  ? `<circle cx="${R(pts[0][0])}" cy="${R(pts[0][1])}" r="${w / 2}" fill="${color}"/>`
  : `<polyline points="${pts.map(([x, y]) => `${R(x)},${R(y)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const svg = (w, h, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
<defs>${arrowHead('ah', INK)}${arrowHead('aha', ACC)}${arrowHead('ahm', MUTED)}</defs>
${body}
</svg>
`;
const save = (name, s) => { writeFileSync(join(OUT, `${name}.svg`), s); console.log(name, s.length); };

// --- Skeletal formulas -------------------------------------------------------------------------------------------
// atoms: { key: [x, y, label?, color?] }; bonds: [a, b, order, ringCentre?]
function skel(atoms, bonds, { stroke = INK, w = 3.2, size = 28, colorBonds = {} } = {}) {
  let s = '';
  const lab = (k) => atoms[k][2];
  const trim = (k) => (lab(k) ? Math.min(24, 12 + 4 * lab(k).replace(/[_^]\{?.\}?/g, '').length) : 0);
  for (const [a, b, order = 1, ring] of bonds) {
    const [x1, y1] = atoms[a], [x2, y2] = atoms[b];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const t1 = lab(a) ? Math.min(trim(a), 20) : 0, t2 = lab(b) ? Math.min(trim(b), 20) : 0;
    const ax = x1 + ux * t1, ay = y1 + uy * t1, bx = x2 - ux * t2, by = y2 - uy * t2;
    const col = colorBonds[`${a}-${b}`] || colorBonds[`${b}-${a}`] || stroke;
    if (order === 2 && ring) {
      s += line(ax, ay, bx, by, { stroke: col, w });
      let nx = -uy, ny = ux;
      if ((ring[0] - (x1 + x2) / 2) * nx + (ring[1] - (y1 + y2) / 2) * ny < 0) { nx = -nx; ny = -ny; }
      const o = len * 0.15, sh = 0.17 * len;
      s += line(ax + ux * sh + nx * o, ay + uy * sh + ny * o, bx - ux * sh + nx * o, by - uy * sh + ny * o, { stroke: col, w });
    } else if (order === 2) {
      const o = 5, nx = -uy * o, ny = ux * o;
      s += line(ax + nx, ay + ny, bx + nx, by + ny, { stroke: col, w }) + line(ax - nx, ay - ny, bx - nx, by - ny, { stroke: col, w });
    } else s += line(ax, ay, bx, by, { stroke: col, w });
  }
  for (const k in atoms) if (lab(k)) s += text(atoms[k][0], atoms[k][1] + size * 0.36, lab(k), { size, fill: atoms[k][3] || INK, weight: 500 });
  return s;
}
// Aspirin or salicylic acid: ring with COOH on top and the ester (or phenol OH) to the upper right.
function salicyl(cx, cy, L, kind = 'aspirin') {
  const v = (k) => [cx + L * Math.cos(((90 - 60 * k) * Math.PI) / 180), cy - L * Math.sin(((90 - 60 * k) * Math.PI) / 180)];
  const at = (p, deg) => [p[0] + L * Math.cos((deg * Math.PI) / 180), p[1] - L * Math.sin((deg * Math.PI) / 180)];
  const a = {};
  for (let k = 0; k < 6; k++) a[`r${k}`] = v(k);
  a.c7 = at(a.r0, 90);
  a.o1 = [...at(a.c7, 150), 'O', RED];
  a.o2 = [...at(a.c7, 30), 'OH', RED];
  const o3 = at(a.r1, 30);
  if (kind === 'aspirin') {
    a.o3 = [...o3, 'O', RED];
    a.c8 = at(o3, -30);
    a.o4 = [...at(a.c8, -90), 'O', RED];
    a.me = [...at(a.c8, 30), 'CH_3'];
  } else a.o3 = [...o3, 'OH', RED];
  const C = [cx, cy];
  const bonds = [['r0', 'r1'], ['r1', 'r2', 2, C], ['r2', 'r3'], ['r3', 'r4', 2, C], ['r4', 'r5'], ['r5', 'r0', 2, C],
    ['r0', 'c7'], ['c7', 'o1', 2], ['c7', 'o2'], ['r1', 'o3']];
  if (kind === 'aspirin') bonds.push(['o3', 'c8'], ['c8', 'o4', 2], ['c8', 'me']);
  return { a, bonds };
}
function acetic(cx, cy, L) {
  const a = { c: [cx, cy], me: [cx - 0.866 * L, cy + 0.5 * L, 'H_3C'], o1: [cx, cy - L, 'O', RED], o2: [cx + 0.866 * L, cy + 0.5 * L, 'OH', RED] };
  return { a, bonds: [['c', 'me'], ['c', 'o1', 2], ['c', 'o2']] };
}

// --- Figure 1: salicylic acid vs aspirin -------------------------------------------------------------------------
{
  const L = 62;
  const s = salicyl(300, 340, L, 'salicylic'), p = salicyl(730, 340, L, 'aspirin');
  let b = halo([s.a.o3.slice(0, 2)], 70);
  b += halo([p.a.o3, p.a.c8, p.a.me, p.a.c8, p.a.o4].map((q) => q.slice(0, 2)), 66);
  b += skel(s.a, s.bonds) + skel(p.a, p.bonds);
  b += text(s.a.o3[0] + 4, s.a.o3[1] - 46, 'phenolic −OH', { size: 22, fill: ACC, anchor: 'middle', italic: true });
  b += text(p.a.me[0] + 6, p.a.me[1] - 52, 'acetyl ester (−OCOCH_3)', { size: 22, fill: ACC, anchor: 'middle', italic: true });
  b += arrow(475, 340, 560, 340, { stroke: MUTED, id: 'ahm', w: 2.4 });
  b += text(300, 520, 'Salicylic acid', { size: 28, weight: 600 }) + text(300, 556, 'C_7H_6O_3', { size: 24, fill: MUTED });
  b += text(760, 520, 'Acetylsalicylic acid (aspirin)', { size: 28, weight: 600 }) + text(760, 556, 'C_9H_8O_4', { size: 24, fill: MUTED });
  save('fig1', svg(1080, 590, b, 'Salicylic acid and aspirin structures; the phenolic OH of salicylic acid becomes an acetyl ester in aspirin.'));
}

// --- Figure 2: polar bonds and hydrogen-bonding sites --------------------------------------------------------------
{
  const L = 88, cx = 360, cy = 420, p = salicyl(cx, cy, L, 'aspirin');
  let b = `<polygon points="${[0, 1, 2, 3, 4, 5].map((k) => p.a[`r${k}`].map(R).join(',')).join(' ')}" fill="${MIST_F}" stroke="none"/>`;
  b += text(cx, cy + 9, 'nonpolar', { size: 22, fill: MUTED, italic: true });
  for (const k of ['o1', 'o2', 'o3', 'o4']) b += `<circle cx="${R(p.a[k][0])}" cy="${R(p.a[k][1])}" r="30" fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="4 6" opacity="0.75"/>`;
  b += skel(p.a, p.bonds);
  const d = (k, dx, dy, s, c) => text(p.a[k][0] + dx, p.a[k][1] + dy, s, { size: 26, fill: c, weight: 600 });
  b += d('o1', -42, -26, 'δ−', RED) + d('o2', 58, -26, 'δ+', BLUE) + d('o2', -8, -44, 'δ−', RED) + d('o3', 4, -40, 'δ−', RED) + d('o4', 42, 12, 'δ−', RED);
  b += d('c7', -40, 10, 'δ+', BLUE) + d('c8', 6, -26, 'δ+', BLUE);
  const lx = 860;
  b += `<circle cx="${lx}" cy="210" r="16" fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="4 6"/>` + text(lx + 34, 218, 'hydrogen-bonding site', { size: 22, anchor: 'start' });
  b += text(lx, 274, 'δ−', { size: 24, fill: RED, weight: 600 }) + text(lx + 34, 282, 'partial negative (oxygen)', { size: 22, anchor: 'start' });
  b += text(lx, 338, 'δ+', { size: 24, fill: BLUE, weight: 600 }) + text(lx + 34, 346, 'partial positive', { size: 22, anchor: 'start' });
  b += `<rect x="${lx - 16}" y="384" width="32" height="24" fill="${MIST_F}"/>` + text(lx + 34, 404, 'nonpolar aromatic ring', { size: 22, anchor: 'start' });
  save('fig2', svg(1200, 560 + 60, b, 'Aspirin with partial negative charges on its four oxygens, partial positive charges on the carbonyl carbons and acid hydrogen, and a nonpolar ring.'));
}

// --- Figure 2B: sp² and sp³ atoms ---------------------------------------------------------------------------------
{
  const L = 88, cx = 360, cy = 420, p = salicyl(cx, cy, L, 'aspirin');
  let b = skel(p.a, p.bonds);
  const badge = (x, y, hyb) => {
    const c = hyb === 2 ? SP2 : SP3;
    return `<rect x="${R(x - 26)}" y="${R(y - 16)}" width="52" height="30" rx="15" fill="${c}"/>` + text(x, y + 7, `sp^${hyb}`, { size: 19, fill: '#fff', weight: 700 });
  };
  const out = (k, d, hyb) => { const [x, y] = p.a[k]; const ux = (x - cx) / Math.hypot(x - cx, y - cy), uy = (y - cy) / Math.hypot(x - cx, y - cy); return badge(x + ux * d, y + uy * d, hyb); };
  for (const k of [2, 3, 4, 5]) b += out(`r${k}`, 38, 2);
  b += badge(p.a.r0[0] - 46, p.a.r0[1] + 4, 2) + badge(p.a.r1[0] + 44, p.a.r1[1] + 30, 2);
  b += badge(p.a.c7[0] + 44, p.a.c7[1] + 4, 2) + badge(p.a.o1[0] - 56, p.a.o1[1] - 6, 2) + badge(p.a.o2[0] + 66, p.a.o2[1] - 4, 3);
  b += badge(p.a.o3[0] + 6, p.a.o3[1] - 44, 3) + badge(p.a.c8[0] + 50, p.a.c8[1] + 18, 2) + badge(p.a.o4[0] + 54, p.a.o4[1] + 4, 2) + badge(p.a.me[0] + 4, p.a.me[1] - 44, 3);
  const lx = 870;
  b += badge(lx, 240, 2) + text(lx + 42, 236, '10 sp^2 atoms', { size: 24, anchor: 'start', weight: 600 }) + text(lx + 42, 266, 'trigonal planar · 120°', { size: 21, anchor: 'start', fill: MUTED });
  b += badge(lx, 330, 3) + text(lx + 42, 326, '3 sp^3 atoms', { size: 24, anchor: 'start', weight: 600 }) + text(lx + 42, 356, 'tetrahedral · 109.5°', { size: 21, anchor: 'start', fill: MUTED });
  save('fig2b', svg(1200, 620, b, 'Aspirin with its ten sp2 atoms and three sp3 atoms labelled.'));
}

// --- Figure 3: hydrolysis of aspirin -----------------------------------------------------------------------------
{
  const L = 46, cy = 270;
  const p = salicyl(190, cy, L, 'aspirin'), s = salicyl(730, cy, L, 'salicylic'), a = acetic(1050, cy + 6, L);
  let b = halo([p.a.o3, p.a.c8].map((q) => q.slice(0, 2)), 46);
  b += skel(p.a, p.bonds, { size: 24, colorBonds: { 'o3-c8': ACC } }) + skel(s.a, s.bonds, { size: 24 }) + skel(a.a, a.bonds, { size: 24 });
  b += text(460, cy + 10, '+ H_2O', { size: 30 });
  b += arrow(520, cy, 630, cy, { w: 3 }) + text(575, cy - 18, 'heat + moisture', { size: 19, fill: MUTED, italic: true });
  b += text(930, cy + 10, '+', { size: 34 });
  const n = (x, s1, f) => text(x, 440, s1, { size: 23, weight: 600 }) + text(x, 470, f, { size: 20, fill: MUTED });
  b += n(250, 'Acetylsalicylic acid', 'C_9H_8O_4(s)') + n(460, 'water', 'H_2O(l)') + n(740, 'salicylic acid', 'C_7H_6O_3(s)') + n(1050, 'acetic acid', 'CH_3COOH(aq)');
  save('fig3', svg(1180, 500, b, 'Aspirin plus water forms salicylic acid and acetic acid when heat and moisture break the ester bond.'));
}

// --- Figure 4: synthesis workflow -------------------------------------------------------------------------------------
{
  const ic = {
    flask: (x, y) => `<path d="M${x - 14} ${y - 52} h28 M${x - 9} ${y - 52} v34 l-34 58 a8 8 0 0 0 7 12 h72 a8 8 0 0 0 7 -12 l-34 -58 v-34" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 33} ${y + 30} l-9 16 a5 5 0 0 0 4 8 h76 a5 5 0 0 0 4 -8 l-9 -16 z" fill="${MIST}" opacity="0.9"/>`,
    bath: (x, y) => `<rect x="${x - 58}" y="${y - 6}" width="116" height="62" rx="6" fill="${MIST_F}" stroke="${INK}" stroke-width="3"/><path d="M${x - 24} ${y - 40} v66 a6 6 0 0 0 6 6 h36 a6 6 0 0 0 6 -6 v-66" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M${x - 48} ${y + 14} q8 -8 16 0 t16 0 M${x + 18} ${y + 14} q8 -8 16 0 t16 0" fill="none" stroke="${BLUE}" stroke-width="2.4"/><path d="M${x - 34} ${y + 70} q6 -8 0 -16 M${x} ${y + 70} q6 -8 0 -16 M${x + 34} ${y + 70} q6 -8 0 -16" fill="none" stroke="${ACC}" stroke-width="2.6" stroke-linecap="round"/>`,
    cold: (x, y) => `<path d="M${x - 40} ${y - 46} v84 a8 8 0 0 0 8 8 h64 a8 8 0 0 0 8 -8 v-84" fill="${MIST_F}" stroke="${INK}" stroke-width="3"/><rect x="${x - 30}" y="${y - 8}" width="22" height="22" rx="3" fill="#fff" stroke="${BLUE}" stroke-width="2.4" transform="rotate(-12 ${x - 19} ${y + 3})"/><rect x="${x + 6}" y="${y + 4}" width="22" height="22" rx="3" fill="#fff" stroke="${BLUE}" stroke-width="2.4" transform="rotate(10 ${x + 17} ${y + 15})"/><path d="M${x - 12} ${y + 34} l6 -6 6 6 -6 6 z M${x + 14} ${y + 38} l5 -5 5 5 -5 5 z" fill="${INK}"/>`,
    filter: (x, y) => `<path d="M${x - 36} ${y - 54} h72 v20 l-26 26 v14 h-20 v-14 l-26 -26 z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><line x1="${x - 30}" y1="${y - 38}" x2="${x + 30}" y2="${y - 38}" stroke="${INK}" stroke-width="2" stroke-dasharray="3 4"/><path d="M${x - 10} ${y + 6} v8 l-30 34 a6 6 0 0 0 5 10 h70 a6 6 0 0 0 5 -10 l-30 -34 v-8" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x + 22} ${y + 26} h30" stroke="${INK}" stroke-width="3"/>`,
    crystals: (x, y) => `<path d="M${x - 40} ${y - 46} v84 a8 8 0 0 0 8 8 h64 a8 8 0 0 0 8 -8 v-84" fill="#fff" stroke="${INK}" stroke-width="3"/>${[[-18, 30], [2, 34], [20, 28], [-6, 14], [14, 12]].map(([dx, dy]) => `<path d="M${x + dx} ${y + dy - 9} l7 4 v9 l-7 4 -7 -4 v-9 z" fill="${MIST}" stroke="${INK}" stroke-width="2"/>`).join('')}`,
    tests: (x, y) => `<rect x="${x - 58}" y="${y - 48}" width="10" height="78" rx="5" fill="#fff" stroke="${INK}" stroke-width="2.6"/><circle cx="${x - 53}" cy="${y + 36}" r="8" fill="${ACC}" stroke="${INK}" stroke-width="2.4"/><path d="M${x - 22} ${y - 44} v72 a12 12 0 0 0 24 0 v-72" fill="#fff" stroke="${INK}" stroke-width="2.6"/><path d="M${x - 22} ${y + 6} v22 a12 12 0 0 0 24 0 v-22 z" fill="#E9D27A"/><rect x="${x + 22}" y="${y - 46}" width="38" height="86" fill="#fff" stroke="${INK}" stroke-width="2.6"/><circle cx="${x + 35}" cy="${y + 20}" r="5" fill="${MUTED}"/><circle cx="${x + 48}" cy="${y - 14}" r="5" fill="${MUTED}"/><line x1="${x + 26}" y1="${y + 30}" x2="${x + 56}" y2="${y + 30}" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3 3"/>`,
  };
  const steps = [
    ['flask', 'Acetylation', 'salicylic acid + acetic anhydride', 'H_3PO_4 or H_2SO_4 catalyst'],
    ['bath', 'Hot water bath', 'gentle heating', ''],
    ['cold', 'Cold distilled water', 'ice-water precipitation', ''],
    ['filter', 'Vacuum filtration', 'crude aspirin', ''],
    ['crystals', 'Recrystallization', 'hot ethanol, warm water,', 'slow cooling'],
    ['tests', 'Purity tests', 'melting point · FeCl_3 · TLC', ''],
  ];
  let b = '';
  steps.forEach(([icon, t, s1, s2], i) => {
    const col = i % 3, row = Math.floor(i / 3), x = 200 + col * 400, y = 150 + row * 300;
    b += `<circle cx="${x - 150}" cy="${y - 96}" r="20" fill="none" stroke="${INK}" stroke-width="2"/>` + text(x - 150, y - 88, String(i + 1), { size: 20, weight: 600 });
    b += ic[icon](x, y);
    b += text(x, y + 108, t, { size: 25, weight: 600 }) + text(x, y + 140, s1, { size: 20, fill: MUTED }) + (s2 ? text(x, y + 166, s2, { size: 20, fill: MUTED }) : '');
    if (col < 2) b += arrow(x + 118, y, x + 270, y, { stroke: MUTED, id: 'ahm', w: 2.4 });
  });
  save('fig4', svg(1200, 640, b, 'Six steps: acetylation, hot water bath, cold distilled water, vacuum filtration, recrystallization and purity tests.'));
}

// --- Figure 5: FeCl₃ test ---------------------------------------------------------------------------------------------
{
  const tube = (x, fill, glow) => `<ellipse cx="${x}" cy="420" rx="70" ry="12" fill="rgba(21,32,58,0.08)"/><path d="M${x - 42} 70 v280 a42 42 0 0 0 84 0 v-280" fill="#fff" stroke="${INK}" stroke-width="3.2"/><path d="M${x - 39} 200 v150 a39 39 0 0 0 78 0 v-150 z" fill="${fill}"/><ellipse cx="${x}" cy="200" rx="39" ry="7" fill="${glow}"/><line x1="${x - 52}" y1="70" x2="${x + 52}" y2="70" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M${x - 24} 220 v120" stroke="rgba(255,255,255,0.5)" stroke-width="6" stroke-linecap="round"/>`;
  let b = tube(330, '#6B2A8C', '#8A45AE') + tube(770, '#E6CB66', '#F0DA88');
  b += text(330, 478, 'Salicylic acid + FeCl_3', { size: 26, weight: 600 }) + text(330, 512, 'deep purple · free phenolic −OH', { size: 21, fill: MUTED });
  b += text(770, 478, 'Purified aspirin + FeCl_3', { size: 26, weight: 600 }) + text(770, 512, 'pale yellow · no phenolic −OH', { size: 21, fill: MUTED });
  save('fig5', svg(1100, 540, b, 'Iron(III) chloride turns deep purple with salicylic acid and stays pale yellow with purified aspirin.'));
}

// --- Figure 6: Ser530 attacks the acetyl carbon ------------------------------------------------------------------------
{
  const L = 56;
  const ring = (cx, cy, l = 34) => {
    const v = (k) => [cx + l * Math.cos(((90 - 60 * k) * Math.PI) / 180), cy - l * Math.sin(((90 - 60 * k) * Math.PI) / 180)];
    const a = {}; for (let k = 0; k < 6; k++) a[`r${k}`] = v(k);
    return { a, bonds: [['r0', 'r1'], ['r1', 'r2', 2, [cx, cy]], ['r2', 'r3'], ['r3', 'r4', 2, [cx, cy]], ['r4', 'r5'], ['r5', 'r0', 2, [cx, cy]]] };
  };
  const ser = (x, y) => ({ ser: [x, y + 60, 'Ser530', INK], ch2: [x, y, 'CH_2'] });
  let b = '';
  // A: serine O–H and the aspirin ester.
  {
    const s = ser(90, 250);
    const atoms = { ...s, o: [150, 215, 'O', RED], h: [150, 160, 'H'], c: [262, 250], oc: [262, 250 - L, 'O', RED], me: [262 + 0.87 * L, 250 + 0.5 * L, 'CH_3'], oe: [262 - 0.2 * L, 250 + L, 'O', RED] };
    const rg = ring(atoms.oe[0], atoms.oe[1] + 70);
    b += skel(atoms, [['ser', 'ch2'], ['ch2', 'o'], ['o', 'h'], ['c', 'oc', 2], ['c', 'me'], ['c', 'oe']], { size: 24 });
    b += skel({ ...rg.a, oe: atoms.oe }, [...rg.bonds, ['oe', 'r0']], { size: 24 });
    b += skel({ r1: rg.a.r1, co: [rg.a.r1[0] + 52 * 0.866, rg.a.r1[1] - 52 * 0.5, 'COOH'] }, [['r1', 'co']], { size: 20 });
    b += curved(166, 228, 210, 290, 250, 262);
    b += text(200, 96, 'Ser530 −OH attacks C=O', { size: 21, fill: MUTED, italic: true });
  }
  b += arrow(388, 270, 448, 270, { stroke: MUTED, id: 'ahm', w: 2.4 });
  // B: tetrahedral intermediate.
  {
    const x = 640, y = 250;
    const atoms = { c: [x, y], om: [x, y - L, 'O^-', RED], me: [x + 0.94 * L, y + 0.34 * L, 'CH_3'], os: [x - 0.94 * L, y + 0.34 * L, 'O', RED], oe: [x, y + L, 'O', RED], ch2: [x - 0.94 * L - 64, y + 0.34 * L - 46, 'CH_2'], ser: [x - 0.94 * L - 64, y + 0.34 * L + 16, 'Ser530'] };
    const rg = ring(x, y + L + 70);
    b += halo([[x, y]], 46);
    b += skel(atoms, [['c', 'om'], ['c', 'me'], ['c', 'os'], ['c', 'oe'], ['os', 'ch2'], ['ch2', 'ser']], { size: 24 });
    b += skel({ ...rg.a, oe: atoms.oe }, [...rg.bonds, ['oe', 'r0']], { size: 24 });
    b += skel({ r1: rg.a.r1, co: [rg.a.r1[0] + 52 * 0.866, rg.a.r1[1] - 52 * 0.5, 'COOH'] }, [['r1', 'co']], { size: 20 });
    b += text(x, 96, 'sp^3 tetrahedral intermediate', { size: 21, fill: MUTED, italic: true });
  }
  b += arrow(788, 270, 848, 270, { stroke: MUTED, id: 'ahm', w: 2.4 });
  // C: acetylated serine and salicylic acid.
  {
    const atoms = { ser: [900, 230, 'Ser530'], ch2: [900, 170, 'CH_2'], o: [970, 145, 'O', RED], c: [1040, 170], oc: [1040, 170 + L, 'O', RED], me: [1110, 145, 'CH_3'] };
    b += halo([[1040, 170], [1110, 145]], 44);
    b += skel(atoms, [['ser', 'ch2'], ['ch2', 'o'], ['o', 'c'], ['c', 'oc', 2], ['c', 'me']], { size: 24, colorBonds: { 'o-c': ACC } });
    const rg = ring(1010, 370);
    b += skel({ ...rg.a, oh: [rg.a.r0[0], rg.a.r0[1] - 46, 'OH', RED] }, [...rg.bonds, ['r0', 'oh']], { size: 24 });
    b += skel({ r1: rg.a.r1, co: [rg.a.r1[0] + 52 * 0.866, rg.a.r1[1] - 52 * 0.5, 'COOH'] }, [['r1', 'co']], { size: 20 });
    b += text(905, 370, '+', { size: 34 });
    b += text(1010, 96, 'acetylated Ser530 + salicylic acid', { size: 21, fill: MUTED, italic: true });
  }
  save('fig6', svg(1200, 520, b, 'Ser530 oxygen attacks the acetyl carbonyl carbon, forming an sp3 tetrahedral intermediate, then acetylated Ser530 and salicylic acid.'));
}

// --- Figure 7: the COX channel before and after acetylation ---------------------------------------------------------
{
  const panel = (ox, after) => {
    let s = '';
    s += `<path d="M${ox + 40} 560 C${ox + 60} 420 ${ox + 30} 300 ${ox + 70} 170 C${ox + 100} 90 ${ox + 170} 70 ${ox + 200} 90 L${ox + 210} 560 Z" fill="${MIST_F}" stroke="${MIST}" stroke-width="2"/>`;
    s += `<path d="M${ox + 520} 560 C${ox + 500} 420 ${ox + 530} 300 ${ox + 490} 170 C${ox + 460} 90 ${ox + 390} 70 ${ox + 360} 90 L${ox + 350} 560 Z" fill="${MIST_F}" stroke="${MIST}" stroke-width="2"/>`;
    s += `<path d="M${ox + 200} 90 C${ox + 240} 40 ${ox + 320} 40 ${ox + 360} 90" fill="${MIST_F}" stroke="${MIST}" stroke-width="2"/>`;
    s += `<circle cx="${ox + 280}" cy="122" r="36" fill="#8B7BFF"/>` + text(ox + 280, 128, 'Tyr385', { size: 17, fill: '#fff', weight: 700 });
    s += `<line x1="${ox + 350}" y1="300" x2="${ox + 318}" y2="300" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="${ox + 312}" cy="300" r="13" fill="#2BB39A"/>` + text(ox + 430, 306, 'Ser530', { size: 22, weight: 600, anchor: 'start' });
    const zig = (y0, y1) => { const pts = []; for (let y = y0, k = 0; y >= y1; y -= 22, k++) pts.push(`${ox + 280 + (k % 2 ? 14 : -14)},${y}`); return `<polyline points="${pts.join(' ')}" fill="none" stroke="${GOLD}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`; };
    if (!after) {
      s += zig(540, 156) + `<circle cx="${ox + 280}" cy="150" r="40" fill="rgba(139,123,255,0.18)"/>`;
    } else {
      s += `<path d="M${ox + 304} 300 L${ox + 264} 282 L${ox + 238} 300 M${ox + 264} 282 L${ox + 264} 250" fill="none" stroke="${ACC}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${ox + 264}" cy="250" r="10" fill="${ACC}"/>`;
      s += text(ox + 210, 262, 'COCH_3', { size: 20, fill: ACC, weight: 700, anchor: 'end' });
      s += zig(540, 386);
      s += `<path d="M${ox + 262} 362 l36 -36 M${ox + 298} 362 l-36 -36" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`;
    }
    s += text(ox + 280, 600, after ? 'After Ser530 acetylation' : 'Before acetylation', { size: 25, weight: 600 });
    return s;
  };
  let b = panel(0, false) + panel(600, true);
  b += text(30, 548, 'arachidonic acid', { size: 19, fill: GOLD, anchor: 'start', weight: 600 });
  b += text(1140, 548, 'hydrophobic channel', { size: 19, fill: MUTED, anchor: 'end', italic: true });
  save('fig7', svg(1160, 630, b, 'Before acetylation arachidonic acid reaches Tyr385; after acetylation the acetyl group on Ser530 blocks the channel.'));
}

// --- Figure 8: neutral vs ionized aspirin at three pH values ---------------------------------------------------------
{
  const rows = [['Stomach', 1.5], ['Small intestine', 6.5], ['Blood plasma', 7.4]];
  const pct = (pH) => 100 / (1 + 10 ** (pH - 3.5));
  const fmtP = (p) => (p >= 10 ? p.toFixed(0) : p >= 0.095 ? p.toFixed(1) : p.toFixed(2)) + '%';
  let b = '';
  const x0 = 300, W = 640;
  rows.forEach(([name, pH], i) => {
    const y = 110 + i * 140, n = pct(pH), wn = Math.max(W * n / 100, 3);
    b += text(x0 - 24, y + 22, name, { size: 25, weight: 600, anchor: 'end' }) + text(x0 - 24, y + 52, `pH ${pH}`, { size: 21, fill: MUTED, anchor: 'end' });
    b += `<rect x="${x0}" y="${y}" width="${W}" height="56" fill="${MIST}"/><rect x="${x0}" y="${y}" width="${R(wn)}" height="56" fill="${INK}"/>`;
    const ion = 100 - n, ionS = (ion > 99.95 ? ion.toFixed(2) : ion > 99 ? ion.toFixed(1) : ion.toFixed(0)) + '%';
    b += text(x0 + 20, y + 37, `${fmtP(n)} neutral (HA)`, { size: 22, fill: n > 50 ? '#fff' : INK, anchor: 'start', weight: 600 });
    b += text(x0 + W + 18, y + 37, `${ionS} ionized`, { size: 21, fill: MUTED, anchor: 'start' });
  });
  b += `<rect x="${x0}" y="530" width="26" height="20" fill="${INK}"/>` + text(x0 + 38, 547, 'neutral, un-ionized (HA)', { size: 21, anchor: 'start' });
  b += `<rect x="${x0 + 330}" y="530" width="26" height="20" fill="${MIST}"/>` + text(x0 + 368, 547, 'ionized conjugate base (A^-)', { size: 21, anchor: 'start' });
  b += text(x0, 70, 'fraction neutral = 1 / (1 + 10^{(pH − pKa)}),  pKa ≈ 3.5', { size: 21, fill: MUTED, anchor: 'start', italic: true });
  save('fig8', svg(1120, 580, b, 'Neutral aspirin is about 99% at pH 1.5, 0.1% at pH 6.5 and 0.01% at pH 7.4.'));
}

// --- Figure 9: hydrolysis, conjugation and excretion -------------------------------------------------------------------
{
  const box = (x, y, w, h, t1, t2, { fill = '#fff', stroke = INK } = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="2.4"/>` + text(x + w / 2, y + (t2 ? h / 2 - 6 : h / 2 + 8), t1, { size: 23, weight: 600 }) + (t2 ? text(x + w / 2, y + h / 2 + 24, t2, { size: 19, fill: MUTED }) : '');
  const zone = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${MIST_F}"/>` + text(x + 22, y + 34, t, { size: 18, fill: MUTED, anchor: 'start', weight: 700, ls: 2 });
  let b = '';
  b += zone(20, 40, 330, 520, 'GUT WALL · LIVER · BLOOD') + zone(390, 40, 470, 520, 'LIVER') + zone(900, 40, 280, 520, 'KIDNEYS');
  b += box(50, 120, 270, 90, 'Aspirin', 'acetylsalicylate · C_9H_7O_4^-');
  b += arrow(185, 216, 185, 330) + text(200, 268, 'esterases', { size: 19, fill: ACC, anchor: 'start', weight: 700 }) + text(200, 294, '15 to 20 min', { size: 18, fill: MUTED, anchor: 'start' });
  b += box(50, 340, 270, 90, 'Salicylate', 'C_7H_5O_3^-', { fill: '#fff', stroke: ACC });
  b += `<path d="M322 370 C360 370 370 175 410 175" fill="none" stroke="${INK}" stroke-width="2.6" marker-end="url(#ah)"/>` + `<path d="M322 400 C360 400 370 395 410 395" fill="none" stroke="${INK}" stroke-width="2.6" marker-end="url(#ah)"/>`;
  b += box(420, 120, 410, 110, 'Glycine conjugation', 'salicyluric acid (main pathway)');
  b += box(420, 330, 410, 130, 'Glucuronic acid conjugation', 'salicyl phenolic glucuronide');
  b += text(625, 444, 'salicyl acyl glucuronide', { size: 19, fill: MUTED });
  b += `<path d="M832 175 C870 175 880 290 925 290" fill="none" stroke="${INK}" stroke-width="2.6" marker-end="url(#ah)"/><path d="M832 395 C870 395 880 310 925 310" fill="none" stroke="${INK}" stroke-width="2.6" marker-end="url(#ah)"/>`;
  b += `<path d="M185 436 C185 530 860 520 925 330" fill="none" stroke="${MUTED}" stroke-width="2.2" stroke-dasharray="6 7" marker-end="url(#ahm)"/>` + text(560, 520, 'unchanged salicylate', { size: 18, fill: MUTED, italic: true });
  b += box(935, 250, 220, 100, 'Urine', 'kidneys filter');
  save('fig9', svg(1200, 580, b, 'Esterases turn aspirin into salicylate; the liver conjugates it with glycine or glucuronic acid; the kidneys excrete the products in urine.'));
}

// --- Figure 10: platelet vs stomach cell ------------------------------------------------------------------------------
{
  const cox = (x, y) => `<g>${[[0, 0, 22], [18, 6, 16], [-12, 10, 15], [4, -14, 14]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="#8C93A3"/>`).join('')}<circle cx="${x + 16}" cy="${y - 18}" r="9" fill="${ACC}"/></g>` + text(x, y + 52, 'COX-1', { size: 20, weight: 700 });
  const cross = (x, y) => `<path d="M${x - 14} ${y - 14} l28 28 M${x + 14} ${y - 14} l-28 28" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`;
  let b = '';
  // Platelet.
  b += `<ellipse cx="290" cy="240" rx="220" ry="96" fill="${MIST_F}" stroke="${INK}" stroke-width="2.6"/>`;
  b += cox(210, 236) + arrow(258, 236, 352, 236, { stroke: MUTED, id: 'ahm', w: 2.4 }) + cross(304, 236) + text(400, 245, 'TXA_2', { size: 26, weight: 700, fill: GOLD });
  b += text(290, 108, 'Platelet (anucleate)', { size: 27, weight: 700 }) + text(290, 382, 'no nucleus: cannot make new COX-1', { size: 20, fill: MUTED });
  b += text(290, 412, 'blocked for its 7 to 10 day lifespan', { size: 20, fill: MUTED });
  b += text(290, 470, 'platelet clumping ↓', { size: 24, weight: 600 }) + text(290, 502, 'fewer clots', { size: 21, fill: '#2E7D4F', weight: 600 });
  // Stomach cell.
  b += `<rect x="690" y="150" width="360" height="200" rx="26" fill="${MIST_F}" stroke="${INK}" stroke-width="2.6"/><rect x="690" y="120" width="360" height="30" rx="10" fill="rgba(70,170,140,0.35)"/>`;
  b += text(870, 140, 'mucus + HCO_3^- layer', { size: 17, fill: INK, weight: 600 });
  b += `<circle cx="1000" cy="300" r="34" fill="rgba(139,123,255,0.25)" stroke="#8B7BFF" stroke-width="2"/>` + text(1000, 306, 'nucleus', { size: 15, fill: '#5B47D6' });
  b += cox(745, 236) + arrow(793, 236, 868, 236, { stroke: MUTED, id: 'ahm', w: 2.4 }) + cross(830, 236) + text(878, 244, 'PGE_2, PGI_2', { size: 22, weight: 700, fill: PINK, anchor: 'start' });
  b += text(870, 96, 'Gastric mucosal cell', { size: 27, weight: 700 });
  b += text(870, 382, 'gastric COX stays suppressed 5 to 8 days', { size: 20, fill: MUTED });
  b += text(870, 412, 'mucus ↓ · HCO_3^- ↓ · blood flow ↓', { size: 20, fill: MUTED });
  b += text(870, 470, 'mucosal protection ↓', { size: 24, weight: 600 }) + text(870, 502, 'bleeding risk ↑', { size: 21, fill: RED, weight: 600 });
  b += line(580, 90, 580, 510, { stroke: LINE, w: 2 });
  save('fig10', svg(1160, 530, b, 'In platelets, blocked COX-1 stops thromboxane A2 and clumping; in stomach cells, blocked COX-1 cuts protective prostaglandins, mucus and bicarbonate.'));
}
