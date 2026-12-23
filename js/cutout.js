// Thistlewake: picture characters. Cut-paper puppets: flat drawings, seen from the front, side or back, with parts that move.
{
const T = TW;
// where each part sits on her (r: left, bottom, right, top; 1 = her height, 0,0 = between her feet) and in the picture (uv)
T.visitorRig = {fBody:{r:[-0.2554,-0.0019,0.2569,1.0046],uv:[0.00156,0.00273,0.29078,0.99727]},sBody:{r:[-0.1281,0.1967,0.2187,1.0046],uv:[0.57009,0.19964,0.76602,0.99727]},bBody:{r:[-0.2423,0.1991,0.2409,1.0046],uv:[0.2939,0.20146,0.56696,0.99727]},fLiner:{r:[-0.0812,0.2385,0.0945,0.3015],uv:[0.89786,0.65178,0.99687,0.71376]},fLegA:{r:[-0.082,-0.0075,-0.0024,0.3204],uv:[0.84836,0.67366,0.89317,0.99727]},fLegB:{r:[0.0015,-0.009,0.0835,0.3102],uv:[0.84836,0.35278,0.89474,0.66819]},sLeg:{r:[-0.0737,0.0012,0.061,0.3173],uv:[0.76915,0.2361,0.84523,0.54786]},bLegA:{r:[-0.0838,0.0012,-0.0137,0.2424],uv:[0.84836,0.10939,0.88796,0.34731]},bLegB:{r:[0.0108,0.0012,0.0809,0.2424],uv:[0.89786,0.75934,0.93747,0.99727]},lantern:{r:[-0.2799,0.3007,-0.1884,0.5238],uv:[0.76915,0.01003,0.82074,0.23063]},sword:{r:[0.13,-0.0019,0.2569,0.4473],uv:[0.76915,0.55333,0.84106,0.99727]},lids:{r:[-0.0694,0.8296,0.0267,0.8651],uv:[0.89786,0.71923,0.95206,0.75387]}};
const FWD = 1, SIDE = 2, BACK = 3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const vs = `varying vec2 u,q; attribute vec2 fp; uniform float t,st,run,wv; uniform vec2 piv;
void main(){ u=uv; vec3 p=position; vec2 f=fp; q=f; float ax=abs(f.x);
  if(wv>.5){ float hem=smoothstep(.5,.17,f.y); float hb=smoothstep(.5,.62,f.y)*smoothstep(.97,.8,f.y); float br=sin(t*1.7)*(1.-run);
    p.y+=smoothstep(.35,.75,f.y)*br*.0035; p.x+=smoothstep(.72,.98,f.y)*sin(t*.8)*.006*(1.-run*.6);
    if(wv>1.5&&wv<2.5){ float tr=smoothstep(-.1,.16,f.x);
      p.x+=hem*(run*.022*tr+sin(st*2.-f.y*9.)*.010*run*(.4+tr)+sin(t*1.3)*.002);
      float h=smoothstep(.05,.15,f.x)*smoothstep(.44,.56,f.y)*smoothstep(1.,.8,f.y); p.x+=h*(run*.10*(1.-f.y)+sin(t*1.6+f.y*9.)*.004+run*sin(st*2.+f.y*10.)*.010); p.y+=h*run*(.018+.008*sin(st*2.));
      float a=exp(-pow((f.x-.045)/.05,2.))*smoothstep(.74,.44,f.y)*smoothstep(.35,.41,f.y); p.x-=a*sin(st)*.034*run;
    } else { float sw=wv<1.5?1.-smoothstep(.07,.12,f.x):1.; p.x+=hem*sw*(sin(st-f.y*6.)*.012*run+sin(t*1.2+f.x*8.)*.002)*(wv<1.5?smoothstep(.27,.2,ax)*.7+.3:1.);
      float h=hb*(wv>2.5?1.:smoothstep(.07,.16,ax)); p.x+=h*(sin(t*1.5+f.y*9.)*.004+run*sin(st-f.y*7.)*.011); p.y+=h*run*abs(sin(st))*.006; } }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const fs = `varying vec2 u,q; uniform sampler2D map; uniform vec3 light,glow; uniform vec2 lamp; uniform float gl,gls,dim;
void main(){ vec4 c=texture2D(map,u); if(c.a<.35)discard; vec2 e=q-lamp; float near=gls>.5?.6:exp(-dot(e,e)*9.); float glass=gls>.5?smoothstep(.058,.02,length((q-vec2(-.234,.383))*vec2(1.5,1.))):0.;
  gl_FragColor=vec4(c.rgb*dim*(light+glow*near*gl)+glow*glass*gl*.45*c.rgb,smoothstep(.35,.75,c.a));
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
  part(FWD, 'fl', 'fLiner', 0, .25); part(FWD, 'f0', 'fLegA', -.045, .28, { leg: 1 }); part(FWD, 'f1', 'fLegB', .043, .28, { leg: 1 }); part(FWD, 'fb', 'fBody', 0, 0, { warp: 1 }); part(FWD, 'lids', 'lids', 0, 0); part(FWD, 'fLamp', 'lantern', -.2345, .523);
  part(BACK, 'bSword', 'sword', -.216, .462, { px: .183, py: .444, flip: 1, size: 1.02 }); part(BACK, 'bLamp', 'lantern', .219, .442, { px: -.2345, py: .5, flip: 1 }); part(BACK, 'b0', 'bLegA', -.05, .22, { leg: 1 }); part(BACK, 'b1', 'bLegB', .046, .22, { leg: 1 }); part(BACK, 'bb', 'bBody', 0, 0, { warp: 1 });
  part(SIDE, 'sSword', 'sword', -.085, .452, { px: .183, py: .444 }); part(SIDE, 's1', 'sLeg', .018, .45, { leg: 1, knee: .19, dim: .72 }); part(SIDE, 's0', 'sLeg', .018, .45, { leg: 1, knee: .19 }); part(SIDE, 'sb', 'sBody', 0, 0, { warp: 1 }); part(SIDE, 'sLamp', 'lantern', .034, .408, { px: -.2345, py: .497 });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 4; c.g.add(halo);
  new THREE.TextureLoader().load(o.src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; U.map.value = shade.map = t; shade.needsUpdate = true; c.ready = true; }, undefined, () => { c.failed = true; });
  const warm = new THREE.Color('#ffc56a'), cold = new THREE.Color('#8fd8ff'), w = new THREE.Vector3(), w2 = new THREE.Color(), w3 = new THREE.Vector3(); c.tint = warm.clone();
  let turn = 1, flip = 1, goal = FWD, goalFlip = 1, idle = 9, run = 0, fast = 0, air = 0, swing = 0, swingV = 0, blink = 2;
  // p: feet, cam, dt, s: { face, speed, step, air, danger, night, flare, shown }
  c.live = (p, cam, dt, s) => {
    c.g.visible = c.ready && c.on && s.shown; if (!c.g.visible) return; dt = Math.min(dt, .05); const az = Math.atan2(cam.position.x - p.x, cam.position.z - p.z), rel = wrap(s.face - az), A = Math.abs(rel), S = Math.sin(s.step), C = Math.cos(s.step), t = U.t.value += dt, e = 1 - Math.exp(-dt * 10);
    run += (Math.min(1, s.speed / 5) - run) * e; fast += (cl((s.speed - 7) / 7, 0, 1) - fast) * e; air += ((s.air ? 1 : 0) - air) * e; idle = s.speed > .5 || s.air ? 0 : idle + dt; const r = run * (1 - air);
    // which drawing: the way she is walking, seen from the camera. After a pause she turns round to you
    const m = goal === SIDE ? .2 : 0; let v = idle > 2.4 && !s.danger ? FWD : A < .8 - m ? FWD : A > 2.34 + m ? BACK : SIDE, f = v === SIDE ? (rel > 0 ? -1 : 1) : 1; if (v !== goal || f !== goalFlip) { if (turn >= 1) turn = 0; else if (turn > .5) turn = 1 - turn; goal = v; goalFlip = f; }
    if (turn < 1) { turn = Math.min(1, turn + dt / .17); if (turn >= .5) { c.view = goal; flip = goalFlip; } } const thin = Math.max(.08, Math.abs(Math.cos(turn * Math.PI)));
    for (const k in views) for (const g of views[k]) { g.visible = +k === c.view; g.up.position.y = Math.abs(C) * (.012 + fast * .012) * r - .004 * r; }
    const side = c.view === SIDE, back = c.view === BACK, h = o.tall; see.position.y = cast.position.y = -.03; see.scale.set(h * flip * thin, h, 1); cast.scale.set(h * flip, h, 1);
    const lean = side ? (.035 * run + .1 * fast) * flip : S * .022 * r; see.rotation.set(0, az, 0, 'YXZ'); see.rotateZ(lean); const L = T.sunLight.position, G = T.sunLight.target.position; cast.rotation.set(0, Math.atan2(L.x - G.x, L.z - G.z), 0);
    // swinging things
    const pull = side ? r * .16 + fast * .2 : 0; swingV += ((pull - swing) * 38 - swingV * 3.2 + S * r * (side ? 7 : 6)) * dt; swing = cl(swing + swingV * dt, -.6, .6); const sw = swing + Math.sin(t * 1.3) * .03;
    if (side) { const a = (.36 + fast * .24) * r, j = air * .5, step = (i, sg) => { const lift = Math.max(0, -C * sg); P[i].set(S * sg * a - sg * j * .8, 0, lift * .012 * r, 1, lift * (.5 + fast * .5) * r + j * .7); }; step('s0', 1); step('s1', -1); const hx = -S * .034 * r; P.sLamp.set(sw, hx, 0); P.sSword.set(S * .2 * r + fast * .3, -hx * .6, r * .012); }
    else { const pre = back ? 'b' : 'f'; [1, -1].forEach((sg, i) => { const l = Math.max(0, S * sg) * r + air * (i ? .7 : .3); P[pre + i].set(sg * S * .03 * r, 0, l * (.038 + fast * .025), 1 - l * .05); }); P[pre + 'Lamp'].set(sw); if (back) P.bSword.set(Math.sin(s.step + 1) * .05 * r); }
    blink -= dt; if (blink < 0) blink = 2 + Math.random() * 4; P.lids.show(blink < .12);
    U.st.value = s.step; U.run.value = r;
    U.light.value.copy(T.sunLight.color).multiplyScalar(T.sunLight.intensity * .17).add(w2.copy(T.hemi.color).multiplyScalar(T.hemi.intensity * .19));
    c.tint.lerp(s.danger ? cold : warm, Math.min(1, dt * 3)); U.glow.value.copy(c.tint); U.gl.value = .3 + s.night * .75 + s.flare * 1.6 + Math.sin(t * 9) * .03;
    // the glow and the real light sit in the lantern, wherever it has swung to
    const n = P[side ? 'sLamp' : back ? 'bLamp' : 'fLamp'].node, drop = side || back ? .114 : .14; c.g.position.copy(p); c.g.updateMatrixWorld(true); w.set(0, -drop, 0); n.localToWorld(w).sub(p); U.lamp.value.set(n.position.x, n.position.y - drop);
    halo.position.copy(w).add(w3.copy(cam.position).sub(p).sub(w).setLength(.9)); halo.scale.setScalar((.6 + s.night * 1.5 + s.flare * 2) * (s.danger ? 1.15 : 1)); halo.material.color.copy(c.tint).multiplyScalar(.12 + s.night * .13 + s.flare * .5); c.lamp = w;
  };
  return c;
};
const dot = T.dot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) { const v = Math.round(255 * Math.pow(1 - i / 10, 3)); g.addColorStop(i / 10, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
}
