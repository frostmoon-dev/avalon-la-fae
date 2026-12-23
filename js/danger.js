// Thistlewake: the Snuffs that hunt by night, the thing in the loch, and duels with the three knights.
{
const T = TW, { height, clamp } = T, D = T.danger = { snuffs: [], duel: null, hunted: 0 }; let scene, ringMesh, ringMat, flare, flareT = 9, pool = [];
D.build = s => {
  scene = s; ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, line: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k,line;void main(){float d=line>.5?max(abs(u.x),abs(u.y)):length(u);if(d>1.)discard;float f=line>.5?step((u.y+1.)*.5,k):step(d,k);float e=smoothstep(.9,.97,d);gl_FragColor=vec4(.95,.24,.16,.2+.34*f+.5*e);\n#include <colorspace_fragment>\n}' });
  ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), ringMat); ringMesh.renderOrder = 5; ringMesh.visible = false; scene.add(ringMesh);
  flare = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); flare.visible = false; scene.add(flare);
};
const body = () => { const g = new THREE.Group(), k = new T.Kit(); for (let i = 0; i < 13; i++) { const a = i * .483, r = .24 + (i % 3) * .07; k.cyl(.03, .05, 1.7 + (i % 4) * .22, 4, ['#8f8255', '#6e6a48', '#a3935e'][i % 3], Math.cos(a) * r, .95, Math.sin(a) * r, { rz: -Math.cos(a) * .13, rx: Math.sin(a) * .13 }); } k.cyl(.38, .38, .1, 9, '#4a3f3b', 0, 1.7, 0).cyl(.08, .52, .95, 9, '#23262e', 0, 2.75, 0).cyl(.03, .03, .5, 5, '#23262e', 0, 3.6, 0).blob(.14, '#ff7a4a', 0, 2.72, .18, { glow: 1 });
  g.add(new THREE.Mesh(k.geom(k.a), T.matStone), new THREE.Mesh(k.geom(k.b), new THREE.MeshBasicMaterial({ vertexColors: true }))); g.children[0].castShadow = true; const leg = new T.Kit(); leg.cyl(.05, .03, 1.15, 4, '#6e6a48', 0, -1.1, 0); g.legs = [-1, 1].map(f => { const l = new THREE.Mesh(leg.geom(leg.a), T.matStone); l.position.set(f * .2, 1.05, 0); g.add(l); return l; });
  const arm = new T.Kit(); arm.cyl(.04, .02, 1.5, 4, '#8f8255', 0, -1.5, 0); g.arms = [-1, 1].map(f => { const l = new THREE.Mesh(arm.geom(arm.a), T.matStone); l.position.set(f * .34, 2.3, 0); g.add(l); return l; }); return g; };
const spawn = me => { for (let n = 0; n < 12; n++) { const a = Math.random() * 6.28, r = 38 + Math.random() * 18, x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r, h = height(x, z); if (h < 2.5 || T.safe(x, z) || T.blocked(x, h + .5, z)) continue; const g = pool.pop() || body(); g.position.set(x, h, z); g.visible = true; scene.add(g); D.snuffs.push({ g, hp: 2, st: 'stalk', t: 2 + Math.random() * 3, a, kx: 0, kz: 0, die: 0 }); T.audio.play('snuff'); return; } };
T.safe = (x, z) => T.places.some(p => p.lit && Math.hypot(x - p.x, z - p.z) < (p.id === 'edinburgh' ? 78 : p.id === 'london' || p.id === 'york' ? 62 : 46));
D.clear = () => { for (const s of D.snuffs) { scene.remove(s.g); pool.push(s.g); s.g.scale.setScalar(1); } D.snuffs.length = 0; if (D.duel) D.endDuel(false); };
D.flare = me => { const S = T.S; if (S.oil < 1) { T.toast('Your lantern needs a moment'); return; } S.oil -= 1; flareT = 0; flare.visible = true; T.audio.play('flare');
  for (const s of D.snuffs) { const dx = s.g.position.x - me.x, dz = s.g.position.z - me.z, d = Math.hypot(dx, dz) || 1; if (d < 12 && !s.die) { s.hp--; s.kx = dx / d * 26; s.kz = dz / d * 26; s.st = 'reel'; s.t = 1.3; T.audio.play('hit'); if (s.hp <= 0) s.die = .01; } }
  const u = D.duel; if (u) { const d = Math.hypot(u.p.body.position.x - me.x, u.p.body.position.z - me.z); if (d < 10) { if (u.st === 'open') { u.hits++; T.audio.play('hit'); T.bossBar(u.p.name, 3 - u.hits); u.st = 'reel'; u.t = 1.1; if (u.hits >= 3) D.endDuel(true); } else T.toast('Their guard is up. Flare right after they strike.'); } } };

D.startDuel = (p, win) => { const m = p.body.position; D.duel = { p, win, st: 'walk', t: 1.2, hits: 0, hx: m.x, hz: m.z, combo: 0 }; p.fighting = true; T.bossBar(p.name, 3); T.toast('Get clear of the red mark. Raise your lantern just after the strike.', 6); };
D.endDuel = won => { const u = D.duel; if (!u) return; D.duel = null; ringMesh.visible = false; u.p.fighting = false; u.p.body.position.set(u.hx, u.p.y, u.hz); u.p.body.rotation.x = 0; T.bossBar(null); if (won) u.win(); };
const liveDuel = (dt, me) => {
  const u = D.duel, b = u.p.body, p = b.position, dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), kind = u.p.knight, fast = 1 + u.hits * .2; u.t -= dt;
  if (Math.hypot(me.x - u.hx, me.z - u.hz) > 60) { D.endDuel(false); T.toast('You got away. The knight goes back to the post.'); return; }
  const move = (x, z) => { const q = { x: p.x + x, y: p.y + .5, z: p.z + z }; T.collide(q, .8); if (height(q.x, q.z) > 1) { p.x = q.x; p.z = q.z; } p.y = T.ground(p.x, p.z, p.y + .6); };
  if (u.st === 'walk') { b.rotation.y = Math.atan2(dx, dz); b.rotation.x = 0; const reach = kind === 'spear' ? 14 : kind === 'slam' ? 6 : 5.5; if (d > reach * .7) move(dx / d * 7.5 * fast * dt, dz / d * 7.5 * fast * dt);
    if (d < reach && u.t < 0) { u.st = 'wind'; u.len = (kind === 'sweep' ? .72 : .98) / (1 + u.hits * .12); u.t = u.len; u.dx = dx / d; u.dz = dz / d; u.fx = p.x; u.fz = p.z; T.audio.play('windup'); ringMesh.visible = true; ringMat.uniforms.line.value = kind === 'spear' ? 1 : 0;
      if (kind === 'spear') { ringMesh.scale.set(1.9, 1, 10); ringMesh.position.set(p.x + u.dx * 10, p.y + .5, p.z + u.dz * 10); ringMesh.rotation.y = Math.atan2(-u.dx, -u.dz); } else { u.r = kind === 'slam' ? 9.5 : 7.5; ringMesh.scale.set(u.r, 1, u.r); ringMesh.position.set(p.x, p.y + .4, p.z); ringMesh.rotation.y = 0; } } }
  else if (u.st === 'wind') { ringMat.uniforms.k.value = 1 - u.t / u.len; b.rotation.x = -.22 * (1 - u.t / u.len); if (u.t <= 0) { let hit; if (kind === 'spear') { const ax = me.x - u.fx, az = me.z - u.fz, al = ax * u.dx + az * u.dz, ac = Math.abs(ax * u.dz - az * u.dx); hit = al > -1 && al < 20.5 && ac < 2.2; for (let i = 0; i < 22; i++) move(u.dx * .75, u.dz * .75); } else hit = d < u.r + .3 && !(kind === 'slam' && T.airborne()); T.shake(.5); T.audio.play('hurt'); if (hit) T.hurt(1, p, u.p.name); if (!D.duel) return; ringMesh.visible = false; b.rotation.x = .3;
      if (kind === 'sweep' && !u.combo && u.hits) { u.combo = 1; u.st = 'walk'; u.t = .05; } else { u.combo = 0; u.st = 'open'; u.t = 2.1 - u.hits * .2; } } }
  else if (u.st === 'open') { b.rotation.x = .3; b.rotation.z = Math.sin(performance.now() / 60) * .05; if (u.t < 0) { u.st = 'walk'; u.t = .5; b.rotation.z = 0; } }
  else if (u.st === 'reel') { b.rotation.x = -.35; move(-dx / d * 7 * dt, -dz / d * 7 * dt); if (u.t < 0) { u.st = 'walk'; u.t = .4; } }
};
let wait = 6;
D.live = (t, dt, me, talking) => {
  if (flareT < 1) { flareT += dt * 2.6; const r = Math.min(1, flareT); flare.position.set(me.x, me.y + 1.2, me.z); flare.scale.setScalar(1 + r * 11); flare.material.opacity = .5 * (1 - r); flare.visible = r < 1; } T.flareGlow = Math.max(0, 1 - flareT);
  if (talking) return; const S = T.S, night = T.sky.night.value > .6, lair = Math.hypot(me.x + 180, me.z + 527) < 95 || (Math.hypot(me.x - 195, me.z - 301) < 88 && !T.places[4].lit), safe = T.safe(me.x, me.z), debts = Object.keys(S.debt).filter(k => !S.truth[k]).length, max = safe || D.duel || S.done ? 0 : night ? Math.min(5, 1 + Math.floor(S.lit.length / 3) + debts) : lair ? 1 + Math.min(1, debts) : 0;
  if ((wait -= dt) < 0) { wait = 4 + Math.random() * 6; if (D.snuffs.length < max) spawn(me); }
  D.hunted = Math.max(0, D.hunted - dt);
  for (let i = D.snuffs.length - 1; i >= 0; i--) { const s = D.snuffs[i], g = s.g, p = g.position, dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz) || 1; s.t -= dt; let vx = 0, vz = 0;
    if (s.die) { s.die += dt * 1.6; g.scale.set(1 + s.die * .6, Math.max(.02, 1 - s.die), 1 + s.die * .6); }
    if (s.die > 1 || d > 105 || (!max && !s.die && d > 30)) { scene.remove(g); g.scale.setScalar(1); pool.push(g); D.snuffs.splice(i, 1); continue; }
    if (!max && !s.die) { vx = -dx / d * 12; vz = -dz / d * 12; }
    else if (s.st === 'reel') { s.kx *= 1 - 3 * dt; s.kz *= 1 - 3 * dt; vx = s.kx; vz = s.kz; if (s.t < 0) { s.st = 'stalk'; s.t = 1.5 + Math.random() * 2; } }
    else if (s.st === 'stalk') { const a = Math.atan2(-dz, -dx) + .5, r = 17, tx = me.x + Math.cos(a) * r - p.x, tz = me.z + Math.sin(a) * r - p.z, l = Math.hypot(tx, tz) || 1, v = d > 26 ? 12.5 : 6.5; vx = tx / l * v; vz = tz / l * v; if (d < 30) D.hunted = 3; if (s.t < 0 && d < 27) { s.st = 'rush'; s.t = 3.2; T.audio.play('snuff'); } }
    else { D.hunted = 3; vx = dx / d * 13.4; vz = dz / d * 13.4; if (d < 1.7 && Math.abs(me.y - p.y) < 2.6) { T.hurt(1, p, 'a Snuff'); s.st = 'reel'; s.t = 1.4; s.kx = -dx / d * 16; s.kz = -dz / d * 16; } else if (s.t < 0) { s.st = 'stalk'; s.t = 2 + Math.random() * 2; } }
    const q = { x: p.x + vx * dt, y: p.y + .5, z: p.z + vz * dt }; T.collide(q, .5); if (height(q.x, q.z) > .3) { p.x = q.x; p.z = q.z; } p.y = T.ground(p.x, p.z, p.y + .8); g.rotation.y = Math.atan2(dx, dz); const w = Math.sin(t * (s.st === 'rush' ? 15 : 8) + i) * .7; g.legs[0].rotation.x = w; g.legs[1].rotation.x = -w; const up = s.st === 'rush' ? -1.7 : -.3; g.arms[0].rotation.x = up + w * .2; g.arms[1].rotation.x = up - w * .2; }
  if (D.duel) liveDuel(dt, me);
  const l = T.lakes[1], dl = Math.hypot(me.x - l.x, me.z - l.z); if (dl < l.r && me.y < l.y + .6) { T.hurt(1, l, 'the thing in the loch'); const a = Math.atan2(me.z - l.z, me.x - l.x); T.teleport(l.x + Math.cos(a) * l.r * 1.5, l.z + Math.sin(a) * l.r * 1.5); T.toast('Something under the water threw you back.', 4); }
};
}
