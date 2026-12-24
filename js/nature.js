// Thistlewake: sky, sea, woods, grass and small animals.
{
const T = TW, { lerp, clamp, ss, noise, fbm, height } = T;
const U = T.sky = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, night: { value: 0 }, time: { value: 0 }, day: { value: 1 } };
const GLSL = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}';

const SKY = { skyMap: { value: null }, skyOn: { value: 0 }, nitMap: { value: null }, nitOn: { value: 0 } }, SEA = { seaMap: { value: null }, seaOn: { value: 0 } };
T.buildSky = scene => {
  T.picture('art/sky.jpg', t => { SKY.skyMap.value = t; SKY.skyOn.value = 1; T.skyReady = true; }, { colorSpace: THREE.NoColorSpace, wrapT: THREE.ClampToEdgeWrapping, minFilter: THREE.LinearFilter, generateMipmaps: false });
  T.picture('art/night.webp', t => { SKY.nitMap.value = t; SKY.nitOn.value = 1; T.nightReady = true; }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, ...SKY }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 top,hor,sunC,sun;uniform float night,time,skyOn,nitOn;uniform sampler2D skyMap,nitMap;' + GLSL + `
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.7));
    float s=max(dot(v,sun),0.); c+=sunC*(pow(s,9.)*.22*(1.-night)+smoothstep(.9992,.9996,s)*1.4*(1.-night));
    vec3 mo=normalize(vec3(-sun.x,max(-sun.y,.0)+.12,-sun.z*.6-.3)); float md=dot(v,mo); float disc=smoothstep(.9968,.9971,md); float bite=smoothstep(.9971,.9975,dot(v,normalize(mo+vec3(.034,.022,0.))));
    c+=vec3(.9,.95,1.)*disc*(1.-bite)*night+vec3(.35,.45,.7)*pow(max(md,0.),90.)*.45*night;
    vec2 q=v.xz/(y+.25)*26.; vec2 g=floor(q); float st=h2(g); vec2 o=fract(q)-.5-(vec2(h2(g+3.),h2(g+9.))-.5)*.6; c+=vec3(.95,.93,1.)*step(.86,st)*smoothstep(.09,.0,length(o))*night*(.6+.4*sin(time*2.+st*90.))*smoothstep(.02,.2,y);
    float dr=night*nitOn, el0=asin(clamp(v.y,0.,1.));
    if(skyOn<.5){ vec2 p=v.xz/(y+.16); float n=fb(p*1.5+vec2(time*.012,time*.004)); float n2=fb(p*3.1-vec2(time*.02,time*.006)+n*2.); float cl=smoothstep(.3,.62,n*.72+n2*.28)*smoothstep(-.02,.2,y); float thick=smoothstep(.42,.75,n*.6+n2*.4); vec3 lit=mix(hor*1.02+sunC*.05,top*1.5+.03,night); lit=mix(lit,top*.62+hor*.06,thick*(.85-.25*night)); lit+=sunC*pow(s,5.)*.28*(1.-thick)*(1.-night)+vec3(.35,.42,.62)*pow(max(md,0.),26.)*.35*night*(1.-thick*.6); c=mix(c,lit,cl*(.93-.38*night)); }
    else { float el=asin(clamp(v.y,0.,1.)); float g=texture2D(skyMap,vec2(atan(v.x,v.z)/3.14159265+time*.0011,el/1.28)).r; g=mix(g,.17,smoothstep(.85,1.25,el));
      vec3 k=mix(mix(top*.45,hor*.16,.35),hor*1.02+sunC*.06,pow(smoothstep(.02,1.,g),mix(1.55,1.,smoothstep(.0,.25,hor.b)))); k+=sunC*pow(s,4.)*g*.55*(1.-night); vec3 nk=mix(top*.75,hor*1.5,smoothstep(.12,.95,g))+vec3(.42,.5,.7)*pow(max(md,0.),18.)*g*.8; k=mix(k,nk,night);
      float cov=mix(.98,smoothstep(.05,.36,g)*.94,night)*(1.-.92*smoothstep(.9950,.9968,md)*night)*smoothstep(-.01,.13,y); c=mix(c,k,cov); }
    if(dr>.01){ // the painted night: it goes round the sky four times, each copy melting into the next
      float s0=fract(atan(v.x,v.z)/1.5707963+time*.0009), y0=.04+el0/1.32; vec3 p=mix(texture2D(nitMap,vec2(.14+s0*.86,y0)).rgb,texture2D(nitMap,vec2(.14+(s0-1.)*.86,y0)).rgb,smoothstep(.84,1.,s0)); float br=min(p.r,min(p.g,p.b)), tw=smoothstep(.45,.8,br); p*=1.+tw*(.8*sin(time*2.3+floor(v.x*60.)*7.+floor(v.z*60.)*13.)+.5); p=p*1.5+vec3(.42,.5,.7)*pow(max(md,0.),24.)*.25;
      p=mix(mix(top,hor,.4)*.8,p,smoothstep(1.32,1.,el0)); p+=vec3(.9,.95,1.)*disc*(1.-bite); c=mix(c,p,dr*smoothstep(.0,.2,y)); }
    float au=smoothstep(.05,.35,-v.z)*smoothstep(.06,.25,y)*smoothstep(.75,.3,y); float w=fb(vec2(v.x*5.+time*.03,time*.02)); c+=mix(vec3(.2,.75,.62),vec3(.7,.3,.65),y*1.7)*au*pow(w,2.)*.8*night*(1.-.75*nitOn)*(.6+.4*sin(v.x*40.+w*18.));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s);
  T.sunLight = new THREE.DirectionalLight('#fff', 3); const sh = T.sunLight.shadow; T.sunLight.castShadow = true; sh.mapSize.set(2048, 2048); Object.assign(sh.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 420 }); sh.bias = -.0006; sh.normalBias = .35; scene.add(T.sunLight, T.sunLight.target);
  T.hemi = new THREE.HemisphereLight('#fff', '#6a6048', 1.5); scene.add(T.hemi); scene.fog = new THREE.Fog('#fff', 60, 820);
};
const KEY = [[0,'#080a18','#1d2438','#8498d4',.75,.62],[5,'#0c1020','#2b3247','#8498d4',.75,.68],[6.6,'#3c4259','#b48480','#e8a288',1.7,1.2],[9,'#596878','#adb6b3','#eee6d6',2.5,1.7],[15.5,'#556070','#b0aea6','#eedfc4',2.5,1.65],[18.4,'#3a2b46','#b1503f','#ff7d50',2.3,1.15],[20.2,'#17132a','#4a2f49','#a088c8',.85,.82],[21.6,'#0a0d1c','#20273d','#8498d4',.75,.62],[24,'#080a18','#1d2438','#8498d4',.75,.62]].map(k => [k[0], ...k.slice(1, 4).map(c => new THREE.Color(c)), k[4], k[5]]);
T.setHour = (h, scene, focus) => {
  let i = 1; while (KEY[i][0] < h) i++; const a = KEY[i - 1], b = KEY[i], t = (h - a[0]) / (b[0] - a[0]);
  U.top.value.lerpColors(a[1], b[1], t); U.hor.value.lerpColors(a[2], b[2], t); U.sunC.value.lerpColors(a[3], b[3], t);
  const an = (h - 6) / 12 * Math.PI; U.sun.value.set(Math.cos(an), Math.sin(an) * .85, .42).normalize();
  const night = U.night.value = clamp(ss(19.2, 21, h) + ss(5.9, 4.8, h), 0, 1); U.day.value = lerp(1, .3, night);
  const L = T.sunLight, d = U.sun.value.clone(); if (d.y < .08) { if (night > .5) d.set(-d.x, Math.max(-d.y, .35), -.4); else d.y = .08; d.normalize(); }
  // snap the shadow camera so edges do not crawl
  const fx = Math.round(focus.x / 3) * 3, fz = Math.round(focus.z / 3) * 3; L.target.position.set(fx, focus.y, fz); L.position.copy(L.target.position).addScaledVector(d, 210);
  L.color.copy(U.sunC.value); L.intensity = lerp(a[4], b[4], t); T.hemi.color.copy(U.top.value).lerp(U.hor.value, .6).lerp(new THREE.Color('#fff'), .3); T.hemi.intensity = lerp(a[5], b[5], t) * 1.1;
  scene.fog.color.copy(U.hor.value); T.matGlow && T.matGlow.color.setScalar(lerp(.42, 1.25, ss(.1, .8, night)));
};

T.buildWater = scene => {
  const data = new Uint8Array(T.NX * T.NZ); for (let i = 0; i < data.length; i++) data[i] = clamp((T.H[i] + 14) / 20, 0, 1) * 255;
  const tex = new THREE.DataTexture(data, T.NX, T.NZ, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const make = lake => new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, ...SEA, map: { value: tex }, lake: { value: lake } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 w;uniform sampler2D map;uniform vec3 top,hor,sunC,sun;uniform float time,day,night,lake,seaOn;uniform sampler2D seaMap;' + GLSL + `
  void main(){ vec2 uv=vec2((w.x+760.)/1525.,(w.z+1160.)/2325.); float h=texture2D(map,uv).r*20.-14.; float dep=lake>0.?4.:clamp(-h,0.,14.);
    vec2 p=w.xz; float t=time; float dist=length(cameraPosition-w); float e=.6; float far=exp(-dist*.006);
    float a=vn(p*.16+t*vec2(.35,.2))+.5*vn(p*.42-t*vec2(.3,.42)); float ax=vn((p+vec2(e,0))*.16+t*vec2(.35,.2))+.5*vn((p+vec2(e,0))*.42-t*vec2(.3,.42)); float az=vn((p+vec2(0,e))*.16+t*vec2(.35,.2))+.5*vn((p+vec2(0,e))*.42-t*vec2(.3,.42));
    vec3 n=normalize(vec3((a-ax)*1.1*far,1.,(a-az)*1.1*far)); vec3 v=normalize(cameraPosition-w); float f=pow(1.-max(dot(n,v),0.),4.);
    vec3 c=mix(vec3(.13,.47,.43),vec3(.018,.12,.2),smoothstep(0.,9.,dep)); c*=day; c=mix(c,mix(hor,top,.35),clamp(f*.85+.08,0.,.9));
    if(seaOn>.5){ // drawn waves: the picture rolls towards the shore and rocks, and a slower copy keeps it from repeating
      vec2 s=p/mix(30.,22.,lake), sw=vec2(sin(p.y*.09+t*.9),sin(p.x*.07+t*.7))*.022; float rise=.5+.5*sin(p.y*.11+t*.8+vn(p*.05)*5.);
      vec3 w1=texture2D(seaMap,s+sw+vec2(t*.004,t*.016)).rgb, w2=texture2D(seaMap,mat2(.83,.55,-.55,.83)*s*.43+sw*.6-vec2(t*.003,-t*.006)).rgb; vec3 w=mix(w1,w2,mix(.25,.85,smoothstep(40.,260.,dist))*.8+.15*rise);
      w*=vec3(1.,1.06,1.05)*(1.15+.5*rise)*day; w=mix(w,vec3(dot(w,vec3(.3,.5,.2)))*vec3(.3,.36,.31),lake); vec3 sh=mix(mix(vec3(.16,.42,.38),vec3(.06,.1,.085),lake)*day,w,smoothstep(.3,mix(5.,2.2,lake),dep)); c=mix(c,mix(sh,mix(hor,top,.35),clamp(f*.42,0.,.6)),mix(.82,.9,lake)*exp(-dist*.0016)); }
    float sp=pow(max(dot(reflect(-v,n),sun),0.),90.); c+=sunC*sp*.8*(1.-night);
    if(lake<.5){ float band=sin(dep*3.2+t*1.1+vn(p*.12)*7.); float fo=smoothstep(.55,.95,band)*smoothstep(2.6,.1,dep)*smoothstep(.3,.6,vn(p*.5+t*.2))+smoothstep(.35,.0,dep); c=mix(c,vec3(.95,.98,.96)*(.35+.65*day),clamp(fo,0.,1.)*.8);}
    float fg=smoothstep(60.,820.,dist); c=mix(c,hor,fg); gl_FragColor=vec4(c,mix(.72,.97,smoothstep(0.,4.,dep)));
    #include <colorspace_fragment>
  }` });
  T.picture('art/sea.webp', t => { SEA.seaMap.value = t; SEA.seaOn.value = 1; T.seaReady = true; });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), make(0)); sea.renderOrder = 1; scene.add(sea);
  for (const l of T.lakes) { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r * 1.2, 40).rotateX(-Math.PI / 2), make(1)); m.position.set(l.x, l.y, l.z); m.renderOrder = 1; scene.add(m); }
};
T.waterAt = (x, z) => { for (const l of T.lakes) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.2) return l.y; return 0; };

// ---- woods
const rnd = T.rng(777), ico = (r, x, y, z, sy = 1) => new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), cyl = (a, b, h, n, y = 0) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2 + y, 0);
const bundle = parts => { const k = new T.Kit(); for (const [g, c] of parts) k.add(g, c, 0, 0, 0); return k.geom(k.a); };
T.buildWoods = scene => {
  const kinds = {
    pine: bundle([[cyl(.25, .45, 3, 5), '#5a4740'], [cyl(0, 2.5, 4, 7, 2), '#27423f'], [cyl(0, 2, 3.6, 7, 4.4), '#2c4d47'], [cyl(0, 1.4, 3.4, 7, 6.7), '#345951']]),
    oak: bundle([[cyl(.35, .6, 4, 6), '#64503f'], [ico(2.4, 0, 5.6, 0, .85), '#475c38'], [ico(1.7, 1.6, 4.8, .6), '#55673c'], [ico(1.6, -1.4, 5, -.8), '#3b5233']]),
    birch: bundle([[cyl(.16, .24, 5.6, 5), '#bdb6b0'], [ico(1.4, 0, 6, 0, 1.5), '#8a7040'], [ico(1, .7, 4.6, .3, 1.2), '#9a7f4a']]),
    bare: bundle([[cyl(.16, .42, 4.6, 5), '#2f2a30'], [cyl(.05, .17, 3.2, 4).rotateZ(.7).translate(0, 3.6, 0), '#2f2a30'], [cyl(.05, .15, 3, 4).rotateZ(-.8).translate(0, 3.1, 0), '#2a262c'], [cyl(.04, .16, 3.4, 4).rotateX(.55).translate(0, 4, 0), '#2f2a30'], [cyl(.04, .13, 2.6, 4).rotateX(-.75).translate(0, 3.9, 0), '#2a262c'], [cyl(.02, .07, 1.8, 3).rotateZ(-.2).translate(-1.7, 5.3, 0), '#2f2a30'], [cyl(.02, .07, 1.7, 3).rotateZ(.35).translate(1.6, 4.7, 0), '#2f2a30'], [cyl(.02, .06, 1.6, 3).rotateZ(1.25).translate(-1.2, 5, 0), '#2a262c']]),
    rowan: bundle([[cyl(.2, .32, 3, 5), '#6b544a'], [ico(1.8, 0, 4.3, 0, .9), '#7d2f2c'], [ico(1.2, 1, 3.7, .5), '#93402f']]),
    gorse: bundle([[ico(.9, 0, .4, 0, .8), '#3a4c34'], [ico(.55, .5, .8, .2, .7), '#b0913d'], [ico(.5, -.45, .75, -.2, .7), '#bb9c48']]),
    rock: bundle([[new THREE.DodecahedronGeometry(1, 0).scale(1.2, .75, .9), '#8a8592']]),
    thistle: bundle([[cyl(.03, .05, 1.1, 4), '#5f8054'], [cyl(.16, .1, .2, 6, 1.05), '#5f8054'], [cyl(.24, .12, .24, 7, 1.22), '#a64f9f'], [cyl(.02, .03, .8, 4).rotateZ(.35), '#5f8054'], [cyl(.17, .09, .2, 6).translate(-.27, .74, 0), '#b768ae'], [new THREE.ConeGeometry(.35, .5, 4).translate(0, .22, 0), '#6d8f5c']])
  };
  const cells = {}, add = (kind, x, z, s, y = height(x, z)) => { const k = kind + '|' + Math.floor(x / 190) + '|' + Math.floor(z / 190); (cells[k] ||= []).push([x, y, z, s]); };
  const keep = T.places.map(p => [p.fx ?? p.x, p.fz ?? p.z, p.id === 'edinburgh' ? 0 : p.id === 'eryri' ? 14 : p.id === 'sherwood' ? 16 : p.flat * .93]);
  for (let gz = -1130; gz < 1130; gz += 10.5) for (let gx = -640; gx < 640; gx += 10.5) {
    const x = gx + rnd() * 9, z = gz + rnd() * 9, h = height(x, z); if (h < 2.2) { rnd(); continue; }
    const [a, b] = T.grad(x, z), s = Math.hypot(a, b), r = rnd(), road = T.RD[T.cellAt(x, z)]; if (road < 5) continue;
    if (Math.hypot((x + 125) * .62, z + 235) < 62 || Math.hypot(x - 28, z - 688) < 22 || Math.hypot(x - 150, z - 702) < 32 || Math.hypot(x - 238, z - 22) < 30 || Math.abs(z + 76) < 9 && x > -115 && x < 120 || T.lakes.some(l => Math.hypot(x - l.x, z - l.z) < l.r * 1.4)) continue;
    if (keep.some(k => Math.hypot(x - k[0], z - k[1]) < k[2])) { if (r < .1) add('thistle', x, z, .8 + rnd() * .5); continue; }
    const wood = fbm(x / 110 + 60, z / 110 + 60), north = z < 40 + (noise(x / 40, z / 40) - .5) * 160;
    if (s > .85 || h > 74) { if (r < .3) add('rock', x, z, .7 + rnd() * 2.2, h - .2); continue; }
    if (r < (wood - .43) * 4.2) { const q = rnd(), kind = north ? q < .72 ? 'pine' : q < .88 ? 'birch' : 'rowan' : q < .74 ? 'oak' : q < .9 ? 'birch' : 'rowan', sc = .8 + rnd() * .75; add(kind === 'birch' || (kind === 'oak' && (x * 7.3 + z * 3.1) % 5 < 1) ? 'bare' : kind, x, z, sc, h - .2); T.solidRound(x, z, .5 * sc, h + 5); }
    else if (r > .93) add('rock', x, z, .3 + rnd() * .9, h - .1); else if (r > .8) add('gorse', x, z, .7 + rnd() * .7); else if (r > .52) for (let i = 0; i < 3; i++) { const u = x + rnd() * 4, v = z + rnd() * 4; add('thistle', u, v, .7 + rnd() * .6); }
  }
  { const u = []; T.flat(kinds.rock, u, 3.2); kinds.rock.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); T.wood = [];
  for (const k in cells) {
    const kind = k.split('|')[0], L = cells[k], m = new THREE.InstancedMesh(kinds[kind], kind === 'rock' ? T.surface('rock') : mat, L.length), tree = !['gorse', 'rock', 'thistle'].includes(kind);
    L.forEach(([x, y, z, s], i) => { e.set((rnd() - .5) * .12, rnd() * 6.28, (rnd() - .5) * .12); M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e), new THREE.Vector3(s, s * (.88 + rnd() * .3), s)); m.setMatrixAt(i, M); m.setColorAt(i, c.setHSL(.1 + rnd() * .1, .15, .82 + rnd() * .18)); });
    m.computeBoundingSphere(); m.castShadow = tree || kind === 'rock'; m.receiveShadow = true; m.userData.kind = kind; m.userData.far = tree ? 820 : kind === 'rock' ? 420 : kind === 'gorse' ? 300 : 170; scene.add(m); T.wood.push(m);
  }
  T.drawTrees(scene, cells);
};

// ---- grass that follows the visitor
const GN = 5200, GR = 46;
T.buildGrass = scene => {
  const v = [], tip = []; for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4, x = Math.cos(a), z = Math.sin(a), o = .16; v.push(o * x - .06 * z, 0, o * z + .06 * x, o * x + .06 * z, 0, o * z - .06 * x, (o + .2) * x, .62 + .2 * (i % 2), (o + .2) * z); tip.push(0, 0, 1); }
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = GN; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
  const off = T.gOff = new THREE.InstancedBufferAttribute(new Float32Array(GN * 4), 4), col = T.gCol = new THREE.InstancedBufferAttribute(new Float32Array(GN * 3), 3); g.setAttribute('off', off); g.setAttribute('gc', col);
  T.gSeed = Array.from({ length: GN }, () => [rnd() * GR * 2, rnd() * GR * 2, .6 + rnd() * .8, Math.random()]); for (let i = 0; i < GN; i++) off.array[i * 4] = 1e6;
  const m = T.grass = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, me: { value: new THREE.Vector3() }, li: { value: 1 } }, vertexShader: `attribute float tip;attribute vec4 off;attribute vec3 gc;varying vec3 c;varying float f;uniform float time;uniform vec3 me;
    void main(){ vec3 p=position; float a=off.w*31.; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; vec3 w=off.xyz; float d=distance(w.xz,me.xz); p*=off.w*smoothstep(46.,34.,d); float g=sin(time*1.7+w.x*.12+w.z*.09)+.5*sin(time*3.1+w.x*.4); p.x+=tip*(g*.11+.1); vec2 aw=w.xz-me.xz; p.xz+=tip*normalize(aw+.001)*smoothstep(1.6,.3,d)*.5; c=gc*(tip*.55+.78); vec4 q=viewMatrix*vec4(w+p,1.); f=smoothstep(60.,820.,-q.z); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `varying vec3 c;varying float f;uniform vec3 hor,sunC,top;uniform float li;void main(){gl_FragColor=vec4(mix(c*(sunC*li*.23+mix(top,hor,.6)*li*.12+.1*li),hor,f),1.);
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; scene.add(m); buildPlants(scene, off, col);
};
// drawn plants: upright pictures that turn to the camera, bend in the wind and catch the visitor's lantern
// order in the picture: tall grass, dead grass, thistle, fern, pale flowers, bramble
const WIDE = [.585, 1.134, .508, .711, .585, .917], TALL = [1.3, .62, 1.5, 1.05, .85, .85];
const buildPlants = (scene, off, col) => {
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = GN; g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('off', off); g.setAttribute('gc', col); g.setAttribute('kd', T.gKind = new THREE.InstancedBufferAttribute(new Float32Array(GN), 1));
  const lamp = { lp: T.lampU.lp, lc: T.lampU.lc }, m = T.plants = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...lamp, me: T.grass.material.uniforms.me, li: T.grass.material.uniforms.li, pic: { value: null }, wide: { value: WIDE }, tall: { value: TALL } }, vertexShader: `attribute vec4 off;attribute vec3 gc;attribute float kd;varying vec2 u;varying vec3 tint,w;varying float f,cut;uniform float time,wide[6],tall[6];uniform vec3 me;
    void main(){ int k=int(kd+.5); w=off.xyz; float d=distance(w.xz,me.xz), flip=fract(off.w*37.)<.5?-1.:1.; vec2 to=cameraPosition.xz-w.xz; float cd=length(to); vec2 r=vec2(to.y,-to.x)/max(cd,.01); float s=off.w*tall[k]*smoothstep(46.,36.,d)*smoothstep(1.4,3.2,cd), y=position.y, t=y*y;
      vec3 p=vec3(r.x,0.,r.y)*position.x*wide[k]*s; p.y=y*s-.04; float gust=sin(time*1.5+w.x*.12+w.z*.09)+.5*sin(time*2.9+w.x*.5); p.x+=t*s*(gust*.07+.05); vec2 aw=w.xz-me.xz; p.xz+=t*normalize(aw+.001)*smoothstep(1.5,.3,d)*.55*s; p.y-=t*smoothstep(1.3,.2,d)*.3*s;
      u=vec2((kd+.5+position.x*flip*.96)/6.,y*.985); tint=mix(vec3(1.),clamp(gc/vec3(.15,.17,.09),.45,1.7),kd>3.5?.12:.5)*(.62+.38*y); w+=p; vec4 q=viewMatrix*vec4(w,1.); f=smoothstep(60.,820.,-q.z); cut=mix(.42,.16,smoothstep(8.,44.,cd)); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `varying vec2 u;varying vec3 tint,w;varying float f,cut;uniform sampler2D pic;uniform vec3 hor,sunC,top,lp,lc;uniform float li;void main(){vec4 c=texture2D(pic,u);if(c.a<cut)discard;float d=distance(w,lp);vec3 e=c.rgb*tint*(sunC*li*.17+mix(top,hor,.6)*li*.11+.07*li)+c.rgb*lc*.055/(1.+d*d*.16)*smoothstep(26.,8.,d);gl_FragColor=vec4(mix(e,hor,f),1.);
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.visible = false; scene.add(m);
  T.picture('art/plants.png', t => { m.material.uniforms.pic.value = t; m.visible = true; T.grass.visible = false; for (const w of T.wood) if (w.userData.kind === 'thistle') w.userData.far = -1e9; T.plantsReady = true; }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
};
const kindAt = (x, z, r) => { if (r < .025) return 5; if (r < .055) return 2; if (r > .55 && noise(x / 15 + 9, z / 15 + 4) > .7) return 4; if (r > .72 && fbm(x / 110 + 60, z / 110 + 60) > .47) return 3; return r < .4 ? 1 : 0; };
T.moveGrass = p => {
  const o = T.gOff.array, c = T.gCol.array, S = GR * 2; let ch = false;
  for (let i = 0; i < GN; i++) { const s = T.gSeed[i], x = Math.floor((p.x - GR - s[0]) / S + 1) * S + s[0], z = Math.floor((p.z - GR - s[1]) / S + 1) * S + s[1];
    if (Math.abs(o[i * 4] - x) < .01 && Math.abs(o[i * 4 + 2] - z) < .01) continue; ch = true;
    const k = T.cellAt(x, z), h = height(x, z), bad = h < 2.4 || T.RD[k] < 4 || h > 66 || T.MX[k * 4 + 3] > .35 || T.MX[k * 4] > .4 || T.C[k * 3 + 2] > .62 || T.lakes.some(l => Math.hypot(x - l.x, z - l.z) < l.r * 1.3); o[i * 4] = x; o[i * 4 + 1] = h - .05; o[i * 4 + 2] = z; o[i * 4 + 3] = bad ? 0 : s[2]; c[i * 3] = T.C[k * 3] * 1.12; c[i * 3 + 1] = T.C[k * 3 + 1] * 1.12; c[i * 3 + 2] = T.C[k * 3 + 2]; T.gKind.array[i] = kindAt(x, z, s[3]); }
  if (ch) T.gOff.needsUpdate = T.gCol.needsUpdate = T.gKind.needsUpdate = true; T.grass.material.uniforms.me.value.copy(p); T.grass.material.uniforms.li.value = T.sunLight.intensity;
};

// ---- low mist: thick at dawn and dusk, thin by day
const MN = 34, MR = 62;
T.buildMist = scene => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = 20 + Math.random() * 88, b = 26 + Math.random() * 16, r = 8 + Math.random() * 15, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); }
  const map = new THREE.CanvasTexture(c), g = new THREE.PlaneGeometry(1, 1, 12, 1);
  // each wisp is bent into an arc around the viewer, so it never slices through the flat trees
  T.mist = Array.from({ length: MN }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: map }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, tint: { value: new THREE.Color() }, a: { value: 0 }, size: { value: new THREE.Vector2(32, 8) } },
    vertexShader: 'uniform vec4 box;uniform vec2 size;varying vec2 u;void main(){u=mix(box.xy,box.zw,uv);vec3 o=modelMatrix[3].xyz;vec2 d=o.xz-cameraPosition.xz;float r=max(length(d),4.),k=clamp(position.x*size.x/r,-1.5,1.5),c=cos(k),s=sin(k);vec2 q=vec2(d.x*c-d.y*s,d.x*s+d.y*c);gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition.x+q.x,o.y+position.y*size.y,cameraPosition.z+q.y,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform vec3 tint;uniform float a;varying vec2 u;void main(){vec4 c=texture2D(map,u);gl_FragColor=vec4(tint,c.a*a);\n#include <colorspace_fragment>\n}' })); m.userData = [Math.random() * MR * 2, Math.random() * MR * 2, .7 + Math.random() * .8, Math.random() * 6]; m.renderOrder = 2; m.frustumCulled = false; scene.add(m); return m; });
  // the drawn wisps: six shapes in one picture
  T.picture('art/mist.webp', t => { const maps = [[.00781, .67453, .47168, .98113], [.47949, .67453, .94824, .98113], [.00781, .34906, .47168, .65566], [.47949, .34906, .94824, .65566], [.00781, .02358, .47168, .33019], [.47949, .02358, .94824, .33019]]; T.mist.forEach((m, i) => { const u = m.material.uniforms, r = maps[i % 6]; u.map.value = t; u.box.value.set(...(i % 12 > 5 ? [r[2], r[1], r[0], r[3]] : r)); }); T.mistReady = true; }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
};
const GREY = new THREE.Color();
T.liveMist = (t, h, me, cam) => {
  const k = .2 + .8 * Math.max(U.night.value * .75, ss(8.6, 6.4, h) * ss(4.6, 6, h), ss(17, 19, h) * ss(22, 20, h)), S = MR * 2;
  for (const m of T.mist) { const [a, b, s, q] = m.userData, u = a + t * .7 * s, x = Math.floor((me.x - MR - u) / S + 1) * S + u, z = Math.floor((me.z - MR - b) / S + 1) * S + b, y = Math.max(height(x, z), 0), d = Math.hypot(x - me.x, z - me.z), e = Math.hypot(x - cam.x, z - cam.z);
    m.position.set(x, y + 3.1 * s, z); const v = m.material.uniforms; v.size.value.set((T.mistReady ? 36 : 32) * s, (T.mistReady ? 10.5 + Math.sin(t * .23 + q) : 8.4) * s); v.tint.value.copy(U.hor.value).lerp(U.top.value, .15); { const c = v.tint.value, g = c.r * .3 + c.g * .5 + c.b * .2; c.lerp(GREY.setRGB(g, g, g * 1.05), .55); } v.a.value = k * (T.mistReady ? .7 : .62) * ss(MR, MR * .6, d) * ss(5, 16, e) * (.8 + .2 * Math.sin(t * .3 + q)) * (Math.abs(y - me.y) < 25 ? 1 : 0); m.visible = v.a.value > .01; }
};

// ---- gulls, hares, night motes, and whatever is in the loch
T.buildAnimals = scene => {
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0,0,-.35, 0,0,.3, 1.5,.1,.15, 0,0,-.35, 0,0,.3, -1.5,.1,.15, -.1,0,.3, .1,0,.3, 0,0,1.1, -.1,0,-.35, .1,0,-.35, 0,0,-.8], 3)); wing.computeVertexNormals();
  const gm = new THREE.MeshLambertMaterial({ color: '#f4f4f2', side: THREE.DoubleSide, emissive: '#555a60' }); T.gulls = [];
  for (const [x, z, y, n] of [[545, 740, 48, 9], [345, 660, 42, 6], [-95, -925, 40, 10], [-440, 940, 40, 7], [250, 30, 40, 6]]) for (let i = 0; i < n; i++) { const m = new THREE.Mesh(wing.clone(), gm); m.userData = { x, z, y: y + rnd() * 16, r: 22 + rnd() * 34, a: rnd() * 6.28, s: .16 + rnd() * .12, p: rnd() * 6 }; scene.add(m); T.gulls.push(m); }
  T.hares = []; for (let i = 0; i < 46; i++) { let x, z, n = 0; do { x = -380 + rnd() * 800; z = -700 + rnd() * 1500; } while ((height(x, z) < 3 || height(x, z) > 60 || T.blocked(x, height(x, z) + .5, z)) && n++ < 60); const k = new T.Kit(), c = z < -200 ? '#eceae6' : '#a5805f'; k.blob(.42, c, 0, .42, 0, { sz: 1.45 }).blob(.24, c, 0, .75, .55).box(.09, .5, .06, c, -.09, .9, .5, { rx: -.25 }).box(.09, .5, .06, c, .1, .9, .5, { rx: -.4 }).blob(.13, '#fff', 0, .5, -.6); const m = new THREE.Mesh(k.geom(k.a), T.matStone); m.castShadow = true; m.position.set(x, height(x, z), z); m.rotation.y = rnd() * 6; m.userData = { t: 0, run: 0, w: rnd() * 5 }; scene.add(m); T.hares.push(m); }
  const n = 130, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = rnd() * 80; p[i * 3 + 1] = .6 + rnd() * 5; p[i * 3 + 2] = rnd() * 80; s[i] = rnd(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  T.motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, me: { value: new THREE.Vector3() } }, vertexShader: 'attribute float s;uniform float time,night;uniform vec3 me;varying float a;varying float q;void main(){vec3 p=position;p.x+=sin(time*.5+s*40.)*3.;p.z+=cos(time*.4+s*70.)*3.;p.xz=mod(p.xz-me.xz,80.)-40.+me.xz;p.y=me.y+p.y+sin(time+s*20.)*.5-1.;vec4 v=viewMatrix*vec4(p,1.);a=night*(.5+.5*sin(time*2.+s*60.))*smoothstep(40.,28.,distance(p.xz,me.xz));q=s;gl_PointSize=a*min(150./max(-v.z,1.),13.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;varying float q;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.55,1.,.8),vec3(1.,.7,.9),step(.6,q))*smoothstep(.5,0.,d)*a,1.);}' })); T.motes.frustumCulled = false; scene.add(T.motes);
  T.humps = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.6 - i * .45, .85 - i * .15, 7, 14, Math.PI), new THREE.MeshLambertMaterial({ color: '#3f5b5c', flatShading: true })); m.castShadow = true; scene.add(m); return m; });
};
T.liveAnimals = (t, dt, me) => {
  for (const m of T.gulls) { const u = m.userData, a = u.a + t * u.s; m.position.set(u.x + Math.cos(a) * u.r, u.y + Math.sin(t * .5 + u.p) * 3, u.z + Math.sin(a) * u.r); m.rotation.set(0, -a, -.35); const f = Math.sin(t * 6 + u.p) * (Math.sin(t * .7 + u.p) > 0 ? .7 : .1), w = m.geometry.attributes.position; w.setY(2, f); w.setY(5, f); w.needsUpdate = true; }
  for (const m of T.hares) { const u = m.userData, p = m.position, d = Math.hypot(p.x - me.x, p.z - me.z); if (d > 160) continue; if (d < 13 && u.run <= 0) { u.run = 2 + Math.random() * 2; m.rotation.y = Math.atan2(p.x - me.x, p.z - me.z) + (Math.random() - .5); }
    if (u.run > 0) { u.run -= dt; const nx = p.x + Math.sin(m.rotation.y) * 13 * dt, nz = p.z + Math.cos(m.rotation.y) * 13 * dt; if (height(nx, nz) < 2 || T.blocked(nx, height(nx, nz) + .5, nz)) m.rotation.y += 1.8; else { p.x = nx; p.z = nz; } p.y = height(p.x, p.z) + Math.abs(Math.sin(t * 11)) * .8; } else { p.y = height(p.x, p.z); if ((u.w -= dt) < 0) { u.w = 2 + Math.random() * 5; m.rotation.y += Math.random() - .5; } } }
  T.motes.material.uniforms.me.value.copy(me);
  const l = T.lakes[1], a = t * .07; T.humps.forEach((m, i) => { const b = a - i * .16; m.position.set(l.x + Math.cos(b) * 23, l.y - .9 + Math.sin(t * .9 - i * .9) * .75, l.z + Math.sin(b) * 23); m.rotation.y = -b + Math.PI / 2; });
};
}
