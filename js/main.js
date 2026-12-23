// Thistlewake: the visitor, the camera, input and the main loop.
{
const T = TW, $ = T.$, { clamp, lerp } = T, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene = T.scene = new THREE.Scene(), cam = T.cam = new THREE.PerspectiveCamera(58, 1, .3, 3200);
let R, quality = 1; const me = T.me = new THREE.Vector3(), vel = new THREE.Vector3(); let yaw = 0, pitch = .24, face = 0, ground = true, zoom = 7.5, t = 0, shake = 0, safeT = 0, talkCam = null, stepD = 0; T.facing = () => face; T.turn = v => yaw = v; T.airborne = () => !ground; T.shake = v => shake = still ? 0 : Math.max(shake, v); T.started = false; T.paused = false;

const eye = new THREE.Vector3(), aim = new THREE.Vector3(), want = new THREE.Vector3();

// ---- the visitor
const hero = new THREE.Group(); let legs, arms, glow, lampLight;
const makeHero = () => {
  const mesh = k => { const m = new THREE.Mesh(k.geom(k.a), T.matStone); m.castShadow = true; return m; }, b = new T.Kit();
  b.cyl(.23, .47, .92, 9, '#d9432f', 0, .5, 0).cyl(.27, .24, .16, 9, '#b83524', 0, 1.36, 0).cyl(.2, .22, .16, 8, '#f0e6cf', 0, 1.42, 0).blob(.2, '#dcae8a', 0, 1.64, .05).add(new THREE.SphereGeometry(.28, 9, 7, 0, 6.3, 0, 1.75).rotateX(-.55), '#d9432f', 0, 1.66, -.02).cyl(0, .13, .3, 6, '#d9432f', 0, 1.78, -.2, { rx: -1 }).box(.34, .3, .14, '#5b4337', -.36, .72, .05, { rz: .08 }); for (const y of [.72, .95, 1.17]) b.blob(.035, '#f0e6cf', .05, y, .4 - (y - .5) * .24);
  hero.add(mesh(b)); legs = [-1, 1].map(f => { const k = new T.Kit(), g = new THREE.Group(); k.cyl(.09, .08, .52, 6, '#2c3a4a', 0, -.56, 0).box(.17, .2, .32, '#3b2b2b', 0, -.62, .05); g.position.set(f * .14, .64, 0); g.add(mesh(k)); hero.add(g); return g; });
  arms = [-1, 1].map(f => { const k = new T.Kit(), g = new THREE.Group(); k.cyl(.075, .11, .56, 6, '#c93b28', 0, -.56, 0).blob(.08, '#dcae8a', 0, -.6, 0); g.position.set(f * .29, 1.3, 0); g.rotation.z = f * .22; if (f > 0) { k.cyl(.02, .02, .1, 4, '#23262e', 0, -.76, 0).cyl(.1, .1, .03, 6, '#23262e', 0, -.79, 0).cyl(.1, .1, .03, 6, '#23262e', 0, -1.05, 0); glow = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .22, 6), new THREE.MeshBasicMaterial({ color: '#ffd98a' })); glow.position.y = -.91; g.add(glow); } g.add(mesh(k)); hero.add(g); return g; });
  lampLight = new THREE.PointLight('#ffc878', 0, 26, 1.5); scene.add(lampLight); hero.scale.setScalar(1.05); scene.add(hero);
};
T.teleport = (x, z) => { me.set(x, T.height(x, z) + .1, z); vel.set(0, 0, 0); T.moveGrass(me); aim.set(me.x, me.y + 1.7, me.z); eye.set(me.x + Math.sin(yaw) * 7, me.y + 4, me.z + Math.cos(yaw) * 7); };
T.hurt = (n, from, what) => { const s = T.S; if (safeT > 0 || s.done && !T.danger.duel && false) return; safeT = 1.5; s.nerve = Math.max(0, s.nerve - n); T.audio.play('hurt'); T.shake(.6); $('hurt').classList.add('on'); setTimeout(() => $('hurt').classList.remove('on'), 90); const dx = me.x - from.x, dz = me.z - from.z, d = Math.hypot(dx, dz) || 1; vel.set(dx / d * 13, 5, dz / d * 13); ground = false; T.meters();
  if (!s.nerve) T.fade(() => { s.falls++; T.danger.clear(); const L = T.places.filter(p => p.lit).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (L) { const q = T.free(L.x + 2.6, L.z + 2.6); T.teleport(q.x, q.z); } else T.teleport(T.places[0].x + 20, T.places[0].z + 19); if (s.hour > 7) s.day++; s.hour = 7; s.nerve = T.maxNerve(); s.oil = T.maxOil(); T.meters(); T.toast(`Your nerve failed, thanks to ${what}. You wake at dawn, by the light.`, 6); T.save(); }); };
let fading = false; T.fade = fn => { if (fading) return; fading = true; $('veil').classList.add('on'); setTimeout(() => { fn(); setTimeout(() => { $('veil').classList.remove('on'); fading = false; }, 160); }, 520); };
T.look = p => { talkCam = p; };

// ---- input: keyboard, mouse, touch
const key = {}, busy = () => T.paused || T.talking() || !T.started || fading; let lookS = 1; const stick = { id: null, x: 0, y: 0 }, drags = new Map();
addEventListener('keydown', e => { if (e.target.matches?.('input') || !T.started) return; const k = e.code; if (e.repeat) { if (k === 'Space' && !T.talking()) e.preventDefault(); return; }
  if (T.talking()) { if (/^Digit[1-9]$/.test(k)) T.pick(+k[5] - 1); else if (k === 'Escape' && !fading) T.closeTalk(); return; }
  if (k === 'KeyM') return T.sheet('map'); if (k === 'KeyJ') return T.sheet('book'); if (k === 'Escape') { if (!$('map').hidden) T.sheet('map'); else if (!$('book').hidden) T.sheet('book'); else menu(); return; }
  if (busy()) return; key[k] = 1; if (k === 'Space') { e.preventDefault(); jump(); } if (/^Arrow/.test(k)) e.preventDefault(); if (k === 'KeyE') use(); if (k === 'KeyF') T.danger.flare(me); });
addEventListener('keyup', e => key[e.code] = 0); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
const V = $('view'); V.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); try { V.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === 'touch' && e.clientX < innerWidth * .42 && stick.id === null) { stick.id = e.pointerId; const b = $('stick').getBoundingClientRect(); stick.cx = b.left + b.width / 2; stick.cy = b.top + b.height / 2; if (Math.hypot(e.clientX - stick.cx, e.clientY - stick.cy) > 90) { stick.cx = e.clientX; stick.cy = e.clientY; } moveStick(e); } else drags.set(e.pointerId, [e.clientX, e.clientY]); });
const moveStick = e => { let x = (e.clientX - stick.cx) / 50, y = (e.clientY - stick.cy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
V.addEventListener('pointermove', e => { if (e.pointerId === stick.id) return moveStick(e); const d = drags.get(e.pointerId); if (!d) return; if (T.started) { yaw -= (e.clientX - d[0]) * .0052 * lookS; pitch = clamp(pitch + (e.clientY - d[1]) * .004 * lookS, -.35, 1.25); } d[0] = e.clientX; d[1] = e.clientY; });
const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; } drags.delete(e.pointerId); }; V.addEventListener('pointerup', up); V.addEventListener('pointercancel', up); V.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom + e.deltaY * .006, 3.5, 16); }, { passive: false }); V.addEventListener('contextmenu', e => e.preventDefault());
const jump = () => { if (ground && !busy()) { vel.y = 9; ground = false; } }; $('tJump').onpointerdown = jump; $('tFlare').onpointerdown = () => busy() || T.danger.flare(me); $('bMap').onclick = () => T.sheet('map'); $('bBook').onclick = () => T.sheet('book'); $('bMenu').onclick = () => menu(); $('prompt').onclick = () => use();
const menu = () => { T.save(); T.started = false; $('hud').hidden = true; $('title').hidden = false; $('go').textContent = 'Carry on'; $('again').hidden = false; $('go').focus(); };
let sureT = 0; $('again').onclick = () => { if (Date.now() - sureT > 4000) { sureT = Date.now(); $('again').textContent = 'Erase this journey?'; setTimeout(() => $('again').textContent = 'Begin again', 4000); return; } T.wipe(); reset(); begin(); };
$('oSound').onchange = e => { T.audio.mute(!e.target.checked); try { localStorage.setItem('thistlewake.sound', e.target.checked ? 1 : 0); } catch {} }; $('oLook').oninput = e => { lookS = +e.target.value; };

// ---- what is in reach
let target = null;
const reach = () => { let best = null, bd = 1e9; const tryIt = (d, r, label, fn) => { if (d < r && d < bd) { bd = d; best = { label, fn }; } }, s = T.S, d = o => Math.hypot(o.x - me.x, o.z - me.z); if (T.danger.duel) return null;
  for (const p of T.people) { tryIt(d(p), p.queen ? 5 : 4.2, `Speak to ${s.met[p.id] ? p.name : 'the stranger'}`, () => T.talk(p)); if (!s.clue[p.id]) tryIt(d(p.clue), 3.4, 'Look closer', () => T.takeClue(p)); }
  for (const p of T.places) tryIt(d(p), 3.8, p.lit ? 'Rest by the lamp' : 'Wake the lamp', () => T.wake(p)); tryIt(Math.hypot(T.arrival.x + 2 - me.x, T.arrival.z + 2 - me.z), 6, 'Look at the ferry', T.ferry); return best; };
const use = () => { if (!busy() && target) target.fn(); };

// ---- walking
const walk = dt => {
  let ix = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + stick.x, iz = (key.KeyS || key.ArrowDown ? 1 : 0) - (key.KeyW || key.ArrowUp ? 1 : 0) + stick.y; if (busy()) ix = iz = 0; const l = Math.hypot(ix, iz), run = key.ShiftLeft || key.ShiftRight || Math.hypot(stick.x, stick.y) > .93, swim = me.y < T.waterAt(me.x, me.z) - .7;
  const sp = (run ? 15 : 6.4) * (T.S.debt.nan ? 1.18 : 1) * (swim ? .4 : 1) * Math.min(1, l), s = Math.sin(yaw), c = Math.cos(yaw), wx = l ? (ix * c + iz * s) / l * sp : 0, wz = l ? (-ix * s + iz * c) / l * sp : 0, k = 1 - Math.exp(-dt * (ground ? 11 : 3)); vel.x += (wx - vel.x) * k; vel.z += (wz - vel.z) * k;
  let vx = vel.x, vz = vel.z; const base = T.height(me.x, me.z); if (ground && me.y < base + .4) { const [gx, gz] = T.grad(me.x, me.z), g = Math.hypot(gx, gz), v = Math.hypot(vx, vz); if (g > .5 && v > .1) { const u = (vx * gx + vz * gz) / g; if (u > 0) { const cut = clamp((g - .55) / .9, 0, 1); vx -= gx / g * u * cut; vz -= gz / g * u * cut; } } if (g > 1.9) { vx -= gx / g * 5; vz -= gz / g * 5; } }
  const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .35)); for (let i = 0; i < n; i++) { const q = { x: me.x + vx * dt / n, y: me.y + .3, z: me.z + vz * dt / n }; T.collide(q, .45); if (T.height(q.x, q.z) > -9 || T.ground(q.x, q.z, me.y) > 0) { me.x = q.x; me.z = q.z; } else if (!busy()) { T.toast('The tide turns you round. It does that.'); break; } }
  vel.y -= 24 * dt; me.y += vel.y * dt; const g = T.ground(me.x, me.z, me.y + (ground ? .3 : 0)), w = T.waterAt(me.x, me.z) - 1.15; if (me.y <= g || (ground && vel.y <= 0 && me.y - g < .9 && g > w)) { me.y = g; vel.y = 0; ground = true; } else if (me.y < w) { me.y = lerp(me.y, w, Math.min(1, dt * 6)); vel.y = 0; ground = true; } else ground = false;
  const v = Math.hypot(vel.x, vel.z); if (l && v > .4) { let d = Math.atan2(vel.x, vel.z) - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * Math.min(1, dt * 12); }
  stepD += v * dt; const ph = stepD * (v > 9 ? 1.25 : 2), a = Math.min(1, v / 6) * (ground ? .75 : .3); if (ground && v > 1 && !swim && Math.floor(ph / Math.PI) !== T._st) { T._st = Math.floor(ph / Math.PI); T.audio.play('step'); }
  hero.position.copy(me); hero.position.y += ground ? Math.abs(Math.sin(ph)) * .06 * a : 0; hero.rotation.set(v > 9 ? .14 : 0, face, 0, 'YXZ'); legs[0].rotation.x = Math.sin(ph) * a; legs[1].rotation.x = -Math.sin(ph) * a; arms[0].rotation.x = -Math.sin(ph) * a * .8; const up = Math.max(T.flareGlow * 2.6, T.sky.night.value * .55); arms[1].rotation.x = -up + Math.sin(ph) * a * .3; hero.visible = !(safeT > 0 && Math.sin(t * 30) > .5);
  const n8 = T.sky.night.value; lampLight.position.set(me.x + Math.sin(face) * .7, me.y + 1.5, me.z + Math.cos(face) * .7); lampLight.intensity = n8 * 34 + T.flareGlow * 260;
};
const camera = dt => {
  if (!T.started) { const a = still ? .6 : .6 + t * .016; eye.set(-165 + Math.sin(a) * 150, 78 + Math.sin(t * .1) * 4, -235 + Math.cos(a) * 150); aim.set(-150, 42, -235); if (innerWidth > 800) aim.x -= Math.cos(a) * 38, aim.z += Math.sin(a) * 38; cam.position.copy(eye); cam.lookAt(aim); return; }
  if (T.talking() && talkCam?.body) { const p = talkCam, b = p.body.position, dx = me.x - b.x, dz = me.z - b.z, d = Math.hypot(dx, dz) || 1, h = p.tall; want.set(b.x + dx / d * (3.2 + h) + dz / d * 2.2, b.y + h * .85 + .7, b.z + dz / d * (3.2 + h) - dx / d * 2.2); want.y = Math.max(want.y, T.height(want.x, want.z) + .8); eye.lerp(want, 1 - Math.exp(-dt * 5)); want.set(b.x, b.y + h * .5 - (3.2 + h) * .26, b.z); aim.lerp(want, 1 - Math.exp(-dt * 6)); }
  else { if (!T.talking()) talkCam = null; let z = zoom + Math.hypot(vel.x, vel.z) * .07; const cp = Math.cos(pitch); want.set(me.x, me.y + 1.75, me.z); const px = Math.sin(yaw) * cp, py = Math.sin(pitch), pz = Math.cos(yaw) * cp; for (let i = 1; i <= 12; i++) { const q = z * i / 12, x = want.x + px * q, y = want.y + py * q, w = want.z + pz * q; if (T.blocked(x, y, w)) { z = Math.max(1.4, q - z / 12); break; } }
    aim.lerp(want, 1 - Math.exp(-dt * 16)); want.set(aim.x + px * z, aim.y + py * z, aim.z + pz * z); want.y = Math.max(want.y, T.height(want.x, want.z) + .5, T.waterAt(want.x, want.z) + .4); eye.lerp(want, 1 - Math.exp(-dt * 18)); }
  if (T.talking() && eye.distanceTo(me) < 4.5) hero.visible = false; cam.position.copy(eye); if (shake > .01) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; shake *= Math.exp(-dt * 6); } cam.lookAt(aim);
};
// ---- compass strip
const cc = $('compass').getContext('2d'); const compass = () => { cc.clearRect(0, 0, 840, 88); const at = (a, f) => { let d = a - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 1.15) { cc.globalAlpha = 1 - Math.pow(Math.abs(d) / 1.15, 3); f(420 - d * 340); } }; cc.textAlign = 'center'; cc.fillStyle = cc.strokeStyle = '#eef4f0'; cc.shadowColor = '#0b151b'; cc.shadowBlur = 6; cc.lineWidth = 3; for (let i = 0; i < 24; i++) at(i * Math.PI / 12, x => { if (i % 6) { cc.beginPath(); cc.moveTo(x, 12); cc.lineTo(x, i % 3 ? 20 : 28); cc.stroke(); } }); cc.font = '600 38px "Grenze Gotisch",serif'; ['N', 'W', 'S', 'E'].forEach((n, i) => at(i * Math.PI / 2, x => cc.fillText(n, x, 36)));
  for (const p of T.places) at(Math.atan2(me.x - p.x, me.z - p.z), x => { cc.beginPath(); cc.arc(x, 64, p.lit ? 9 : 8, 0, 7); if (p.lit) { cc.fillStyle = '#fff0a3'; cc.fill(); } else cc.stroke(); cc.fillStyle = '#eef4f0'; }); for (const s of T.danger.snuffs) { const g = s.g.position; if (Math.hypot(g.x - me.x, g.z - me.z) < 45) at(Math.atan2(me.x - g.x, me.z - g.z), x => { cc.fillStyle = '#e4513a'; cc.beginPath(); cc.moveTo(x, 50); cc.lineTo(x + 11, 74); cc.lineTo(x - 11, 74); cc.fill(); cc.fillStyle = '#eef4f0'; }); } cc.globalAlpha = 1; };

// ---- loop
let last = 0, slow = 0, frames = 0, zone = '', acc = 0;
const size = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, 1.75) * quality); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 70 : 58; cam.updateProjectionMatrix(); };
const step = T.step = dt => {
  const s = T.S; t += dt; T.sky.time.value = t;
  if (T.started && !T.paused) { if (!T.talking()) { const h = s.hour; s.hour += dt / 30; if (h < 19.6 && s.hour >= 19.6 && !s.done) T.toast('The light is going. Find a waking lamp, or keep your lantern ready.', 5); if (s.hour >= 24) { s.hour -= 24; s.day++; } s.oil = Math.min(T.maxOil(), s.oil + dt / 3.6); } safeT -= dt; walk(dt); T.danger.live(t, dt, me, T.talking()); }
  T.setHour(T.started ? s.hour : 18.1, scene, T.started ? me : aim); camera(dt); T.liveAnimals(t, dt, me); T.livePeople(t, dt, me); for (const p of T.people) if (p.clue.mesh.visible) { p.clue.mesh.rotation.y = t; p.clue.mesh.children[0].position.y = Math.sin(t * 2) * .12; }
  T.beamMat.uniforms.k.value = lerp(.28, .5, T.sky.night.value);
  if ((acc += dt) > .12) { acc = 0; T.moveGrass(me); for (const w of T.wood) { const b = w.boundingSphere; w.visible = b.center.distanceTo(cam.position) - b.radius < w.userData.far; }
    if (T.started && !T.paused) { target = T.talking() ? null : reach(); const p = $('prompt'); p.hidden = !target; if (target) { p.replaceChildren(Object.assign(document.createElement('kbd'), { textContent: 'E' }), target.label); } T.meters(); T.goal(); compass();
      const z = [...T.wilds, ...T.places].find(p => Math.hypot((p.fx ?? p.x) - me.x, (p.fz ?? p.z) - me.z) < p.r); if (z && z.name !== zone && !T.talking()) { zone = z.name; T.announce(z.name, z.sub); if (!s.seen.includes(z.name)) s.seen.push(z.name); } else if (!z && zone) { const o = [...T.places, ...T.wilds].find(p => p.name === zone); if (Math.hypot(o.x - me.x, o.z - me.z) > o.r + 40) zone = ''; } }
    const duel = T.danger.duel || T.danger.hunted > 0, ni = T.sky.night.value > .5, shore = clamp(1 - (T.height(me.x, me.z) - 1) / 9, 0, 1); T.audio.tick(duel ? 'hunt' : !T.started ? 'end' : ni ? 'night' : zone && T.places.some(p => p.name === zone) ? 'town' : 'day', clamp(me.y / 70, 0, 1), T.started ? shore : .2, T.places.findIndex(p => p.name === zone) + 1); }
};
const loop = now => { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw || .016); step(dt); R.render(scene, cam);
  if (raw < .5) { slow = lerp(slow, raw, .03); if (++frames > 90 && slow > .029 && quality > .55) { quality -= .15; frames = 0; if (quality < .8) { T.sunLight.shadow.mapSize.set(1024, 1024); T.sunLight.shadow.map?.dispose(); T.sunLight.shadow.map = null; } size(); R.render(scene, cam); } } }; // redraw: resizing clears the picture
const reset = () => { for (const p of T.places) { p.lit = false; p.beam.visible = false; p.bulb.material.color.set('#4d5a63'); if (T.S.lit.includes(p.id)) T.lightLamp(p); } for (const p of T.people) p.clue.mesh.visible = !T.S.clue[p.id]; T.danger.clear(); zone = ''; };
const begin = () => { const s = T.S; T.audio.start(); $('title').hidden = true; $('hud').hidden = false; T.started = true; T.paused = false; V.focus?.();
  if (s.pos) { me.set(...s.pos); } else { me.set(T.arrival.x - 1, 2.4, T.arrival.z - 1); yaw = .82; face = yaw + Math.PI; } vel.set(0, 0, 0); ground = true; aim.copy(me); aim.y += 1.7; eye.set(me.x + Math.sin(yaw) * 9, me.y + 4, me.z + Math.cos(yaw) * 9); T.meters(); T.goal(); T.moveGrass(me); if (!s.intro) { s.intro = true; setTimeout(() => T.toast('The ferry has already gone quiet behind you.', 4), 5200); } };
$('go').onclick = begin;
const boot = async () => {
  const bar = v => { $('loadBar').style.width = v + '%'; return new Promise(r => setTimeout(r, 20)); };
  try { R = T.R = new THREE.WebGLRenderer({ canvas: V, antialias: true, powerPreference: 'high-performance' }); } catch { $('load').outerHTML = '<p>This game needs WebGL, and this browser has it turned off.</p>'; return; }
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch'); size(); addEventListener('resize', size);
  await bar(12); T.buildGrid(); await bar(38); T.buildSky(scene); T.buildMesh(scene); T.buildWater(scene); await bar(55); T.buildPlaces(scene); await bar(72); T.buildWoods(scene); T.buildGrass(scene); await bar(86); T.buildPeople(scene); T.buildAnimals(scene); T.danger.build(scene); makeHero(); await bar(96);
  const had = T.load(); reset(); T.S.nerve ||= T.maxNerve(); if (had && T.S.pos) { $('go').textContent = 'Carry on'; $('again').hidden = false; } try { if (localStorage.getItem('thistlewake.sound') === '0') { $('oSound').checked = false; T.audio.mute(true); } } catch {}
  me.set(T.arrival.x, 2.4, T.arrival.z); step(.016); $('load').hidden = true; $('start').hidden = false; setInterval(() => T.started && T.save(), 5000); addEventListener('pagehide', () => T.save()); T.ready = true; requestAnimationFrame(n => { last = n; loop(n); });
};
if (window.THREE) boot(); else $('load').outerHTML = '<p>The 3D library could not load. Check the connection and reload.</p>';
}
