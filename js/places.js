// Thistlewake: the towns, ruins and lamps. Each place is a small set of building blocks.
{
const T = TW, rnd = T.rng(90210), { clamp } = T;
// ---- things you bump into, and things you can stand on
const HASH = new Map(), key = (x, z) => Math.floor(x / 24) * 4096 + Math.floor(z / 24);
const put = (o, reach) => { for (let x = o.x - reach; x <= o.x + reach + 23.9; x += 24) for (let z = o.z - reach; z <= o.z + reach + 23.9; z += 24) { const k = key(Math.min(x, o.x + reach), Math.min(z, o.z + reach)); if (!HASH.has(k)) HASH.set(k, new Set()); HASH.get(k).add(o); } };
T.solidBox = (x, z, w, d, ry, top) => put({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), top }, Math.hypot(w, d) / 2 + 1);
T.solidRound = (x, z, r, top) => put({ x, z, r, top }, r + 1);
const deck = (x, z, w, d, ry, y) => put({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), deck: y }, Math.hypot(w, d) / 2 + 1);
const near = (x, z) => HASH.get(key(x, z)) || [];
const local = (o, x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };
T.ground = (x, z, y) => { let g = T.height(x, z); for (const o of near(x, z)) if (o.deck !== undefined && o.deck <= y + 1.2 && o.deck > g) { const [u, v] = local(o, x, z); if (Math.abs(u) < o.hw && Math.abs(v) < o.hd) g = o.deck; } return g; };
T.collide = (p, r) => {
  for (const o of near(p.x, p.z)) {
    if (o.deck !== undefined || p.y > o.top) continue;
    if (o.r) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 1e-4) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } continue; }
    let [u, v] = local(o, p.x, p.z); const ex = o.hw + r - Math.abs(u), ez = o.hd + r - Math.abs(v);
    if (ex > 0 && ez > 0) { if (ex < ez) u += Math.sign(u || 1) * ex; else v += Math.sign(v || 1) * ez; p.x = o.x + u * o.c + v * o.s; p.z = o.z - u * o.s + v * o.c; }
  }
};
T.blocked = (x, y, z) => { for (const o of near(x, z)) { if (o.deck !== undefined || y > o.top) continue; if (o.r) { if (Math.hypot(x - o.x, z - o.z) < o.r) return true; } else { const [u, v] = local(o, x, z); if (Math.abs(u) < o.hw && Math.abs(v) < o.hd) return true; } } return false; };

// ---- building kit: collects coloured shapes, then bakes them into one mesh
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
// drawn surfaces: picture, metres before it repeats, its average colour (so each town keeps its own tint)
const SURF = { roof: ['art/roof.webp', 5, [.185, .188, .171]], stone: ['art/stone.webp', 5.4, [.355, .35, .307]], wood: ['art/wood.webp', 3.4, [.188, .16, .12]], rock: ['art/rock.webp', 6.5, [.299, .29, .245]], thatch: ['art/thatch.webp', 4.6, [.137, .117, .086]], bark: ['art/bark.webp', 6, [.106, .085, .06]] }, made = {};
const surface = T.surface = s => made[s] ||= (() => {
  const U = { sm: { value: null }, sOn: { value: 0 } }, m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), v = SURF[s][2].map(n => n.toFixed(3));
  m.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = 'varying vec2 su;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsu=uv;'); q.fragmentShader = 'varying vec2 su;uniform sampler2D sm;uniform float sOn;\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${s === 'roof' ? 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,mix(1.,.55,sOn))*mix(1.,.82,sOn);' : ''}diffuseColor.rgb*=mix(vec3(1.),clamp(texture2D(sm,su).rgb/vec3(${v}),.12,2.),sOn);`); }; m.customProgramCacheKey = () => 'surf' + s;
  T.picture(SURF[s][0], t => { U.sm.value = t; U.sOn.value = 1; (T.surfReady ||= {})[s] = true; }); return m;
})();
// lay a picture flat on every triangle: along it and up it, so tiles follow the slope of a roof
const A1 = new THREE.Vector3(), B1 = new THREE.Vector3(), C1 = new THREE.Vector3(), N1 = new THREE.Vector3(), T1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const flat = T.flat = (g, out, size, o = {}, off = 0) => { const p = g.attributes.position, sc = [o.sx || 1, o.sy || 1, o.sz || 1]; for (let i = 0; i < p.count; i += 3) { const q = [A1, B1, C1]; q.forEach((v, k) => v.set(p.getX(i + k) * sc[0], p.getY(i + k) * sc[1], p.getZ(i + k) * sc[2])); N1.copy(B1).sub(A1).cross(T1.copy(C1).sub(A1)).normalize(); const top = Math.abs(N1.y) > .985; if (top) T1.set(1, 0, 0); else T1.copy(UP).cross(N1).normalize(); const w = top ? new THREE.Vector3(0, 0, -1) : N1.clone().cross(T1); for (const v of q) out.push(v.dot(T1) / size + off, v.dot(w) / size); } };
// ---- models made in Blender (js/models.js). Bytes for each part: positions, picture places, triangles, soft shadow
const RAW = (() => { try { return T.modelData ? Uint8Array.from(atob(T.modelData), c => c.charCodeAt(0)).buffer : null; } catch { return null; } })(), OPEN = {}; T.modelData = null;
const model = T.model = name => { const m = RAW && T.models[name]; if (!m) return null; return OPEN[name] ||= m.p.map(q => { const a = q.at, b = a + q.n * 6, c = b + q.n * 4, d = c + q.i * 2; return { m: q.m, c: q.c, k: m.s / 32767, u: q.u / 32767, pos: new Int16Array(RAW, a, q.n * 3), uv: new Int16Array(RAW, b, q.n * 2), idx: new Uint16Array(RAW, c, q.i), ao: new Uint8Array(RAW, d, q.n) }; }); };
T.matPane = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); // glass: dark by day, lit at night
T.matPane.onBeforeCompile = q => { q.uniforms.night = T.sky.night; q.fragmentShader = 'uniform float night;\n' + q.fragmentShader.replace('#include <color_fragment>', 'vec3 lamp=vColor.rgb; diffuseColor.rgb*=mix(vec3(.1,.13,.17),lamp,night);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=lamp*night*.95;'); };
T.matPane.customProgramCacheKey = () => 'pane';
class Near { // detailed buildings of one town, gathered into a few meshes
  constructor() { this.b = {}; this.n = 0; }
  // put a model at x, y, z. o: ry, rz, sx, sz, tilt; h(y) reshapes heights; tint: colours for '@wall' and '@roof', and light for the painted walls
  add(name, x, y, z, o = {}, tint = {}, h) {
    const parts = model(name); if (!parts) return false; this.n++;
    const M4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(o.sx || 1, 1, o.sz || 1)), v = new THREE.Vector3(), c = new THREE.Color(), turn = (o.sx || 1) * (o.sz || 1) < 0;
    for (const q of parts) {
      const art = !(q.m in SURF) && q.m !== 'pane' && q.m !== 'flat', t = (this.b[q.m] ||= { p: [], c: [], u: [], i: [] }), at = t.p.length / 3; if (art) c.setScalar(tint.art || 1); else c.set(q.c === '@wall' ? tint.wall || '#ffffff' : q.c === '@roof' ? tint.roof || '#ffffff' : q.c);
      for (let i = 0; i < q.ao.length; i++) { const Y = q.pos[i * 3 + 1] * q.k; v.set(q.pos[i * 3] * q.k, h ? h(Y) : Y * (o.sy || 1), q.pos[i * 3 + 2] * q.k).applyMatrix4(M4); const a = q.m === 'pane' ? 1 : q.ao[i] / 255; t.p.push(v.x, v.y, v.z); t.c.push(c.r * a, c.g * a, c.b * a); t.u.push(q.uv[i * 2] * q.u, q.uv[i * 2 + 1] * q.u); }
      for (let i = 0; i < q.idx.length; i += 3) t.i.push(at + q.idx[i], at + q.idx[i + (turn ? 2 : 1)], at + q.idx[i + (turn ? 1 : 2)]);
    } return true;
  }
  bake(group) {
    for (const m in this.b) { const t = this.b[m], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t.u, 2)); g.setIndex(t.i);
      const q = new THREE.Mesh(g, m in SURF ? surface(m) : m === 'pane' ? T.matPane : m === 'flat' ? T.matStone : T.paint(T.wallArt[m].src).mat); q.castShadow = q.receiveShadow = true; group.add(q); }
    this.b = {};
  }
}
class Kit {
  constructor(town) { for (const q of 'abde') this[q] = { p: [], n: [], c: [] }; this.w = {}; this.sf = {}; this.cur = null; this.skin = T.wallArt[town]; this.town = town; this.near = new Near(); this.roof = town === 'orkney' || town === 'salisbury' ? 'thatch' : 'roof'; }
  as(s) { this.cur = s || null; return this; } // what the next shapes are made of: roof, stone, wood or rock
  add(g, color, x, y, z, o = {}) {
    const sf = o.plain || o.glow ? null : 's' in o ? o.s : this.cur, t = o.plain ? (o.glow ? this.e : this.d) : o.glow ? this.b : sf ? (this.sf[sf] ||= { p: [], n: [], c: [], u: [] }) : this.a; g = g.index ? g.toNonIndexed() : g;
    if (sf) flat(g, t.u, SURF[sf][1], o, x * .137 + z * .071);
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S.set(o.sx || 1, o.sy || 1, o.sz || 1)); g.applyMatrix4(M);
    const c = new THREE.Color(color), j = o.glow ? 1 : .92 + rnd() * .16; for (const v of g.attributes.position.array) t.p.push(v); for (const v of g.attributes.normal.array) t.n.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) t.c.push(c.r * j, c.g * j, c.b * j); return this;
  }
  box(w, h, d, c, x, y, z, o) { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), c, x, y, z, o); }
  cyl(a, b, h, n, c, x, y, z, o) { return this.add(new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0), c, x, y, z, o); }
  gable(w, h, d, c, x, y, z, o) { // ridge runs along d
    const a = [-w/2,0,d/2, w/2,0,d/2, 0,h,d/2, w/2,0,-d/2, -w/2,0,-d/2, 0,h,-d/2, w/2,0,d/2, w/2,0,-d/2, 0,h,-d/2, w/2,0,d/2, 0,h,-d/2, 0,h,d/2, -w/2,0,-d/2, -w/2,0,d/2, 0,h,d/2, -w/2,0,-d/2, 0,h,d/2, 0,h,-d/2];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return this.add(g, c, x, y, z, { s: 'roof', ...o });
  }
  blob(r, c, x, y, z, o) { return this.add(new THREE.IcosahedronGeometry(r, 1), c, x, y, z, o); }
  geom(t) { const g = new THREE.BufferGeometry(); if (t.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(t.u, 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3)); return g; }
  // one painted quad: four corners (local), the piece of picture to show, all placed by M
  quad(src, pts, uv, tint, M) {
    const t = (this.w[src] ||= { p: [], n: [], c: [], u: [] }), P = pts.map(p => new THREE.Vector3(...p).applyMatrix4(M)), n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(), [a, b, c, d] = uv, U = [[a, b], [c, b], [c, d], [a, d]];
    for (const q of [0, 1, 2, 0, 2, 3]) { t.p.push(P[q].x, P[q].y, P[q].z); t.n.push(n.x, n.y, n.z); t.c.push(tint, tint, tint); t.u.push(...U[q]); }
  }
  // painted walls laid just outside a box. uv(i) gives the piece for front, back, right and left
  sides(src, w, h, d, y0, uv, tint, x, y, z, o) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, o.ry || 0, o.rz || 0, 'YXZ')), S.set(1, 1, 1)); const m = M.clone(), g = .035, W = w / 2, D = d / 2;
    [[0, 1, W, D], [0, -1, W, D], [1, 0, D, W], [-1, 0, D, W]].forEach(([nx, nz, half, out], i) => { const at = (a, b) => [nz * a * half + nx * (out + g), y0 + b * h, -nx * a * half + nz * (out + g)]; this.quad(src, [at(-1, 0), at(1, 0), at(1, 1), at(-1, 1)], uv(i), tint, m); });
  }
  // a house: door pictures front and back, the third picture on the sides. v = [bottom, top] of the picture to show
  walls(w, h, d, y0, v, doors, tint, x, y, z, o) { this.sides(this.skin.src, w, h, d, y0, i => { const pan = i < 2 ? doors[i] : 2, flip = i < 2 ? doors[2] : i === 3, a = (pan + .009) / 3, b = (pan + .991) / 3; return flip ? [b, v[0], a, v[1]] : [a, v[0], b, v[1]]; }, tint, x, y, z, o); }
  // a round wall: the picture goes round it n times, turned over every second time so its edges meet
  round(src, x, y, z, r0, r1, y0, y1, seg, n, u, v, tint = 1) { const m = new THREE.Matrix4().makeTranslation(x, y, z), at = (i, t) => { const a = i / seg * 6.2832, r = r0 + (r1 - r0) * t + .05; return [Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r]; }, q = seg / n; for (let i = 0; i < seg; i++) { const odd = Math.floor(i / q) % 2, f = j => { const t = j / q - Math.floor(i / q); return u[0] + (u[1] - u[0]) * (odd ? 1 - t : t); }; this.quad(src, [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)], [f(i), v[0], f(i + 1), v[1]], tint, m); } }
  // one flat piece on a wall that faces ry; w across, from y0 to y1, showing the picture n times side by side
  panel(src, x, y, z, ry, w, y0, y1, u, v, n = 1, tint = 1) { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, b = a + w / n, f = i % 2 && n > 1 ? [u[1], u[0]] : u; this.quad(src, [[a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0]], [f[0], v[0], f[1], v[1]], tint, m); } }
  bake(scene) {
    const out = [], put = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = m !== T.matGlow; scene.add(q); out.push(q); }; if (Object.keys(this.w).length || this.d.p.length || this.e.p.length) this.dress(scene);
    if (this.a.p.length) put(this.geom(this.a), T.matStone); if (this.b.p.length) put(this.geom(this.b), T.matGlow); for (const s in this.sf) put(this.geom(this.sf[s]), surface(s)); return out;
  }
  // plain doors and windows show until the painted walls have loaded, and stay if they never do
  dress(scene) {
    const plain = [new THREE.Mesh(this.geom(this.d), T.matStone), new THREE.Mesh(this.geom(this.e), T.matGlow)]; scene.add(...plain); const srcs = Object.keys(this.w); let left = srcs.length;
    for (const src of srcs) { const P = T.paint(src), m = new THREE.Mesh(this.geom(this.w[src]), P.mat); m.receiveShadow = true; m.visible = false; scene.add(m); P.then(() => { m.visible = true; if (!--left) { for (const q of plain) q.visible = false; if (this.town) (T.wallsReady ||= {})[this.town] = true; } }); }
  }
}
// the material for one wall picture: its glass is dark by day and glows at night. ready once the picture is here
const PAINT = {}; T.paint = src => PAINT[src] ||= (() => {
  const { gain = 1.9, disc = [0, 0, 1, 1, 0], glass = 'amber', always = 0 } = Object.values(T.wallArt).find(a => a.src === src), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), k = gain.toFixed(2), wait = [], P = { mat, ready: false, then: f => P.ready ? f() : wait.push(f) };
  mat.onBeforeCompile = q => { q.uniforms.night = T.sky.night; q.fragmentShader = 'uniform float night;\n' + q.fragmentShader.replace('#include <map_fragment>', `vec4 pic=texture2D(map,vMapUv); vec3 pg=pow(pic.rgb,vec3(.4545)); float lit=${GLASS[glass]}; float lum=dot(pic.rgb,vec3(.3,.6,.1)); vec2 dq=(vMapUv-vec2(${disc[0].toFixed(3)},${disc[1].toFixed(3)}))/vec2(${disc[2].toFixed(3)},${disc[3].toFixed(3)}); float face=smoothstep(1.03,.97,length(dq))*${disc[4].toFixed(2)}; lit*=1.-face;
      diffuseColor.rgb*=mix(pow(pic.rgb,vec3(.88))*${k},${glass === 'amber' ? `mix(vec3(.16,.23,.29)*(.35+lum*1.5),pic.rgb,max(night,${always.toFixed(1)}))` : 'pic.rgb*mix(.75,1.,night)'},lit);`).replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=pic.rgb*(lit*${glass === 'amber' ? `max(night,${(always * .7).toFixed(2)})*1.25` : 'night*2.1'}+${(gain * .084).toFixed(3)}*vColor.g*(1.-night)*(1.-lit)+face*night*vec3(1.,.78,.45));`); }; mat.customProgramCacheKey = () => 'wall' + k + disc + glass + always;
  T.picture(src, t => { mat.map = t; mat.needsUpdate = true; P.ready = true; for (const f of wait.splice(0)) f(); }); return P;
})();
// what counts as a window in each picture: warm gold, sea-green or rose glass
const GLASS = { amber: 'smoothstep(.36,.62,pic.r)*smoothstep(.2,.4,pic.r-pic.b)', sea: 'smoothstep(0.,.07,pg.g-pg.r)*smoothstep(.18,.34,pg.g)*smoothstep(-.03,.03,pg.g-pg.b*.93)', rose: 'smoothstep(.17,.27,pg.r-pg.g)*smoothstep(.4,.55,pg.r)' };
// painted house walls: three pictures side by side. floors: where each storey starts, measured up from the bottom edge
T.wallArt = { london: { src: 'art/walls-london.jpg', floors: [.024, .312, .555, .797, 1] }, dover: { src: 'art/walls-dover.webp', floors: [0, .271, .507, .747, .986], gain: 1.05 }, clock: { src: 'art/clock-london.webp', gain: 1.9, disc: [.5, .839, .148, .084, 1] }, light: { src: 'art/light-dover.webp', gain: 1.05 },
  york: { src: 'art/walls-york.webp', floors: [0, .256, .5, .744, .986], gain: 1.3 }, edinburgh: { src: 'art/walls-edinburgh.webp', floors: [0, .324, .551, .777, 1], gain: 1.9 }, orkney: { src: 'art/walls-orkney.webp', floors: [0, .254, .505, .756, 1], gain: 1.2 },
  cathedral: { src: 'art/cathedral-salisbury.webp', gain: 1.1, glass: 'sea' }, minster: { src: 'art/minster-york.webp', gain: 1.15, glass: 'rose' }, gate: { src: 'art/gate-york.webp', gain: 1.2 }, castle: { src: 'art/castle-edinburgh.webp', gain: 2.2, always: 1 } };
T.Kit = Kit; const pick = T.rng(777), pick2 = T.rng(4242);

// A crooked fae townhouse: upper floors lean out, roof is too big, windows light at dusk
const house = (kit, x, z, ry, w, d, h, wall, roof, y = T.height(x, z) - .8) => {
  const k = kit.far || kit;
  const lean = (rnd() - .5) * .07, c = Math.cos(ry), s = Math.sin(ry), o = { ry, rz: lean }, h1 = h * .45, at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  const was = k.cur; k.as('stone').box(w, h1 + .8, d, wall, x, y, z, o).box(w * 1.12, h - h1, d * 1.1, wall, x, y + h1 + .8, z, o).as('wood').box(w * 1.16, .35, d * 1.14, '#3b3038', x, y + h1 + .6, z, o).as('stone');
  k.gable(w * 1.35, w * (.75 + rnd() * .35), d * 1.25, k.roof === 'thatch' ? '#a8977a' : roof, x, y + h + .7, z, { ...o, s: k.roof });
  { const [a, b] = at(w * .28, d * .25); k.box(1, w * .9, 1, '#6d5a5c', a, y + h + .8, b, o).as(was); }
  for (const f of [1, -1]) { const [a, b] = at(0, f * d * .505); k.box(1.2, 2.3, .15, '#2c2a35', a, y + .8, b, { ry, plain: 1 });
    for (let q = 0; q < Math.max(1, Math.floor((h - h1) / 3.2)); q++) for (const u of [-.27, .27]) if (rnd() < .8) { const [a, b] = at(u * w, f * d * .556); k.box(1, 1.35, .12, '#ffd58a', a, y + h1 + 1.7 + q * 3, b, { ry, glow: 1, plain: 1 }); } }
  if (k.skin) {
    const f = k.skin.floors, lo = clamp(Math.round(h1 / 3), 1, 2), hi = clamp(Math.round((h - h1) / 3), 1, 3), n = pick() < .5 ? 0 : 1, flip = pick() < .5, tint = .88 + pick() * .2, doors = [n, 1 - n, flip];
    const cut = f[0] + (f[1] - f[0]) * .45, low = h < 4.5; // a cottage shows one storey, the picture running on from the lower wall to the upper
    k.walls(w, h1, d, .8, [f[0], low ? cut : f[lo]], doors, tint, x, y, z, o); k.walls(w * 1.12, h - h1, d * 1.1, h1 + .8, low ? [cut, f[1]] : [f[4 - hi], f[4]], doors, tint, x, y, z, o);
  }
  T.solidBox(x, z, w * 1.05, d * 1.05, ry, y + h + 3);
  // the detailed version: one of the town's models, turned or mirrored, stretched to this house's size
  const lo = clamp(Math.round(h1 / 3), 1, 2), hi = h < 4.5 ? 0 : clamp(Math.round((h - h1) / 3), 1, 3), id = k.town + (hi ? lo : 1) + hi, name = [id + (pick2() < .45 ? 'b' : 'a'), id + 'a'].find(q => T.models && T.models[q]); k.far.houses = (k.far.houses || 0) + 1;
  if (name) { const q = T.models[name].k, e1 = hi ? h1 : h, e2 = hi ? h - h1 : 0, rs = (w / q.w) * (.85 + pick2() * .3), H = q.h1 + q.h2, back = pick2() < .5, mir = pick2() < .5 ? -1 : 1; k.near.add(name, x, y + .8, z, { ry: ry + (back ? Math.PI : 0), rz: back ? -lean : lean, sx: mir * w / q.w, sz: d / q.d }, { wall, roof: k.roof === 'thatch' ? '#a8977a' : roof, art: .88 + pick2() * .2 }, Y => Y < 0 ? Y : Y < q.h1 ? Y * e1 / q.h1 : Y < H ? e1 + (Y - q.h1) * e2 / (q.h2 || 1) : e1 + e2 + (Y - H) * rs); }
};
const tower = (kit, x, z, r, h, wall, roof, y = T.height(x, z) - 1.5, seg = 10, plain, art) => { const k = kit.far || kit; if (art) { kit.near.add('turret_' + art, x, y, z, { sx: r / 3, sz: r / 3, ry: x }, { wall, roof }, Y => Y < 13 ? Y * h / 13 : h + (Y - 13) * r / 3); plain = 1; k.round(T.wallArt[art].src, x, y, z, r * 1.12, r, .5, h - .5, seg, 2, art === 'gate' ? [.51, .99] : [.68, .99], [.01, .985]); } const was = k.cur; k.as('stone').cyl(r, r * 1.12, h, seg, wall, x, y, z).cyl(r * 1.2, r * 1.05, 1.4, seg, wall, x, y + h - .6, z); if (roof) k.cyl(0, r * 1.45, r * 2.6, seg, roof, x, y + h + .8, z, { s: 'roof' }); k.as(was); for (let i = 0; i < 3; i++) { const a = rnd() * 6.28; k.box(.8, 1.7, .3, '#ffd58a', x + Math.sin(a) * r * 1.03, y + h * (.4 + i * .17), z + Math.cos(a) * r * 1.03, { ry: a, glow: 1, plain }); } T.solidRound(x, z, r * 1.12, y + h); };
const wall = (kit, x1, z1, x2, z2, h, t, c, art) => { const k = art ? kit.far : kit; const l = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(-(z2 - z1), x2 - x1), x = (x1 + x2) / 2, z = (z1 + z2) / 2, y = Math.min(T.height(x1, z1), T.height(x2, z2), T.height(x, z)) - 1.5; if (art) kit.near.add('rampart_' + art, x, y, z, { ry, sx: (l + .5) / 12, sz: t / 2.2, sy: (h + 1.5) / 9 }, { wall: c }); k.box(l + .6, h + 1.5, t, c, x, y, z, { ry, s: 'stone' }); if (art) for (const f of [1, -1]) k.panel(T.wallArt[art].src, x + f * (t / 2 + .035) * Math.sin(ry), y, z + f * (t / 2 + .035) * Math.cos(ry), ry + (f < 0 ? Math.PI : 0), l + .6, 0, h + 1.5, art === 'gate' ? [.5, .995] : [.68, .99], [.01, .985], 2); for (let i = 1; i < l; i += 2.6) { const u = i - l / 2; for (const f of [1, -1]) k.box(1.3, 1.1, .5, c, x + u * Math.cos(ry) + f * (t / 2 - .25) * Math.sin(ry), y + h + 1.5, z - u * Math.sin(ry) + f * (t / 2 - .25) * Math.cos(ry), { ry, s: 'stone' }); } T.solidBox(x, z, l + .6, t, ry, y + h + 2); };
// a weathered stone from Blender
const lump = (k, x, y, z, w, h, d, ry, c, tilt = 0) => { const m = model('stone' + Math.floor(pick2() * 4)); if (!m) return false;
  { const q = m[0], g = new THREE.BufferGeometry(), p = new Float32Array(q.idx.length * 3), f = pick2() < .5 ? -1 : 1; q.idx.forEach((i, n) => { p[n * 3] = q.pos[i * 3] * q.k * w * 1.12 * f; p[n * 3 + 1] = q.pos[i * 3 + 1] * q.k * h * 1.03; p[n * 3 + 2] = q.pos[i * 3 + 2] * q.k * d * 1.15 * f; }); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeVertexNormals(); k.add(g, c, x, y, z, { ry, rz: tilt, s: 'rock' }); } return true; };
const slab = (k, x, z, w, h, d, ry, c, tilt = 0) => { const y = T.height(x, z) - 1; if (!lump(k, x, y, z, w, h, d, ry, c, tilt)) k.add(new THREE.CylinderGeometry(w * .36, w * .56, h, 5).translate(0, h / 2, 0), c, x, y, z, { ry, rz: tilt, sz: d / w, s: 'rock' }); T.solidRound(x, z, Math.max(w, d) * .4, y + h); };
const arch = (k, x, z, w, h, ry, c, broken) => { const cs = Math.cos(ry), s = Math.sin(ry), y = T.height(x, z) - 1; for (const f of [-1, 1]) { k.box(1.5, h, 1.7, c, x + f * w / 2 * cs, y, z - f * w / 2 * s, { ry, s: 'stone' }); T.solidRound(x + f * w / 2 * cs, z - f * w / 2 * s, 1, y + h); } const n = 9; for (let i = 0; i <= n; i++) { if (broken && i > n * .55) break; const a = Math.PI * (i / n), u = Math.cos(a) * w / 2, v = Math.sin(a) * w * .75; k.box(1.9, 1.5, 1.7, c, x + u * cs, y + h + v - .7, z - u * s, { ry, rz: a + Math.PI / 2, s: 'stone' }); } };
const boat = (k, x, z, ry, sail) => { k.as('wood'); for (const f of [-1, 1]) k.box(.4, 1.7, 8, '#5b4337', x + f * 1.4 * Math.cos(ry), -.5, z - f * 1.4 * Math.sin(ry), { ry, rz: -f * .3 }); k.box(2.6, .3, 7.4, '#8b6a50', x, -.1, z, { ry }).cyl(.12, .16, 9, 6, '#5b4337', x, 0, z); if (sail) k.add(new THREE.CylinderGeometry(3.4, 4.2, 5.4, 8, 1, true, -.6, 1.2), sail, x - 3 * Math.sin(ry), 5.6, z - 3 * Math.cos(ry), { ry }); k.add(new THREE.ConeGeometry(1.6, 2.4, 4), '#5b4337', x + 4.6 * Math.sin(ry), .5, z + 4.6 * Math.cos(ry), { ry, rx: 1.57 }).as(); };

const build = {
  dover(k, p) {
    // jetty and ferry: the way in
    let x = p.x, z = p.z; while (T.height(x, z) > .4 && x < 640) { x += .72; z += .69; }
    T.arrival = { x: x + 13, z: z + 12.5, y: 2.4 }; const ry = Math.atan2(.72, .69);
    k.as('wood'); for (let i = -4; i < 14; i++) { const a = x + i * 1.44, b = z + i * 1.38; k.box(4.6, .3, 1.75, i % 2 ? '#8a6c54' : '#7b5f4a', a, 2.05, b, { ry }); if (i % 3 === 0) for (const f of [-1, 1]) k.cyl(.22, .26, 9, 6, '#5b4337', a + f * 2.2 * .69, -5.6, b - f * 2.2 * .72); }
    k.as(); deck(x + 6.5, z + 6.2, 4.6, 38, ry, 2.35); boat(k, x + 21, z + 13, ry, '#eee6d2');
    // two chalk doorposts and a lighthouse
    for (const f of [-1, 1]) slab(k, p.x + 22 + f * 7, p.z + 22 - f * 7, 5, 17, 3.4, .8, '#f3f0e6', f * .05);
    k.near.add('lighthouse', p.x - 14, T.height(p.x - 14, p.z + 26) - 1, p.z + 26, { ry: .9 }); tower(k, p.x - 14, p.z + 26, 4.6, 26, '#efe9dc', '#7d4038', undefined, 8, 1);
    { const lx = p.x - 14, lz = p.z + 26, y = T.height(lx, lz) - 1.5, m = new THREE.Matrix4().makeTranslation(lx, y, lz), R = v => 5.152 - .552 * v / 26 + .05, at = (i, v) => { const a = i / 8 * 6.2832; return [Math.sin(a) * R(v), v, Math.cos(a) * R(v)]; }; // the picture goes round twice, turned over the second time so its edges meet
      for (let i = 0; i < 8; i++) { const u = q => i < 4 ? q / 4 : 1 - q / 4, q = i % 4; k.far.quad(T.wallArt.light.src, [at(i, 1.2), at(i + 1, 1.2), at(i + 1, 25.4), at(i, 25.4)], [u(q), .002, u(q + 1), .998], 1, m); } }
    const w = '#e9e0cd', r = ['#46606e', '#5d4a68', '#9c5442']; for (const [a, b, q] of [[-44, 32, .1], [-31, 41, -.1], [-16, 46, .1], [0, 41, -.2], [13, 49, .1]]) house(k, p.x + a, p.z + b, Math.atan2(-a, -b) + q, 6, 7, 6 + rnd() * 2, w, r[Math.floor(rnd() * 3)]);
  },
  london(k) {
    const cx = 345, dark = ['#4a3f4b', '#59454a', '#3d4753'], roof = ['#2e6b6c', '#37566f', '#7b3f4e'];
    k.as('stone').box(13, 1.3, 78, '#8d8791', cx, 6.4, 669); deck(cx, 669, 13, 78, 0, 7.7);
    for (let i = 0; i < 6; i++) k.far.box(14.5, 15, 3.4, '#7b7682', cx, -8, 640 + i * 11.6, { s: 'stone' }); for (let i = -1; i < 6; i++) k.near.add('bridgespan', cx, -.03, 640 + i * 11.6);
    for (let i = 0; i < 5; i++) for (const f of [-1, 1]) house(k, cx + f * 7.4, 647 + i * 11, Math.PI / 2, 8.5, 6, 8 + rnd() * 6, dark[(i + (f > 0)) % 3], roof[(i * 2 + (f > 0)) % 3], 6.6);
    // the leaning bell tower
    { const x = cx - 34, z = 622, y = T.height(x, z) - 2, o = { rz: .13 }, F = k.far; k.near.add('clocktower', x, y, z, o); F.as('stone').box(10, 46, 10, '#6e5f69', x, y, z, o).box(12, 2, 12, '#4a3f4b', x - 3.8, y + 32, z, o).add(new THREE.ConeGeometry(8.5, 18, 4).rotateY(Math.PI / 4).translate(0, 55, 0), '#2e6b6c', x, y, z, { ...o, s: 'roof' }); for (const [a, b, r] of [[0, 5.1, 0], [5.1, 0, 1.57], [0, -5.1, 0], [-5.1, 0, 1.57]]) F.add(new THREE.CylinderGeometry(3, 3, .3, 14).rotateX(Math.PI / 2).rotateY(r).translate(a, 39, b), '#ffd58a', x, y, z, { rz: .13, glow: 1, plain: 1 });
      const C = T.wallArt.clock.src, side = (h, y0, uv) => F.sides(C, 10, h, 10, y0, uv, 1, x, y, z, o); side(4.2, 2, i => [0, 0, 1, .235]); for (let i = 0; i < 3; i++) side(8.63, 6.2 + i * 8.63, f => (i + f) % 2 ? [1, .235, 0, .72] : [0, .235, 1, .72]); side(11.7, 34.2, () => [.322, .735, .678, .965]);
      T.solidBox(x, z, 10.5, 10.5, 0, y + 46); }
    for (let i = 0; i < 26; i++) { const a = (i % 9 - 4) * 15 + rnd() * 3, b = Math.floor(i / 9) * 17; const x = cx + a, z = 624 - b; if (Math.abs(a) < 9 || Math.hypot(a + 34, 622 - z) < 12) continue; house(k, x, z, (rnd() - .5) * .3, 7, 8, 8 + rnd() * 7, dark[i % 3], roof[(i * 5) % 3]); }
    for (let i = 0; i < 7; i++) { const a = -62 + i * 21; const z = 700 + rnd() * 4 - (Math.abs(a) < 30 ? 6 : 0) + (i % 2) * 26; if (Math.abs(a) > 10 && T.RD[T.cellAt(cx + a, z)] > 9) house(k, cx + a, z, (rnd() - .5) * .3, 7, 7, 7 + rnd() * 4, dark[i % 3], roof[i % 3]); }
    boat(k, cx + 34, 664, 1.4); boat(k, cx - 45, 660, 1.8, '#8c4a56');
  },
  salisbury(k) {
    const st = '#d9d2c3', sh = '#c5bdb0', gr = '#4f9a86', cx = 90, cz = 750, y = T.height(cx, cz) - 1, K = k; k.near.add('cathedral', cx, y, cz); k = k.far;
    k.as('stone').box(13, 19, 54, st, cx, y, cz).gable(15, 9, 55, gr, cx, y + 19, cz).box(40, 17, 11, st, cx, y, cz - 4).gable(12, 7.5, 41, gr, cx, y + 17, cz - 4, { ry: Math.PI / 2 });
    k.box(13.5, 36, 13.5, sh, cx, y, cz - 4).add(new THREE.ConeGeometry(8.4, 62, 8).translate(0, 31, 0), st, cx, y + 36, cz - 4).cyl(.2, .2, 6, 5, '#caa94f', cx, y + 97, cz - 4);
    for (const a of [-6, 6]) for (const b of [-6, 6]) k.cyl(0, 1.5, 11, 5, gr, cx + a, y + 36, cz - 4 + b, { s: 'roof' });
    for (let i = -3; i < 4; i++) for (const f of [-1, 1]) { k.box(1.2, 14, 2.4, sh, cx + f * 7.4, y, cz + i * 7.4 + 2); k.add(new THREE.BoxGeometry(.2, 7, 2), '#9ee0d0', cx + f * 6.6, y + 12, cz + i * 7.4 + 5.6, { glow: 1, plain: 1 }); }
    k.add(new THREE.CylinderGeometry(3.6, 3.6, .3, 18).rotateX(Math.PI / 2), '#9ee0d0', cx, y + 14, cz + 27.1, { glow: 1, plain: 1 }).box(3.6, 6, .4, '#5b4a48', cx, y + 1, cz + 27.1, { plain: 1 });
    { const A = T.wallArt.cathedral.src, v = [.003, .985], front = [.012, .327], bays = [.341, .559], pi = Math.PI; k.panel(A, cx, y, cz + 27.04, 0, 13, 0, 19, front, v); k.panel(A, cx, y, cz - 27.04, pi, 13, 0, 19, bays, v); // west front, and windows between the buttresses
      for (let i = -4; i < 4; i++) { const a = Math.max(-27, i * 7.4 + 2), b = Math.min(27, (i + 1) * 7.4 + 2); if (b - a > 2) for (const f of [1, -1]) k.panel(A, cx + f * 6.54, y, cz + (a + b) / 2, f * pi / 2, b - a, 0, 19, b - a > 5 ? bays : [.341, .441], v); }
      for (const f of [1, -1]) { k.panel(A, cx + f * 20.04, y, cz - 4, f * pi / 2, 11, 0, 17, front, v); for (const q of [1, -1]) k.panel(A, cx + f * 13.3, y, cz - 4 + q * 5.54, q > 0 ? 0 : pi, 13.4, 0, 17, [.341, .665], v); }
      k.sides(A, 13.5, 26, 13.5, 10, () => [.672, .003, .952, .985], 1, cx, y, cz - 4, {}); }
    k = K.as('rock'); T.solidBox(cx, cz, 18.6, 57, 0, y + 25); T.solidBox(cx, cz - 4, 42.5, 12.5, 0, y + 25);
    for (let i = 0; i < 14; i++) { const a = -.5 + i / 13 * 4.1, r = 47 + rnd() * 6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * .86; if (T.RD[T.cellAt(x, z)] > 7) house(k, x, z, -a + Math.PI / 2, 7, 8, 6 + rnd() * 3, '#e2d3b8', ['#4f9a86', '#a4594a', '#6a5b7a'][i % 3]); }
    // the stone circle, out on the plain
    const sx = 28, sz = 688; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = sx + Math.cos(a) * 14, z = sz + Math.sin(a) * 14; if (i === 4 || i === 9) { if (!lump(k, x, T.height(x, z) - .5, z, 2.6, 2, 7.4, a, '#8f8d94')) k.box(2.4, 1.5, 7, '#8f8d94', x, T.height(x, z) - .4, z, { ry: a }); continue; } slab(k, x, z, 3, 8.5, 2, -a, '#8f8d94'); if (i % 3 !== 2 && i !== 3 && i !== 8) { const b = a + .262, u = sx + Math.cos(b) * 13.7, w = sz + Math.sin(b) * 13.7, y = T.height(x, z) + 7.2; if (!lump(k, u, y - .2, w, 2.5, 1.9, 8.6, -b, '#9c9aa0')) k.box(2, 1.5, 8.4, '#9c9aa0', u, y, w, { ry: -b }); } }
  },
  eryri(k, p) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3; if (i !== 2) slab(k, p.x + Math.cos(a) * 9.5, p.z + Math.sin(a) * 9.5, 2.4, 5 + rnd() * 5, 1.3, -a, '#8b93a3', (rnd() - .5) * .2); }
    for (let i = 0; i < 7; i++) k.blob(2.4 - i * .32, '#7d8494', p.x - 5, p.y + .5 + i * 1.15, p.z - 3, { sy: .5, ry: i, s: 'rock' }); T.solidRound(p.x - 5, p.z - 3, 2, p.y + 6);
    const f = ['#c4553f', '#e7c65c', '#4f9a86', '#eef0ec']; for (let i = 0; i < 10; i++) { const t = i / 9, x = p.x - 5 + t * 14, z = p.z - 3 - t * 5; k.box(.9, .9, .05, f[i % 4], x, p.y + 8 - Math.sin(t * 3.14) * 2, z, { ry: .3 }); }
  },
  sherwood(k, p) {
    const bark = '#5d4a41', leaf = ['#4f7a45', '#6b8f43', '#8a9a3e', '#b0803a'];
    const K = new Kit(), K2 = new Kit(); T.oaks = []; const oak = (x, z, s, k = K, q = K) => { const y = T.height(x, z) - 1.5; if (k === K) T.oaks.push({ x, y: y + .8, z, s }); k.cyl(1.7 * s, 3.2 * s, 21 * s, 9, bark, x, y, z, { rz: (rnd() - .5) * .1 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd(); k.cyl(.25 * s, 1.1 * s, 7 * s, 5, bark, x + Math.cos(a) * 3.4 * s, y - .5, z + Math.sin(a) * 3.4 * s, { ry: -a, rz: .5 }); k.cyl(.3 * s, .8 * s, 10 * s, 5, bark, x + Math.cos(a) * 1.2 * s, y + 16 * s, z + Math.sin(a) * 1.2 * s, { ry: -a, rz: -.95 }); { const R = (5.2 + rnd() * 2) * s, col = leaf[Math.floor(rnd() * 3.4)], X = x + Math.cos(a) * 7.2 * s, Y = y + (22 + rnd() * 5) * s, Z = z + Math.sin(a) * 7.2 * s; q.blob(R, col, X, Y, Z, { sy: .7, ry: rnd() * 6 }); if (q === K2) T.oaks.push({ x: X, y: Y - 7, z: Z, s, crown: 1 }); } }
      q.blob(7.5 * s, leaf[1], x, y + 29 * s, z, { sy: .75 }); if (q === K2) T.oaks.push({ x, y: y + 27 * s - 5, z, s, crown: 1 }); for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, h = 2 + rnd() * 9; k.cyl(.1, .9, .4, 7, '#7fe0d0', x + Math.cos(a) * (3.1 - h * .1) * s, y + 1.5 + h, z + Math.sin(a) * (3.1 - h * .1) * s, { glow: 1 }); } T.solidRound(x, z, 3 * s, y + 22 * s); };
    const spots = []; for (let i = 0; i < 200 && spots.length < 24; i++) { const a = rnd() * 6.28, r = 18 + rnd() * 58, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (T.RD[T.cellAt(x, z)] < 9 || spots.some(q => Math.hypot(q[0] - x, q[1] - z) < 13)) continue; spots.push([x, z]); oak(x, z, .75 + rnd() * .45); }
    // the household oak, with a door
    { const x = p.x + 4, z = p.z - 20, y = T.height(x, z) - 1; k.as('bark'); oak(x, z, 1.9, k, K2); k.as('wood').box(2.6, 4.2, 1, '#8c4a3c', x, y + .8, z + 6, {}).cyl(1.3, 1.3, 1, 12, '#8c4a3c', x, y + 5, z + 5.5, { rx: Math.PI / 2 }).as(); for (const [u, h] of [[-2.6, 7], [2.4, 9], [0, 13], [-1.6, 18]]) k.add(new THREE.CylinderGeometry(.8, .8, .4, 8).rotateX(Math.PI / 2), '#ffd58a', x + u, y + h, z + 5.7 - h * .13, { glow: 1 }); }
    K.town = K2.town = null; T.oakMeshes = [...K.bake(T.scene), ...K2.bake(T.scene)];
  },
  york(k) {
    const cx = 195, cz = 138, w = '#cdb7a4', y = T.height(cx, cz) - 1, n = 22, r = 52, pt = i => { const a = (i + .5) / n * 6.2832; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; };
    const K = k; k.as('stone'); k.far.as('stone'); for (let i = 0; i < n; i++) { if (i === n - 1 || i === n / 2 - 1) { const s = i === n - 1 ? 1 : -1; for (const f of [-1, 1]) tower(k, cx + f * 7.6, cz + s * r, 3.4, 15, w, '#c9a13f', undefined, 10, 1, 'gate'); K.near.add('gatehouse', cx, y + .9, cz + s * r, { sy: .84 }, { wall: w, roof: '#c9a13f' }); for (const f of [1, -1]) K.far.panel(T.wallArt.gate.src, cx, y, cz + s * r + f * 2.04, f > 0 ? 0 : Math.PI, 12, 9, 14, [.145, .37], [.5, .672]); K.far.box(12, 5, 4, w, cx, y + 9, cz + s * r).gable(5, 4, 13, '#c9a13f', cx, y + 14, cz + s * r, { ry: Math.PI / 2 }); continue; } wall(k, ...pt(i), ...pt(i + 1), 7.5, 2.4, w, 'gate'); if (i % 4 === 1) tower(k, ...pt(i), 2.8, 11, w, '#a85a56', undefined, 10, 1, 'gate'); }
    K.near.add('minster', cx, y, cz); k = K.far; k.box(12, 17, 34, '#e6d9c8', cx, y, cz - 16).gable(14, 8, 35, '#6d6f8a', cx, y + 17, cz - 16).box(32, 15, 10, '#e6d9c8', cx, y, cz - 20).gable(11, 6.5, 33, '#6d6f8a', cx, y + 15, cz - 20, { ry: 1.5708 }).box(11, 31, 11, '#dccdba', cx, y, cz - 20);
    for (const f of [-1, 1]) { k.box(7.5, 34, 7.5, '#e6d9c8', cx + f * 7, y, cz + 2); for (const a of [-3, 3]) for (const b of [-3, 3]) k.cyl(0, .9, 5, 4, '#dccdba', cx + f * 7 + a, y + 34, cz + 2 + b); k.box(2.2, 9, .3, '#e59a8c', cx + f * 7, y + 18, cz + 5.8, { glow: 1, plain: 1 }); }
    k.add(new THREE.CylinderGeometry(2.6, 2.6, .3, 16).rotateX(1.5708), '#e59a8c', cx, y + 14, cz + 1.3, { glow: 1, plain: 1 });
    { const A = T.wallArt.minster.src, v = [.005, .985], bays = [.327, .678], bell = [.702, .957], pi = Math.PI; k.box(6.8, 23.6, 1.5, '#dccdba', cx, y, cz + 1, { s: 'stone' }).panel(A, cx, y, cz + 1.8, 0, 6.6, 0, 23.4, [.095, .253], v);
      for (const f of [1, -1]) { for (const [a, b, q] of [[0, 8.5, .42], [8.5, 17, .42], [17, 34, 0]]) k.sides(A, 7.5, b - a, 7.5, a, () => [bell[0], q ? .005 : .01, bell[1], q || .985], 1, cx + f * 7, y, cz + 2, {});
        k.panel(A, cx + f * 6.04, y, cz - 16, f * pi / 2, 34, 0, 17, bays, v, 3); k.panel(A, cx + f * 16.04, y, cz - 20, f * pi / 2, 10, 0, 15, [.032, .315], v); for (const q of [1, -1]) k.panel(A, cx + f * 11, y, cz - 20 + q * 5.04, q > 0 ? 0 : pi, 10, 0, 15, bays, v); }
      k.panel(A, cx, y, cz - 33.04, pi, 12, 0, 17, bays, v); k.sides(A, 11, 23, 11, 8, () => [bell[0], .005, bell[1], .985], 1, cx, y, cz - 20, {}); }
    k = K; T.solidBox(cx, cz - 14, 24.6, 43, 0, y + 30); T.solidBox(cx, cz - 20, 33, 11, 0, y + 25);
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 6.283, q = i % 2 ? 40 : 30, x = cx + Math.sin(a) * q, z = cz + Math.cos(a) * q; if (Math.abs(x - cx) < 8 || (Math.abs(x - cx) < 21 && z < cz + 9) || Math.hypot(x - 195, z - 165) < 9) continue; house(k, x, z, a, 6.5, 7, 7 + rnd() * 5, ['#b9685a', '#d8c2a6', '#a75f62'][i % 3], ['#c9a13f', '#6d6f8a', '#8a4b4b'][(i * 7) % 3]); }
  },
  edinburgh(k) {
    const cx = -165, cz = -235, st = '#7d7791', dk = '#69647e', sl = '#3f5a7d', n = 11, pt = i => { const a = (i + .5) / n * 6.2832; return [cx + Math.cos(a) * 22, cz + Math.sin(a) * 21]; };
    k.as('stone'); for (let i = 0; i < n - 1; i++) { wall(k, ...pt(i), ...pt(i + 1), 7, 2, st, 'castle'); if (i % 2) tower(k, ...pt(i), 3.2, 13, dk, sl, undefined, 10, 1, 'castle'); }
    for (const f of [0, n - 1]) tower(k, ...pt(f), 3.4, 16, dk, sl, undefined, 10, 1, 'castle');
    { const x = cx - 8, z = cz - 5, y = T.height(x, z) - 1, K = k; k.near.add('keep', x, y, z, { ry: .1 }, { roof: sl }); k = k.far.as('stone'); k.sides(T.wallArt.castle.src, 13, 25, 15, 0, i => i === 2 ? [.004, .004, .33, .985] : [.335, .004, .665, .985], 1, x, y, z, { ry: .1 }); k.box(13, 25, 15, st, x, y, z, { ry: .1 }).gable(15, 9, 17, sl, x, y + 25, z, { ry: .1 }); T.solidBox(x, z, 13, 15, .1, y + 26); for (const [a, b] of [[-7, -8], [7, -8], [7, 8], [-7, 8]]) { k.cyl(1.7, 1.5, 12, 8, dk, x + a, y + 17, z + b).cyl(0, 2.5, 6, 8, sl, x + a, y + 29, z + b); } for (let i = 0; i < 3; i++) for (const q of [-4, 0, 4]) k.box(.2, 2, 1.1, '#ffb7a0', x + 6.65, y + 7 + i * 6, z + q, { glow: 1, plain: 1 }); k = K; }
    house(k, cx + 2, cz + 13, 0, 9, 6, 8, st, sl);
    // tall houses down the spine of the rock
    for (let i = 0; i < 9; i++) for (const f of [-1, 1]) { const x = cx + 34 + i * 10; house(k, x, cz + f * 13.5, f > 0 ? Math.PI : 0, 8.4, 8.5, 13 + rnd() * 9, ['#8d859e', '#a08d8f', '#75718c'][(i + (f > 0)) % 3], ['#3f5a7d', '#7c4560', '#4d6f73'][(i * 2 + (f > 0)) % 3]); }
  },
  orkney(k, p) {
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .1; if (i === 9) continue; slab(k, p.x + Math.cos(a) * 20, p.z + Math.sin(a) * 20, 3, 9 + rnd() * 5, .9, -a + .3, '#6f7886', (rnd() - .5) * .14); }
    const x = p.x - 32, z = p.z + 8, y = T.height(x, z); k.add(new THREE.SphereGeometry(11, 14, 6, 0, 6.2832, 0, 1.4), '#434d36', x, y - 1.5, z, { sy: .62 }).box(.6, 3.4, 3.6, '#6f7886', x + 10.6, y - .5, z, { s: 'rock' }).box(.4, 2.5, 1.7, '#ffd58a', x + 10.9, y - .5, z, { glow: 1 }); T.solidRound(x, z, 10.6, y + 5);
    for (const [a, b] of [[24, 22], [32, 10], [18, 32]]) { const hx = p.x + a, hz = p.z + b; if (T.height(hx, hz) > 1.5) house(k, hx, hz, rnd() * 3, 6, 8, 3.6, '#8b8f94', '#7a8a4c'); }
    // giant's stepping stones from the mainland
    for (let i = 0; i < 24; i++) { const t = i / 23, x = -92 - t * 9 + Math.sin(i * 1.7) * 1, z = -852 - t * 96, y = Math.max(2.4, T.height(x, z) + .1) + Math.sin(i * 2.3) * .12; k.cyl(3.3, 3.8, 11, 6, i % 2 ? '#6f7886' : '#7e8794', x, y - 11, z, { ry: i, s: 'rock' }); deck(x, z, 6, 6, 0, y); }
  }
};

// each town has two versions: simple walls seen from far away, and the detailed models close by (once their pictures have loaded)
T.towns = []; const MID = { london: [345, 640, 95], salisbury: [90, 760, 65], york: [195, 138, 62], edinburgh: [-125, -235, 85] };
const town = (scene, p, k) => {
  const far = new THREE.Group(), near = new THREE.Group(), [x, z, r] = MID[p.id] || [p.x, p.z, 45], srcs = Object.keys(k.near.b).filter(m => T.wallArt[m]).map(m => T.paint(T.wallArt[m].src)); k.far.bake(far); k.near.bake(near); near.visible = false; scene.add(far, near); T.towns.push({ id: p.id, x, z, r, far, near, srcs, some: near.children.length > 0, on: false });
};
T.near = 150; T.livePlaces = eye => { for (const t of T.towns) { if (!t.some) continue; const d = Math.hypot(eye.x - t.x, eye.z - t.z) - t.r; t.on = d < T.near + (t.on ? 15 : 0) && t.srcs.every(s => s.ready); t.near.visible = t.on; t.far.visible = !t.on; } };
T.buildPlaces = scene => {
  T.scene = scene;
  T.matStone = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  T.matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const p of T.places) { p.y = T.height(p.x, p.z); const k = new Kit(p.id); k.far = new Kit(p.id); k.far.far = k.far; k.far.near = k.near; build[p.id](k, p); k.bake(scene); town(scene, p, k); }
  const k = new Kit();
  for (let i = 0; i < 6; i++) { arch(k, 220 + i * 7, 14, 5.4, 9, 0, '#b8a99a', i === 4); arch(k, 220 + i * 7, 28, 5.4, 9, 0, '#b8a99a', i === 1 || i === 5); } arch(k, 257, 21, 9, 13, 1.57, '#c7b8a8');
  for (let i = 0; i < 34; i++) { const x = -110 + i * 6.6, z = -76 + Math.sin(i * .35) * 6, x2 = x + 6.6, z2 = -76 + Math.sin((i + 1) * .35) * 6; if (T.RD[T.cellAt((x + x2) / 2, z)] < 11 || rnd() < .16) continue; wall(k, x, z, x2, z2, 1.6 + rnd() * 3, 2, '#9a939b'); }
  k.bake(scene);
  // the chalk hare
  const hx = 150, hz = 702, fig = [[[-22,4],[-12,-3],[0,-6],[10,-4],[16,2],[13,8]],[[16,2],[21,-1],[25,2],[22,6],[16,6]],[[20,-1],[14,-10],[6,-14]],[[22,-1],[19,-11],[13,-17]],[[13,8],[20,13],[27,12]],[[-22,4],[-16,10],[-24,15],[-31,13]],[[-10,8],[2,9],[13,8]],[[-22,4],[-27,1]]];
  for (const f of fig) T.ribbon(scene, T.curve(f.map(([a, b]) => [hx + a * .8, hz + b * .8]), 1.5), 1.7, '#f7f4ea');
  for (const r of T.roadPaths) T.ribbon(scene, r, 4.3, '#8f7f6b', true);

  // wake-lamps
  const beamMat = T.beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n;varying vec3 v;uniform float k;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.96,.68)*pow(1.-u.y,1.6)*e*e*k,1.);}' });
  for (const p of T.places) {
    const g = new THREE.Group(), k = new Kit(), base = new Kit(); g.position.set(p.x, p.y, p.z);
    base.as('rock').cyl(1.5, 1.9, .7, 7, '#8d8a96', 0, -.2, 0).cyl(1, 1.3, .6, 7, '#a3a0aa', 0, .5, 0); base.bake(g);
    for (let i = 0; i < 12; i++) { const a = i / 11, y = 1 + a * 3.6, x = a < .6 ? -Math.sin(a * 5.2) * .18 : (a - .6) * 2.4; k.cyl(.09, .11, .42, 6, '#2e4a43', x, y - (a > .85 ? (a - .85) * 3 : 0), 0, { rz: a > .6 ? -.9 - (a - .6) * 2 : Math.cos(a * 5.2) * .25 }); }
    k.cyl(.05, .3, .3, 6, '#2e4a43', 1.05, 3.65, 0); p.curl = k.bake(g);
    p.bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(.36, 1), new THREE.MeshBasicMaterial({ color: '#4d5a63' })); p.bulb.scale.y = 1.3; p.bulb.position.set(1.05, 3.3, 0); g.add(p.bulb);
    p.beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, .5, 260, 14, 1, true).translate(0, 130, 0), beamMat); p.beam.position.set(1.05, 3.4, 0); p.beam.visible = false; p.beam.frustumCulled = false; g.add(p.beam);
    scene.add(g); T.solidRound(p.x, p.z, 1.4, p.y + 4);
  }
};
T.lightLamp = p => { p.lit = true; p.beam.visible = true; p.bulb.material.color.set('#fff6b8'); };
}
