// Thistlewake: picture characters. Cut-paper puppets: flat drawings, seen from the front, side or back, with parts that move.
{
const T = TW;
// where each part sits on her (r: left, bottom, right, top; 1 = her height, 0,0 = between her feet) and in the picture (uv)
T.visitorRig = {fBody:{r:[-0.1826,0.221,0.2051,0.9972],uv:[0.00391,0.50415,0.20605,0.99526]},fArmA:{r:[-0.2079,0.4129,-0.0515,0.7247],uv:[0.20996,0.79799,0.2915,0.99526]},fArmB:{r:[0.0543,0.412,0.2097,0.7247],uv:[0.29541,0.79739,0.37646,0.99526]},fTop:{r:[-0.1442,0.6217,0.147,0.7669],uv:[0.38037,0.90344,0.53223,0.99526]},fLegA:{r:[-0.0721,-0.0037,-0.0047,0.3015],uv:[0.53613,0.80213,0.57129,0.99526]},fLegB:{r:[0.0122,-0.0037,0.0796,0.3015],uv:[0.5752,0.80213,0.61035,0.99526]},fLids:{r:[-0.0496,0.8343,0.0496,0.8745],uv:[0.61426,0.96979,0.66602,0.99526]},sBody:{r:[-0.1966,0.221,0.1536,0.9944],uv:[0.66992,0.50592,0.85254,0.99526]},sArm:{r:[-0.0665,0.3951,0.0187,0.7228],uv:[0.85645,0.78791,0.90088,0.99526]},sTop:{r:[-0.0927,0.6255,0.0215,0.765],uv:[0.90479,0.90699,0.96436,0.99526]},sLeg:{r:[-0.0599,-0.0037,0.0796,0.3015],uv:[0.00391,0.30628,0.07666,0.49941]},sLids:{r:[0.0337,0.8333,0.0721,0.8717],uv:[0.08057,0.47512,0.10059,0.49941]},bBody:{r:[-0.1957,0.2154,0.1854,0.9953],uv:[0.10449,0.00592,0.30322,0.49941]},bArmA:{r:[-0.2097,0.4082,-0.0674,0.6742],uv:[0.30713,0.33116,0.38135,0.49941]},bArmB:{r:[0.0684,0.4064,0.2088,0.6742],uv:[0.38525,0.32998,0.4585,0.49941]},bTop:{r:[-0.1948,0.5178,0.1845,0.721],uv:[0.4624,0.37085,0.66016,0.49941]},bLegA:{r:[-0.0787,-0.0037,-0.014,0.2978],uv:[0.66406,0.30865,0.69775,0.49941]},bLegB:{r:[0.0103,-0.0037,0.0749,0.2978],uv:[0.70166,0.30865,0.73535,0.49941]},lantern:{r:[-0.0393,-0.1678,0.0393,0.0157],uv:[0.73926,0.38329,0.78027,0.49941]}};
const FWD = 1, SIDE = 2, BACK = 3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const vs = `varying vec2 u,q; attribute vec2 fp; uniform float t,st,run,wv; uniform vec2 piv;
void main(){ u=uv; vec3 p=position; vec2 f=fp; q=f; float ax=abs(f.x);
  if(wv>.5){ float hem=smoothstep(.56,.24,f.y), br=sin(t*1.7)*(1.-run);
    p.y+=smoothstep(.35,.75,f.y)*br*.0035; p.x+=smoothstep(.72,.98,f.y)*sin(t*.8)*.006*(1.-run*.6);
    if(wv<1.5){ // front: skirt, loose hair, ribbon, compass
      p.x+=hem*(sin(st-f.y*6.)*.012*run+sin(t*1.2+f.x*8.)*.003); float h=smoothstep(.09,.19,ax)*smoothstep(.49,.57,f.y)*smoothstep(.86,.7,f.y); p.x+=h*(sin(t*1.5+f.y*9.+f.x*3.)*.006+run*sin(st-f.y*7.)*.014); p.y+=h*run*abs(sin(st))*.01;
      float rb=smoothstep(.09,.15,f.x)*smoothstep(.74,.78,f.y)*smoothstep(.9,.83,f.y); p.x+=rb*(sin(t*2.1+f.y*22.)*.005+run*(.014+sin(st*2.+f.y*18.)*.009));
      vec2 k=(f-vec2(.07,.49))/.045; p.x+=exp(-dot(k,k))*(sin(t*1.3)*.001+sin(st+.6)*.006*run); }
    else if(wv<2.5){ // side: everything streams out behind her
      float tr=smoothstep(.1,-.15,f.x); p.x-=hem*(run*.024*tr+sin(st*2.-f.y*9.)*.01*run*(.4+tr)+sin(t*1.3)*.002);
      float h=smoothstep(-.05,-.16,f.x)*smoothstep(.46,.58,f.y)*smoothstep(.97,.82,f.y); p.x-=h*(run*.12*(1.-f.y)+sin(t*1.6+f.y*9.)*.005+run*sin(st*2.+f.y*10.)*.011); p.y+=h*run*(.02+.009*sin(st*2.)); }
    else { p.x+=hem*(sin(st-f.y*6.)*.012*run+sin(t*1.2+f.x*8.)*.003); float h=smoothstep(.95,.6,f.y)*smoothstep(.49,.54,f.y); p.x+=h*(sin(t*1.4+f.x*10.+f.y*7.)*.005+run*sin(st-f.y*7.)*.014); p.y+=h*run*abs(sin(st))*.009;
      float rb=smoothstep(.09,.05,ax)*smoothstep(.93,.8,f.y)*smoothstep(.74,.78,f.y); p.x+=rb*(sin(t*2.+f.y*20.)*.004+run*sin(st+f.y*15.)*.008); } }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const fs = `varying vec2 u,q; uniform sampler2D map; uniform vec3 light,glow; uniform vec2 lamp; uniform float gl,gls,dim;
void main(){ vec4 c=texture2D(map,u); if(c.a<.35)discard; vec2 e=q-lamp; float near=gls>.5?.6:exp(-dot(e,e)*9.); float glass=gls>.5?smoothstep(1.,.5,length((q-vec2(0.,-.102))/vec2(.02,.031))):0.;
  gl_FragColor=vec4(c.rgb*dim*(light+glow*near*gl)+glow*glass*gl*.6*c.rgb,smoothstep(.35,.75,c.a));
  #include <colorspace_fragment>
}`;
T.cutout = (scene, o) => {
  const R = o.rig, c = { ready: false, on: true, g: new THREE.Group(), view: FWD }, V = v => ({ value: v }), U = { map: V(null), light: V(new THREE.Color(1, 1, 1)), glow: V(new THREE.Color()), lamp: V(new THREE.Vector2(-.23, .38)), gl: V(0), t: V(0), st: V(0), run: V(0) };
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, alphaTest: .5 }), see = new THREE.Group(), cast = new THREE.Group(); c.g.add(see, cast); c.g.visible = false; scene.add(c.g);
  const views = {}, P = {}; let order = 0;
  // a part hung from (px, py). It is built twice: once to look at, and once unseen and facing the sun, so her shadow walks too
  const part = (view, id, name, px, py, k = {}) => {
    const { r, uv } = R[name], W = r[2] - r[0], H = r[3] - r[1], geo = new THREE.PlaneGeometry(W, H, k.warp ? 26 : 1, k.warp ? 44 : 1), pos = geo.attributes.position, tx = geo.attributes.uv, fp = new Float32Array(pos.count * 2), sx = k.px ?? px, sy = k.py ?? py;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + (r[0] + r[2]) / 2, y = pos.getY(i) + (r[1] + r[3]) / 2; fp[i * 2] = x; fp[i * 2 + 1] = y; pos.setXY(i, (x - sx) * (k.flip ? -1 : 1) * (k.size || 1), (y - sy) * (k.size || 1)); tx.setXY(i, uv[0] + tx.getX(i) * (uv[2] - uv[0]), uv[1] + tx.getY(i) * (uv[3] - uv[1])); }
    geo.setAttribute('fp', new THREE.BufferAttribute(fp, 2)); const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, transparent: true }); mat.uniforms = { ...U, wv: V(k.warp ? view : 0), dim: V(k.dim || 1), gls: V(name === 'lantern' ? 1 : 0) };
    const two = [see, cast].map((root, i) => { const vw = (views[view] ||= [see, cast].map(q => { const g = new THREE.Group(), up = new THREE.Group(); g.add(up); g.up = up; q.add(g); return g; }))[i], n = new THREE.Group(), m = new THREE.Mesh(geo, i ? shade : mat); n.position.set(px, py, i ? 0 : ++order * .003); m.castShadow = !!i; m.frustumCulled = false; if (!i) m.renderOrder = 3 + order * .01; let hold = n; if (k.knee) { hold = n.knee = new THREE.Group(); hold.position.y = -k.knee; m.position.y = k.knee; n.add(hold); } hold.add(m); (k.leg ? vw : vw.up).add(n); n.home = n.position.clone(); return n; });
    P[id] = { set(rot, dx = 0, dy = 0, sy = 1, knee = 0) { for (const n of two) { n.rotation.z = rot; n.position.x = n.home.x + dx; n.position.y = n.home.y + dy; n.scale.y = sy; if (n.knee) n.knee.rotation.z = knee; } }, show(b) { for (const n of two) n.visible = b; }, node: two[0] };
  };
  // where the shoulders and the lantern hand are, in each view
  const ARM = { fa: [-.092, .716], fb: [.092, .716], sa: [-.031, .714], ba: [-.096, .67], bb: [.096, .67] }, HAND = { fa: [-.193, .428], sa: [.002, .412], bb: [.195, .425] };
  const leg = (v, id, name, x, k) => part(v, id, name, x, .3, { leg: 1, ...k }), arm = (v, id, name) => part(v, id, name, ...ARM[id]), lamp = (v, id, hand) => part(v, id, 'lantern', ...HAND[hand], { px: 0, py: 0 });
  leg(FWD, 'f0', 'fLegA', -.042); leg(FWD, 'f1', 'fLegB', .049); part(FWD, 'fbody', 'fBody', 0, 0, { warp: 1 }); lamp(FWD, 'fLamp', 'fa'); arm(FWD, 'fa', 'fArmA'); arm(FWD, 'fb', 'fArmB'); part(FWD, 'ftop', 'fTop', 0, 0, { warp: 1 }); part(FWD, 'lids', 'fLids', 0, 0, { warp: 1 });
  leg(BACK, 'b0', 'bLegA', -.049); leg(BACK, 'b1', 'bLegB', .045); part(BACK, 'bbody', 'bBody', 0, 0, { warp: 1 }); lamp(BACK, 'bLamp', 'bb'); arm(BACK, 'ba', 'bArmA'); arm(BACK, 'bb', 'bArmB'); part(BACK, 'btop', 'bTop', 0, 0, { warp: 1 });
  part(SIDE, 's1', 'sLeg', .004, .46, { px: -.02, leg: 1, knee: .21, dim: .72 }); part(SIDE, 's0', 'sLeg', -.02, .46, { leg: 1, knee: .21 }); part(SIDE, 'sbody', 'sBody', 0, 0, { warp: 1 }); part(SIDE, 'slids', 'sLids', 0, 0, { warp: 1 }); lamp(SIDE, 'sLamp', 'sa'); arm(SIDE, 'sa', 'sArm'); part(SIDE, 'stop', 'sTop', 0, 0, { warp: 1 });
  // move an arm, and carry the lantern along if it is in that hand
  const reach = (id, rot, sy, lampId, sw) => { P[id].set(rot, 0, 0, sy); if (!lampId) return; const a = ARM[id], h = HAND[id], x = h[0] - a[0], y = (h[1] - a[1]) * sy, c0 = Math.cos(rot), s0 = Math.sin(rot); P[lampId].set(sw, a[0] + x * c0 - y * s0 - h[0], a[1] + x * s0 + y * c0 - h[1]); };
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 4; c.g.add(halo);
  new THREE.TextureLoader().load(o.src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; U.map.value = shade.map = t; shade.needsUpdate = true; c.ready = true; }, undefined, () => { c.failed = true; });
  const warm = new THREE.Color('#ffc56a'), cold = new THREE.Color('#8fd8ff'), w = new THREE.Vector3(), w2 = new THREE.Color(), w3 = new THREE.Vector3(); c.tint = warm.clone();
  let turn = 1, flip = 1, goal = FWD, goalFlip = 1, idle = 9, run = 0, fast = 0, air = 0, swing = 0, swingV = 0, blink = 2, lift = 0, hold = 0;
  // p: feet, cam, dt, s: { face, speed, step, air, danger, night, flare, shown }
  c.live = (p, cam, dt, s) => {
    c.g.visible = c.ready && c.on && s.shown; if (!c.g.visible) return; dt = Math.min(dt, .05); const az = Math.atan2(cam.position.x - p.x, cam.position.z - p.z), rel = wrap(s.face - az), A = Math.abs(rel), S = Math.sin(s.step), C = Math.cos(s.step), t = U.t.value += dt, e = 1 - Math.exp(-dt * 10);
    run += (Math.min(1, s.speed / 5) - run) * e; fast += (cl((s.speed - 7) / 7, 0, 1) - fast) * e; air += ((s.air ? 1 : 0) - air) * e; idle = s.speed > .5 || s.air ? 0 : idle + dt; const r = run * (1 - air);
    // which drawing: the way she is walking, seen from the camera. After a pause she turns round to you
    const m = goal === SIDE ? .2 : 0; let v = idle > 2.4 && !s.danger ? FWD : A < .8 - m ? FWD : A > 2.34 + m ? BACK : SIDE, f = v === SIDE ? (rel > 0 ? 1 : -1) : 1; if (v !== goal || f !== goalFlip) { if (turn >= 1) turn = 0; else if (turn > .5) turn = 1 - turn; goal = v; goalFlip = f; }
    if (turn < 1) { turn = Math.min(1, turn + dt / .17); if (turn >= .5) { c.view = goal; flip = goalFlip; } } const thin = Math.max(.08, Math.abs(Math.cos(turn * Math.PI)));
    for (const k in views) for (const g of views[k]) { g.visible = +k === c.view; g.up.position.y = Math.abs(C) * (.012 + fast * .012) * r - .004 * r; }
    const side = c.view === SIDE, back = c.view === BACK, h = o.tall; see.position.y = cast.position.y = -.03; see.scale.set(h * flip * thin, h, 1); cast.scale.set(h * flip, h, 1);
    const lean = side ? -(.035 * run + .1 * fast) * flip : S * .022 * r; see.rotation.set(0, az, 0, 'YXZ'); see.rotateZ(lean); const L = T.sunLight.position, G = T.sunLight.target.position; cast.rotation.set(0, Math.atan2(L.x - G.x, L.z - G.z), 0);
    // swinging things
    const pull = side ? -r * .16 - fast * .2 : 0; hold = s.flare > .05 ? .55 : hold - dt; lift += ((hold > 0 ? 1 : s.danger ? .3 : 0) - lift) * (1 - Math.exp(-dt * (hold > 0 ? 22 : 7))); swingV += ((pull - swing) * 38 - swingV * 3.2 + S * r * (side ? 7 : 6)) * dt; swing = cl(swing + swingV * dt, -.6, .6); const sw = swing + Math.sin(t * 1.3) * .03;
    if (side) { const a = (.36 + fast * .24) * r, j = air * .5, step = (i, sg) => { const lift = Math.max(0, -C * sg); P[i].set(S * sg * a - sg * j * .8, 0, lift * .012 * r, 1, -lift * (.55 + fast * .75) * r - j * .7); }; step('s0', 1); step('s1', -1); reach('sa', -S * (.17 + fast * .2) * r + .1 + s.night * .16 + lift * 1.75 + j * .5 + Math.sin(t * 1.3) * .015, 1, 'sLamp', sw); }
    else { const pre = back ? 'b' : 'f', o1 = back ? 1 : -1, q = air * .55; [1, -1].forEach((sg, i) => { const l = Math.max(0, S * sg) * r + air * (i ? .7 : .3); P[pre + i].set(sg * S * .02 * r, 0, l * (.034 + fast * .025), 1 - l * .05); });
      const far = Math.sin(t * 1.3) * .012; reach(back ? 'bb' : 'fa', o1 * (.02 + far + q + lift * 1.95 + Math.max(0, S) * .06 * r), 1 - Math.max(0, -S) * .07 * r, pre + 'Lamp', sw); reach(back ? 'ba' : 'fb', -o1 * (.02 + far + q + Math.max(0, -S) * .1 * r + lift * .2), 1 - Math.max(0, S) * .09 * r); }
    blink -= dt; if (blink < 0) blink = 2 + Math.random() * 4; P.lids.show(blink < .12); P.slids.show(blink < .12);
    U.st.value = s.step; U.run.value = r;
    U.light.value.copy(T.sunLight.color).multiplyScalar(T.sunLight.intensity * .17).add(w2.copy(T.hemi.color).multiplyScalar(T.hemi.intensity * .19));
    c.tint.lerp(s.danger ? cold : warm, Math.min(1, dt * 3)); U.glow.value.copy(c.tint); U.gl.value = .3 + s.night * .75 + s.flare * .9 + Math.sin(t * 9) * .03;
    // the glow and the real light sit in the lantern, wherever it has swung to
    const n = P[side ? 'sLamp' : back ? 'bLamp' : 'fLamp'].node, drop = .102; c.g.position.copy(p); c.g.updateMatrixWorld(true); w.set(0, -drop, 0); n.localToWorld(w).sub(p); U.lamp.value.set(n.position.x, n.position.y - drop);
    halo.position.copy(w).add(w3.copy(cam.position).sub(p).sub(w).setLength(.9)); halo.scale.setScalar((.6 + s.night * 1.5 + s.flare * 2) * (s.danger ? 1.15 : 1)); halo.material.color.copy(c.tint).multiplyScalar(.12 + s.night * .13 + s.flare * .5); c.lamp = w;
  };
  return c;
};
const dot = T.dot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) { const v = Math.round(255 * Math.pow(1 - i / 10, 3)); g.addColorStop(i / 10, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
}
