// Thistlewake: things that are drawings standing in the world. Trees, objects, street lamps and the fairies who have a picture.
{
const T = TW, V = v => ({ value: v }), D = { li: V(1), lp: V(new THREE.Vector3()), lc: V(new THREE.Color(0, 0, 0)), hem: V(new THREE.Color()) };
T.lampOn = l => { D.lp.value.copy(l.position); D.lc.value.copy(l.color).multiplyScalar(l.intensity); }; T.lampU = D;
// where each drawing sits in its picture: left, bottom, right, top; then width / height
const TREE = [[.00391, .5026, .27979, .99306], [.28369, .53472, .50293, .99306], [.50684, .55556, .68555, .99306], [.68945, .41493, .86084, .99306], [.00391, .00955, .20459, .40799], [.2085, .08854, .39258, .40799], [.00391, .69, .27979, .99306]], TA = 2048 / 1152;
const PROP = [[.00391, .5964, .12939, .99486], [.1333, .64203, .29541, .99486], [.29932, .68059, .4834, .99486], [.4873, .68638, .62988, .99486], [.63379, .68573, .76172, .99486], [.00391, .2847, .26758, .59126], [.27148, .26478, .50928, .59126], [.51318, .22365, .78467, .59126], [.00391, .00643, .271, .21851]], PA = 2048 / 1556;
const wide = (r, a) => (r[2] - r[0]) / (r[3] - r[1]) * a;
const LIGHT = 'uniform vec3 hor,sunC,top,lp,lc;uniform float li;vec3 shine(vec3 c,vec3 w){float d=distance(w,lp);return c*(sunC*li*.19+mix(top,hor,.6)*li*.12+.07*li)+c*lc*.06/(1.+d*d*.16)*smoothstep(26.,8.,d);}\n';
// turn: 99 faces whoever is looking; anything else is a fixed angle. In the shadow pass the "camera" is the sun
const vert = shadow => `attribute vec4 at,sz,box;varying vec2 u;varying vec3 w;varying float f,cut;uniform float time;
void main(){ vec3 o=at.xyz; vec2 to=${shadow ? 'vec2(-viewMatrix[2][0],viewMatrix[0][0])' : 'cameraPosition.xz-o.xz'}; vec2 r=${shadow ? 'normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]))' : 'vec2(to.y,-to.x)/max(length(to),.01)'}; if(sz.w<50.) r=vec2(cos(sz.w),-sin(sz.w));
  float fl=sign(sz.x), x=position.x, y=position.y, W=abs(sz.x); u=vec2(mix(box.x,box.z,fl>0.?x:1.-x),mix(box.y,box.w,y)); float an=fl>0.?sz.y:1.-sz.y;
  w=o+vec3(r.x,0.,r.y)*(x-an)*W; w.y+=y*at.w; float g=sin(time*1.1+o.x*.11+o.z*.08)+.4*sin(time*2.7+o.x*.4+y*3.); w.xz+=r*g*y*y*sz.z*at.w;
  vec4 q=viewMatrix*vec4(w,1.); f=smoothstep(60.,820.,-q.z); cut=mix(.5,.22,smoothstep(20.,220.,-q.z)); gl_Position=projectionMatrix*q; }`;
const frag = `varying vec2 u;varying vec3 w;varying float f,cut;uniform sampler2D pic;uniform float lit,night,time;${LIGHT}
void main(){ vec4 c=texture2D(pic,u); if(c.a<cut)discard; vec3 e=shine(c.rgb,w); if(lit>-.5){ float m=smoothstep(.3,.6,c.r)*smoothstep(.16,.36,c.r-c.b), l=dot(c.rgb,vec3(.3,.6,.1)); e=mix(e,mix(vec3(.12,.17,.21)*(.2+l)*li*.6,c.rgb*(1.5+.15*sin(time*7.)),lit),m); }
  gl_FragColor=vec4(mix(e,hor,f),1.);
  #include <colorspace_fragment>
}`;
const dark = `#include <packing>
varying vec2 u;varying float cut;uniform sampler2D pic;void main(){ if(texture2D(pic,u).a<.4)discard; gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }`;
const pics = {}; const shared = src => pics[src] ||= V(null);
// list: { x, y, z, h, w, uv, anchor, flip, turn, sway }
T.sprites = (scene, src, list, o = {}) => {
  const n = list.length, a = new Float32Array(n * 4), s = new Float32Array(n * 4), b = new Float32Array(n * 4), box = new THREE.Box3(), v = new THREE.Vector3();
  list.forEach((q, i) => { a.set([q.x, q.y, q.z, q.h], i * 4); s.set([q.w * (q.flip ? -1 : 1), q.anchor ?? .5, q.sway || 0, q.turn ?? 99], i * 4); b.set(q.uv, i * 4); box.expandByPoint(v.set(q.x - q.w, q.y, q.z - q.w)).expandByPoint(v.set(q.x + q.w, q.y + q.h, q.z + q.w)); });
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('sz', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('box', new THREE.InstancedBufferAttribute(b, 4)); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingBox = box;
  const un = { ...T.sky, ...D, pic: shared(src), lit: V(o.lit ?? -1) }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: un, vertexShader: vert(false), fragmentShader: frag }));
  m.customDepthMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: un, vertexShader: vert(true), fragmentShader: dark }); m.castShadow = true; m.boundingSphere = g.boundingSphere; m.lit = un.lit; m.visible = false; scene.add(m); return m;
};
const fetch = (src, then) => T.picture(src, t => { shared(src).value = t; then(); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });

// ---- trees. The solid ones stay until the drawings have arrived
const KIND = { oak: [0, 8.8], rowan: [1, 7.2], bare: [2, 8.2], pine: [3, 12.5], willow: [4, 7.6], gorse: [5, 2.7] };
T.drawTrees = (scene, cells) => {
  const mine = [], by = {}, S = 'art/trees.webp';
  for (const k in cells) { const [kind, a, b] = k.split('|'); if (!KIND[kind]) continue; for (const [x, y, z, s] of cells[k]) { const h = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 437.5) % 1, K = kind === 'oak' && (y < 7 ? h < .3 : h < .05) ? KIND.willow : KIND[kind], H = K[1] * s * (.9 + h * .25); (by[(kind === 'gorse' ? 'g' : 't') + a + '|' + b] ||= []).push({ x, y: y - H * .02, z, h: H, w: H * wide(TREE[K[0]], TA), uv: TREE[K[0]], flip: h * 10 % 1 < .5, sway: K[0] === 2 ? .006 : .014 }); } }
  for (const k in by) { const m = T.sprites(scene, S, by[k]); m.userData.go = k[0] === 'g' ? 300 : 820; m.userData.far = -1e9; T.wood.push(m); mine.push(m); }
  const big = (T.oaks || []).map((o, i) => { const c = o.crown, H = c ? 15 : 27 * o.s, r = TREE[c ? 6 : i % 4 === 3 ? 1 : 0]; return { x: o.x, y: o.y, z: o.z, h: H, w: H * wide(r, TA), uv: r, flip: i % 2 > 0, sway: .006 }; }), grove = big.length && T.sprites(scene, S, big);
  fetch(S, () => { for (const m of mine) m.userData.far = m.userData.go; for (const w of T.wood) if (KIND[w.userData.kind]) { w.userData.far = -1e9; w.visible = false; } if (grove) { grove.visible = true; for (const m of T.oakMeshes) m.visible = false; } T.treesReady = true; });
};

// ---- objects
T.drawProps = scene => {
  const list = [], hold = [], h = T.height, S = 'art/props.webp', rnd = T.rng(4242), P = Object.fromEntries(T.places.map(p => [p.id, p]));
  const ok = (x, z, road = 4.5) => h(x, z) > 2.3 && T.RD[T.cellAt(x, z)] > road && !T.blocked(x, h(x, z) + .5, z) && !T.people.some(p => Math.hypot(p.x - x, p.z - z) < 4.5 || Math.hypot(p.clue.x - x, p.clue.z - z) < 4) && !T.places.some(p => Math.hypot(p.x - x, p.z - z) < 3.5) && !list.some(q => Math.hypot(q.x - x, q.z - z) < 1.6);
  const add = (k, x, z, H, o = {}) => { if (!o.force && !ok(x, z, o.road)) return false; const r = PROP[k], y = h(x, z); list.push({ x, y: y - (o.sink ?? .12), z, h: H, w: H * wide(r, PA), uv: r, ...o }); if (o.r) hold.push([x, z, o.r, y + H]); return true; };
  // signposts where the roads leave each town
  for (const p of T.places) { let n = 0; for (const c of T.roadPaths) for (let i = 1; i < c.length - 1 && n < 3; i++) { const q = Math.hypot(c[i][0] - p.x, c[i][1] - p.z), q2 = Math.hypot(c[i + 1][0] - p.x, c[i + 1][1] - p.z), R = Math.min(p.r * .8, 62); if ((q - R) * (q2 - R) < 0) { const dx = c[i + 1][0] - c[i][0], dz = c[i + 1][1] - c[i][1], l = Math.hypot(dx, dz) || 1; if (add(1, c[i][0] - dz / l * 4.2, c[i][1] + dx / l * 4.2, 2.9, { road: 3, r: .25, flip: n % 2 })) n++; } } }
  // graveyards, each with a broken fence
  for (const [x, z, n, w] of [[122, 762, 16, 15], [238, 40, 9, 11], [-120, -205, 8, 10], [20, -92, 7, 11], [-425, 935, 7, 12], [-80, -960, 5, 9], [262, 120, 9, 11]]) {
    for (let i = 0; i < n; i++) { const a = x + ((i % 4) / 3 - .5) * w * 1.6 + rnd() * 1.6, b = z + (Math.floor(i / 4) - 1) * 4.4 + rnd() * 1.4; add(2, a, b, 1.35 + rnd() * .7, { turn: (rnd() - .5) * .7, flip: rnd() < .5, r: .5 }); }
    for (let i = 0; i < 6; i++) add(3 + i % 2, x + (i - 2.5) * w * .34, z + 11.5, 2.1, { turn: 0 }); for (const f of [-1, 1]) for (let i = 0; i < 2; i++) add(3 + i, x + f * w, z + 7 - i * 5, 2.1, { turn: 1.57 });
  }
  for (const [p, a, b] of [['dover', 14, 14], ['dover', 9, -14], ['dover', -9, 12], ['london', 16, 22], ['london', -13, 24], ['london', 24, 14], ['york', 9, 22], ['york', -11, 18], ['edinburgh', 9, 6], ['edinburgh', 24, -6], ['edinburgh', -6, 7], ['salisbury', 13, -9], ['orkney', 27, 17]]) add(5, P[p].x + a, P[p].z + b, 2.1, { r: 1.2, flip: a > 10 });
  for (const [p, a, b] of [['dover', -12, -6], ['salisbury', -13, 6], ['york', 14, 8], ['sherwood', 13, 9], ['orkney', 14, 26]]) for (const f of [1, 1.4, 1.9]) if (add(6, P[p].x + a * f, P[p].z + b * f, 3, { r: 1.35 })) break;
  for (const [x, z, t, H] of [[214, 40, .4, 8], [268, 34, -.5, 7], [-300, -540, .9, 7.5], [-405, 905, .2, 7], [70, -98, 0, 7], [128, 640, -.6, 7], [-60, 470, .5, 7.5], [300, 420, 1, 7], [40, 330, -.3, 6.6]]) for (const m of [0, 9, -9, 18]) { if (h(x + m, z) < 3 || T.RD[T.cellAt(x + m, z)] < 7 || !add(7, x + m, z, H, { turn: t, sink: .3 })) continue; const q = H * wide(PROP[7], PA) * .37; for (const f of [-1, 1]) hold.push([x + m + Math.cos(t) * q * f, z - Math.sin(t) * q * f, H * .11, h(x + m, z) + H]); break; }
  // boats drawn up on the shore: walk out from a point until the sea starts
  for (const [x, z, a] of [[520, 700, .3], [500, 725, .9], [395, 640, 1.2], [300, 640, 2], [-105, -960, 1.1], [-80, -990, .2], [-430, 940, 2.4], [238, 30, .1], [-128, -190, .6]]) { let u = x, v = z, i = 0; while (h(u, v) > 1 && i++ < 260) { u += Math.cos(a) * .8; v += Math.sin(a) * .8; } if (h(u, v) > .2 && T.RD[T.cellAt(u, v)] > 5) add(8, u, v, 2.6, { force: 1, r: 1.6, sink: .35, flip: a > 1 }); }
  for (const q of hold) T.solidRound(...q); const all = T.sprites(scene, S, list); T.propCount = list.length;
  // the lamps: dark glass until they are woken
  for (const p of T.places) { p.drawn = T.sprites(scene, S, [{ x: p.x, y: p.y + 1, z: p.z, h: 5.2, w: 5.2 * wide(PROP[0], PA), uv: PROP[0], anchor: .16 }], { lit: 0 }); p.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffbf66' })); p.halo.scale.setScalar(5); p.halo.visible = false; scene.add(p.halo); }
  fetch(S, () => { all.visible = true; for (const p of T.places) { p.drawn.visible = true; p.bulb.visible = false; for (const m of p.curl) m.visible = false; } T.propsReady = true; });
};
T.liveDrawn = (t, cam) => {
  D.li.value = T.sunLight.intensity;
  if (T.propsReady) for (const p of T.places) { const dx = cam.position.x - p.x, dz = cam.position.z - p.z, l = Math.hypot(dx, dz) || 1, x = dz / l * 1.27, z = -dx / l * 1.27; p.drawn.lit.value = p.lit ? 1 : 0; p.beam.position.set(x, 4.5, z); p.halo.position.set(p.x + x + dx / l * .5, p.y + 4.2, p.z + z + dz / l * .5); p.halo.visible = !!p.lit && l < 400; p.halo.material.opacity = .25 + T.sky.night.value * .5; }
};

// ---- fairies with a picture: front, side and back, breathing and turning. eyes: x, y, half width, half height inside each drawing
T.dolls = { tam: { src: 'art/tam.webp', tall: 2.75, size: [1024, 1964], uv: [[.00781, .50153, .43359, .99593], [.44141, .50051, .80664, .99593], [.00781, .00458, .42871, .49644]], eyes: [[.4215, .7815, .574, .7815, .034, .0165], [.784, .776, -1, -1, .034, .0175], [-1, -1, -1, -1, .01, .01]], ears: .865, hem: [.2, .36] } };
const dv = shadow => `varying vec2 u,q;varying vec3 w;varying float f;uniform vec4 box;uniform vec3 at;uniform vec2 ear,hem;uniform float t,wd,tall,thin,flip,talk,flick;
void main(){ vec2 r=${shadow ? 'normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]))' : 'normalize(vec2(cameraPosition.z-at.z,at.x-cameraPosition.x))'}; float x=position.x,y=position.y; q=vec2(x+.5,y); u=mix(box.xy,box.zw,q); x*=wd;
  float b=sin(t*1.6),chest=smoothstep(.38,.55,y)*smoothstep(.8,.68,y),up=smoothstep(.45,.75,y); x*=1.+chest*b*.012; float Y=y+up*b*.0035+up*talk*abs(sin(t*4.2))*.006;
  x+=smoothstep(.1,1.,y)*sin(t*.7)*.008+smoothstep(.68,.95,y)*(sin(t*.9+1.)*.006+talk*sin(t*2.6)*.007); x+=smoothstep(hem.x-.05,hem.x+.02,y)*smoothstep(hem.y,hem.x,y)*sin(t*1.25+x*7.)*.006;
  float e=smoothstep(ear.x,1.,y); x+=e*(sin(t*1.1+.6)*.008+flick*(x>0.?1.:.35)*.035); Y-=e*flick*.012;
  w=at+vec3(r.x,0.,r.y)*x*tall*flip*thin; w.y+=Y*tall; vec4 p=viewMatrix*vec4(w,1.); f=smoothstep(60.,820.,-p.z); gl_Position=projectionMatrix*p; }`;
const df = `varying vec2 u,q;varying vec3 w;varying float f;uniform sampler2D pic;uniform vec4 box,eyes;uniform vec2 er;uniform float shut;${LIGHT}
void main(){ vec4 c=texture2D(pic,u); if(c.a<.4)discard; if(shut>.5) for(int i=0;i<2;i++){ vec2 e=i==0?eyes.xy:eyes.zw,k=(q-e)/er; if(e.x>0.&&dot(k,k)<1.){ c.rgb=texture2D(pic,mix(box.xy,box.zw,vec2(q.x,e.y+er.y*(1.35+.25*k.y)))).rgb; if(k.y<-.35+.3*k.x*k.x&&k.y>-.75+.3*k.x*k.x) c.rgb*=.18; } }
  gl_FragColor=vec4(mix(shine(c.rgb,w)*1.05,hor,f),1.);
  #include <colorspace_fragment>
}`;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
T.doll = (scene, o) => {
  const g = new THREE.PlaneGeometry(1, 1, 16, 40).translate(0, .5, 0), S = { ...T.sky, ...D, pic: shared(o.src), box: V(new THREE.Vector4()), at: V(new THREE.Vector3()), ear: V(new THREE.Vector2(o.ears || 2, 0)), hem: V(new THREE.Vector2(...(o.hem || [2, 3]))), t: V(Math.random() * 9), wd: V(1), tall: V(o.tall), thin: V(1), flip: V(1), talk: V(0), flick: V(0), eyes: V(new THREE.Vector4()), er: V(new THREE.Vector2()), shut: V(0) };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: S, vertexShader: dv(false), fragmentShader: df })); m.customDepthMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: S, vertexShader: dv(true), fragmentShader: dark.replace('varying float cut;', '') }); m.castShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m);
  const c = { ready: false, view: 0, mesh: m }; let goal = 0, flip = 1, goalFlip = 1, turn = 1, blink = 2, flick = 3;
  const show = () => { const b = o.uv[c.view], e = o.eyes[c.view]; S.box.value.set(...b); S.wd.value = (b[2] - b[0]) * o.size[0] / ((b[3] - b[1]) * o.size[1]); S.eyes.value.set(e[0], e[1], e[2], e[3]); S.er.value.set(e[4], e[5]); S.flip.value = flip; }; show();
  // p: feet, face: which way they look, talk: true while speaking
  c.live = (p, face, cam, dt, talk, cast) => {
    m.castShadow = cast; S.at.value.set(p.x, p.y - .03, p.z); S.t.value += dt; const rel = wrap(face - Math.atan2(cam.position.x - p.x, cam.position.z - p.z)), A = Math.abs(rel), k = goal === 1 ? .16 : 0, v = A < .85 - k ? 0 : A > 2.3 + k ? 2 : 1, f = v === 1 && rel < 0 ? -1 : 1;
    if (v !== goal || f !== goalFlip) { if (turn >= 1) turn = 0; goal = v; goalFlip = f; } if (turn < 1) { turn = Math.min(1, turn + dt / .24); if (turn >= .5 && (c.view !== goal || flip !== goalFlip)) { c.view = goal; flip = goalFlip; show(); } } S.thin.value = Math.max(.08, Math.abs(Math.cos(turn * Math.PI)));
    if ((blink -= dt) < 0) blink = 1.6 + Math.random() * 4; S.shut.value = blink < .13 ? 1 : 0; if ((flick -= dt) < -.5) flick = 3 + Math.random() * 6; S.flick.value = flick < 0 ? Math.sin(-flick * 6.28 * 2) * (1 + flick * 1.6) : 0; S.talk.value += ((talk ? 1 : 0) - S.talk.value) * Math.min(1, dt * 5);
  };
  fetch(o.src, () => { c.ready = true; }); return c;
};
}
