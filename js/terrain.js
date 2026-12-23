// Thistlewake: the shape of the island. Everything else asks this file "how high is the ground here?"
window.TW = {};
{
const T = TW;
const lerp = T.lerp = (a, b, t) => a + (b - a) * t;
const clamp = T.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = T.ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
T.rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// value noise
const R = T.rng(4417), P = new Float32Array(65536);
for (let i = 0; i < P.length; i++) P[i] = R();
const at = (x, y) => P[((x & 255) << 8) | (y & 255)];
const noise = T.noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
};
const fbm = T.fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { s += a * noise(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; };
const ridge = (x, y) => { let s = 0, a = .6; for (let k = 0; k < 3; k++) { s += a * (1 - Math.abs(2 * noise(x, y) - 1)); a *= .45; x *= 2.1; y *= 2.1; } return s; };

// longitude/latitude to world units. North is -z.
const geo = (lon, lat) => [(lon + 2.4) * 150, (54.6 - lat) * 215];
const COAST = [[-3,58.65],[-4,57.9],[-3.8,57.6],[-2,57.7],[-2.1,57.1],[-2.7,56.4],[-3.6,56.08],[-2.5,56],[-2,55.8],[-1.5,55],[-.6,54.5],[-.1,54.1],[.1,53.6],[.3,53.1],[.1,52.9],[.5,52.95],[1.6,52.8],[1.75,52.4],[1.2,51.8],[.6,51.5],[1.4,51.35],[1.3,51.1],[.9,50.9],[.2,50.75],[-1.1,50.75],[-2,50.6],[-2.9,50.7],[-3.5,50.3],[-3.9,50.2],[-5.2,49.97],[-5.7,50.1],[-5,50.5],[-4.5,51],[-3.5,51.2],[-2.7,51.55],[-3.4,51.4],[-4.2,51.6],[-5.2,51.75],[-5.1,52],[-4.1,52.4],[-4.1,52.9],[-4.7,52.8],[-4.5,53.3],[-3.3,53.35],[-3,53.7],[-2.8,54.1],[-3.5,54.4],[-3.4,54.9],[-4.4,54.7],[-5.1,54.8],[-4.7,55.5],[-5,55.9],[-5.6,55.4],[-5.5,56.2],[-6.2,56.7],[-5.6,57.3],[-5.8,57.8],[-5.2,58.3],[-5,58.6]].map(p => geo(...p));

// The eight places with a wake-lamp. x,z is the lamp; r is how far the name reaches.
T.places = [
  { id: 'dover', name: 'Dover', sub: 'The white door', x: 500, z: 690, r: 75, level: 25, flat: 55,
    line: 'You have come in by the only door. It was painted white so that those outside would think it was kept clean.' },
  { id: 'london', name: 'London', sub: 'The town that moved onto its bridge', x: 345, z: 618, r: 100, level: 7, flat: 105, fx: 345, fz: 655,
    line: 'When the river asked for the city, the city offered it the streets and kept the bridge. The river still says it was cheated.' },
  { id: 'salisbury', name: 'Salisbury', sub: 'The needle on the plain', x: 90, z: 790, r: 95, level: 10, flat: 85, fx: 90, fz: 755,
    line: 'They built the spire to sew the sky shut. Look closely and you will see they ran out of thread.' },
  { id: 'eryri', name: 'Eryri', sub: 'The mountain that listens', x: -185, z: 345, r: 85, level: 112, flat: 13,
    line: 'Say nothing here that you would mind hearing again. The mountain repeats, and it improves things in the telling.' },
  { id: 'sherwood', name: 'Sherwood', sub: 'The standing household', x: 195, z: 301, r: 90, level: 13, flat: 75,
    line: 'The oaks are one family. They have been waiting four hundred years for a visitor to ask which of them is lying.' },
  { id: 'york', name: 'York', sub: 'The walled argument', x: 195, z: 165, r: 78, level: 12, flat: 72, fx: 195, fz: 138,
    line: 'The wall has two sides, and both of them are the inside. Do not tell the gatekeepers.' },
  { id: 'edinburgh', name: 'Edinburgh', sub: 'The house on the dead fire', x: -156, z: -235, r: 125, level: 12, flat: 0,
    line: 'Under this rock a fire went out. Every winter the household upstairs swears they can feel the floor getting warm.' },
  { id: 'orkney', name: 'Orkney', sub: 'The last guests', x: -105, z: -985, r: 95, level: 6, flat: 48,
    line: 'Fourteen guests stood up to leave and the night asked them to stay for one more. Fairies cannot lie by lamplight. Watch their shadows.' }
];
// Found by wandering: named, but with no lamp.
T.wilds = [
  { name: 'Whitby', sub: 'Arches with no abbey', x: 238, z: 22, r: 38 },
  { name: 'The Emperor\u2019s Wall', sub: 'Nobody remembers which side was afraid', x: 0, z: -76, r: 42 },
  { name: 'The Long Loch', sub: 'Do not count the humps', x: -365, z: -610, r: 72 },
  { name: 'The Chalk Hare', sub: 'It was facing the other way yesterday', x: 150, z: 690, r: 34 },
  { name: 'The Cairngorms', sub: 'Snow, and something\u2019s footprints', x: -180, z: -527, r: 80 },
  { name: 'Cornwall', sub: 'The island\u2019s last word', x: -440, z: 960, r: 70 }
];

const MOUNT = [[-185,345,86,66,1],[-260,-450,52,95,1],[-180,-527,84,72,1],[-340,-730,62,78,1],[-400,-480,50,60,1],[-150,-150,24,75,1],[30,60,32,58,1],[45,200,26,50,1],[-105,22,56,44,1],[-190,480,34,70,1],[-225,850,22,50,1],[150,690,20,26,0]];
const LAKES = T.lakes = [{ x: -95, z: 352, r: 24, y: 17 }, { x: -365, z: -610, r: 44, y: 20 }];
const RIVER = [[480,668],[400,662],[345,668],[290,655],[230,672],[165,645]];
T.roads = [
  [[556,746],[500,690],[425,716],[345,712]],
  [[345,706],[230,735],[150,752],[90,790]],
  [[345,630],[290,520],[230,400],[195,301]],
  [[195,301],[192,230],[195,165]],
  [[195,112],[165,10],[70,-115],[-5,-205],[-32,-235]],
  [[-32,-235],[-90,-185],[-205,-180],[-245,-255],[-228,-350],[-262,-440],[-262,-560],[-292,-660],[-280,-745],[-190,-812],[-92,-862]],
  [[195,301],[60,310],[-55,315],[-125,283],[-185,278],[-228,308],[-228,352],[-192,380],[-150,364],[-152,338],[-185,345]]
];

const segd = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
const inland = (x, z) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const a = COAST[i], b = COAST[j]; d = Math.min(d, segd(x, z, a, b));
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  d = inside ? d : -d;
  d = Math.max(d, 62 - Math.hypot(x + 105, z + 985), 30 - Math.hypot(x + 15, z + 1035), 26 - Math.hypot(x + 200, z + 1050), 38 - Math.hypot((x + 570), z + 640) * .8);
  return d + (fbm(x / 60, z / 60, 3) - .5) * 34;
};

const raw = (x, z) => {
  const d = inland(x, z); let h;
  if (d < 0) h = Math.max(-14, d * .35);
  else {
    const i = ss(10, 85, d);
    h = Math.min(2.2, d * .14) + i * (3 + 15 * fbm(x / 150, z / 150) + 5 * fbm(x / 38 + 40, z / 38));
    for (const [mx, mz, mh, s, rough] of MOUNT) {
      const q = ((x - mx) ** 2 + (z - mz) ** 2) / (2 * s * s);
      if (q < 6) h += ss(6, 60, d) * mh * Math.exp(-q) * (rough ? .62 + .55 * ridge(x / 85 + mx, z / 85) : 1);
    }
    const c = Math.hypot(x - 545, z - 735); if (c < 170) h = Math.max(h, lerp(h, 24 + 3 * fbm(x / 30, z / 30), ss(5, 15, d) * ss(170, 110, c)));
  }
  for (const p of T.places) if (p.flat) { const q = Math.hypot(x - (p.fx ?? p.x), z - (p.fz ?? p.z)); if (q < p.flat && d > -8) h = lerp(h, p.level, ss(p.flat, p.flat * .72, q) * ss(-8, 10, d)); }
  // Edinburgh: a castle crag with a long tail of rock running east
  { const u = x + 165, v = z + 235, q = Math.hypot(u * (u > 0 ? .62 : 1), v);
    if (q < 130) h = lerp(h, 12, ss(130, 85, q) * ss(0, 14, d));
    const rr = u < 0 ? Math.hypot(u, v) : Math.abs(v); if (u < 135) h += 36 * clamp(1 - Math.max(0, u - 22) / 108, 0, 1) * ss(33, 24, rr); }
  for (const l of LAKES) { const q = Math.hypot(x - l.x, z - l.z); if (q < l.r * 2.2) { h = lerp(h, l.y + 1.6, ss(l.r * 2.2, l.r * 1.25, q)); h -= 9 * ss(l.r * 1.12, l.r * .5, q); } }
  let rd = 1e9; for (let i = 1; i < RIVER.length; i++) rd = Math.min(rd, segd(x, z, RIVER[i - 1], RIVER[i]));
  return Math.min(h, lerp(-5, h, ss(13, 25, rd)));
};

const CELL = T.CELL = 5, NX = T.NX = 305, NZ = T.NZ = 465, X0 = T.X0 = -760, Z0 = T.Z0 = -1160;
const H = T.H = new Float32Array(NX * NZ), RD = T.RD = new Float32Array(NX * NZ).fill(99), C = T.C = new Float32Array(NX * NZ * 3);

const height = T.height = (x, z) => {
  const gx = clamp((x - X0) / CELL, 0, NX - 1.001), gz = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * NX + i;
  const b = H[k + 1], c = H[k + NX];
  if (u + v < 1) return H[k] + u * (b - H[k]) + v * (c - H[k]);
  const d = H[k + NX + 1]; return d + (1 - u) * (c - d) + (1 - v) * (b - d);
};
const cellAt = T.cellAt = (x, z) => clamp(Math.round((z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / CELL), 0, NX - 1);
T.grad = (x, z) => [(height(x + 1.5, z) - height(x - 1.5, z)) / 3, (height(x, z + 1.5) - height(x, z - 1.5)) / 3];

// Smooth curve through road points
const curve = T.curve = (pts, step = 4) => {
  const out = [], g = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); out.push([f(0), f(1)]); }
  }
  out.push(pts[pts.length - 1].slice()); return out;
};

T.buildGrid = () => {
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = raw(X0 + i * CELL, Z0 + j * CELL);
  // Roads cut a gentle, walkable profile into the land
  T.roadPaths = T.roads.map(pts => {
    const c = curve(pts); let hs = c.map(p => Math.max(1.6, height(p[0], p[1])));
    for (let n = 0; n < 40; n++) hs = hs.map((h, i) => i && i < hs.length - 1 ? (hs[i - 1] + h * 2 + hs[i + 1]) / 4 : h);
    if (pts === T.roads[6]) { // the climb up Eryri: one steady slope to the summit
      const a = c.findIndex(p => p[0] < -110), n = hs.length - 4 - a, from = hs[a]; hs = hs.map((h, i) => i < a ? h : lerp(from, 112, Math.min(1, (i - a) / n))); }
    c.forEach((p, i) => p.push(hs[i])); return c;
  });
  const near = new Float32Array(NX * NZ);
  for (const c of T.roadPaths) for (const [x, z, h] of c) {
    const ci = Math.round((x - X0) / CELL), cj = Math.round((z - Z0) / CELL);
    for (let j = cj - 5; j <= cj + 5; j++) for (let i = ci - 5; i <= ci + 5; i++) {
      const k = j * NX + i; if (k < 0 || k >= H.length) continue;
      const d = Math.hypot(X0 + i * CELL - x, Z0 + j * CELL - z); if (d < RD[k]) { RD[k] = d; near[k] = h; }
    }
  }
  for (let k = 0; k < H.length; k++) if (RD[k] < 20) H[k] = lerp(near[k], H[k], ss(5, 20, RD[k]));
  paint();
};

// Colour of the ground, chosen from height, steepness, latitude and patches of noise
const paint = () => {
  const col = h => new THREE.Color(h), K = { sand: col('#b3a68d'), bed: col('#5d7a72'), meadow: col('#66754a'), gold: col('#8a8258'), wood: col('#3d5140'), heather: col('#67465f'), bracken: col('#74452f'), pine: col('#354a44'), rock: col('#5f5b68'), dark: col('#454252'), snow: col('#e6eaf0'), chalk: col('#e8e4d9'), road: col('#8f7f6b') };
  const c = new THREE.Color();
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * CELL, z = Z0 + j * CELL, h = H[k];
    const s = Math.hypot((H[k + (i < NX - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)]), (H[k + (j < NZ - 1 ? NX : 0)] - H[k - (j ? NX : 0)])) / (2 * CELL);
    const n = fbm(x / 95, z / 95), m = noise(x / 17, z / 17), north = ss(150, -250, z + (n - .5) * 260);
    c.copy(K.meadow).lerp(K.gold, ss(.45, .7, n)).lerp(K.wood, ss(.5, .32, n) * .8);
    c.lerp(K.pine, north * .75).lerp(K.heather, ss(.47, .6, fbm(x / 60 + 90, z / 60)) * lerp(.25, .95, Math.max(north, ss(18, 45, h))));
    c.lerp(K.bracken, ss(.56, .68, fbm(x / 45 + 200, z / 45)) * .75);
    c.lerp(K.rock, ss(.62, .95, s) * (h > 3 ? 1 : 0)).lerp(K.dark, ss(1, 1.7, s) * .7);
    c.lerp(K.snow, ss(62, 78, h + m * 14 - s * 8 + north * 8));
    if (x > 380 && z > 640 || (x > 100 && z > 800)) c.lerp(K.chalk, ss(.5, .85, s));
    c.lerp(K.sand, ss(2.6, 1.3, h)); c.lerp(K.bed, ss(-.4, -3, h));
    c.lerp(K.road, ss(6, 2.5, RD[k]) * .8);
    c.multiplyScalar(.9 + m * .2); C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
  }
};

// load a picture; if it never arrives the plain colours simply stay
T.picture = (src, then, set = {}) => new THREE.TextureLoader().load(src, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; Object.assign(t, { anisotropy: 8, colorSpace: THREE.SRGBColorSpace }, set); then(t); });
// painted ground: the island's own colours, broken up by a picture of earth, leaves and moss. full: how much of the picture's own hue to keep
const GND = { gnd: { value: null }, gOn: { value: 0 } };
const painted = (mat, full) => {
  mat.onBeforeCompile = q => { Object.assign(q.uniforms, GND); q.vertexShader = 'varying vec3 wp;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
    q.fragmentShader = 'varying vec3 wp;uniform sampler2D gnd;uniform float gOn;\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 p=wp.xz/9.; vec3 mean=vec3(.145,.134,.081), a=texture2D(gnd,p).rgb/mean, b=texture2D(gnd,mat2(.8,.6,-.6,.8)*p*.31+.37).rgb/mean, far=mix(vec3(1.),b,.45);
      vec3 d=mix(mix(a,a*b,.4),far,smoothstep(22.,120.,distance(wp,cameraPosition))), c=diffuseColor.rgb; float l=dot(d,vec3(.34,.45,.21)); float hue=smoothstep(.03,.09,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))*${full.toFixed(2)}, pale=smoothstep(.3,.6,c.b);
      d=mix(vec3(mix(1.,l,.7)),d,hue); d=mix(d,vec3(mix(1.,l,.3)),pale); diffuseColor.rgb*=mix(vec3(1.),clamp(d,.25,2.6),gOn); }`); };
  mat.customProgramCacheKey = () => 'ground' + full; return mat;
};

T.buildMesh = scene => {
  T.picture('art/ground.jpg', t => { GND.gnd.value = t; GND.gOn.value = 1; T.groundReady = true; });
  const mat = painted(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), .8), S = 38;
  for (let cj = 0; cj < NZ - 1; cj += S) for (let ci = 0; ci < NX - 1; ci += S) {
    const w = Math.min(S, NX - 1 - ci), d = Math.min(S, NZ - 1 - cj), pos = [], col = [], idx = []; let top = -99;
    for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) { const k = (cj + j) * NX + ci + i; pos.push(X0 + (ci + i) * CELL, H[k], Z0 + (cj + j) * CELL); col.push(C[k * 3], C[k * 3 + 1], C[k * 3 + 2]); top = Math.max(top, H[k]); }
    if (top < -11) continue;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1; idx.push(a, c, b, b, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }
};

// A strip of colour laid over the ground: roads and chalk figures
T.ribbon = (scene, path, width, color) => {
  const pos = [], idx = [], N = 4;
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    for (let q = 0; q <= N; q++) { const o = (q / N - .5) * width * (.8 + .4 * noise(p[0] / 6, p[1] / 6)), x = p[0] + nx * o, z = p[1] + nz * o; pos.push(x, height(x, z) + .09, z); }
    if (i) for (let q = 0; q < N; q++) { const e = i * (N + 1) + q, f = e - N - 1; idx.push(f, f + 1, e, f + 1, e + 1, e); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, painted(new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), .35)); m.receiveShadow = true; scene.add(m);
};
}
