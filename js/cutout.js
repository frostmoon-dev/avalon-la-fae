// Thistlewake: picture characters. A flat PNG that stands in the 3D world and turns to face you.
{
const T = TW;
// o: src, tall (world units), foot (0..1 across), lamp [u, v] where the lantern glows
T.cutout = (scene, o) => {
  const c = { ready: false, on: true, flip: 1, g: new THREE.Group() }, U = { map: { value: null }, light: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color() }, lamp: { value: new THREE.Vector2(...o.lamp) }, asp: { value: .5 }, gl: { value: 0 }, fogC: { value: scene.fog.color }, sway: { value: 0 }, t: { value: 0 } };
  const vs = 'varying vec2 u;varying float f;uniform float sway,t;void main(){u=uv;vec3 p=position;float k=uv.y*uv.y;p.x+=k*(sway*.12+sin(t*1.6)*.008);vec4 v=modelViewMatrix*vec4(p,1.);f=smoothstep(180.,1150.,-v.z);gl_Position=projectionMatrix*v;}';
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, side: THREE.DoubleSide, transparent: true, fragmentShader: `varying vec2 u;varying float f;uniform sampler2D map;uniform vec3 light,glow,fogC;uniform vec2 lamp;uniform float asp,gl;
    void main(){ vec4 c=texture2D(map,u); if(c.a<.35)discard; vec2 q=(u-lamp)*vec2(asp,1.); float d=length(q); float near=exp(-d*d*9.); float glass=smoothstep(.055,.02,length(q*vec2(1.5,1.)));
      vec3 k=c.rgb*(light+glow*near*gl)+glow*glass*gl*.45*c.rgb; gl_FragColor=vec4(mix(k,fogC,f),smoothstep(.35,.75,c.a));
      #include <colorspace_fragment>
    }` });
  const geo = new THREE.PlaneGeometry(1, 1).translate(.5 - o.foot, .5, 0), m = new THREE.Mesh(geo, mat); m.renderOrder = 3;
  // her shadow is a second, unseen copy that always faces the sun, so it keeps her outline
  const sh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); sh.castShadow = true;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 4;
  c.g.add(m, sh, halo); c.g.visible = false; scene.add(c.g);
  new THREE.TextureLoader().load(o.src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const a = U.asp.value = t.image.width / t.image.height; U.map.value = t; sh.material.map = t; sh.material.alphaTest = .5; sh.material.needsUpdate = true; m.scale.set(o.tall * a, o.tall, 1); sh.scale.copy(m.scale); c.ready = true; }, undefined, () => { c.failed = true; });
  const warm = new THREE.Color('#ffc56a'), cold = new THREE.Color('#8fd8ff'), w = new THREE.Vector3(); c.tint = warm.clone();
  // p: feet, cam, dt, s: { side, speed, step, danger, night, flare, shown }
  c.live = (p, cam, dt, s) => {
    c.g.visible = c.ready && c.on && s.shown; if (!c.g.visible) return; const face = Math.atan2(cam.position.x - p.x, cam.position.z - p.z), run = Math.min(1, s.speed / 9);
    if (Math.abs(s.side) > .3) c.want = Math.sign(s.side); c.flip += ((c.want || 1) - c.flip) * Math.min(1, dt * 14); const fx = Math.abs(c.flip) < .12 ? .12 * Math.sign(c.flip || 1) : c.flip;
    c.g.position.copy(p); m.rotation.set(0, face, 0, 'YXZ'); m.rotateZ(Math.sin(s.step) * .055 * run - s.side * run * .05); m.position.y = Math.abs(Math.sin(s.step)) * .13 * run - .03; m.scale.x = o.tall * U.asp.value * fx; m.scale.y = o.tall * (1 + Math.sin(U.t.value * 2) * .004 + Math.abs(Math.sin(s.step)) * .015 * run);
    const L = T.sunLight.position, G = T.sunLight.target.position; sh.rotation.y = Math.atan2(L.x - G.x, L.z - G.z); sh.position.y = m.position.y; sh.scale.x = m.scale.x;
    U.t.value += dt; U.sway.value += (-s.side * run - U.sway.value) * Math.min(1, dt * 5);
    U.light.value.copy(T.sunLight.color).multiplyScalar(T.sunLight.intensity * .17).add(w2.copy(T.hemi.color).multiplyScalar(T.hemi.intensity * .19));
    c.tint.lerp(s.danger ? cold : warm, Math.min(1, dt * 3)); U.glow.value.copy(c.tint); const k = U.gl.value = .3 + s.night * .75 + s.flare * 1.6 + Math.sin(U.t.value * 9) * .03;
    const lx = (o.lamp[0] - o.foot) * m.scale.x, ly = o.lamp[1] * o.tall + m.position.y; w.set(Math.cos(face) * lx + Math.sin(face) * .12, ly, -Math.sin(face) * lx + Math.cos(face) * .12); halo.position.copy(w).add(w3.copy(cam.position).sub(c.g.position).sub(w).setLength(.9)); halo.scale.setScalar((.6 + s.night * 1.5 + s.flare * 2) * (s.danger ? 1.15 : 1)); halo.material.color.copy(c.tint).multiplyScalar(.12 + s.night * .13 + s.flare * .5); c.lamp = w;
  };
  const w2 = new THREE.Color(), w3 = new THREE.Vector3(); return c;
};
const dot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) { const v = Math.round(255 * Math.pow(1 - i / 10, 3)); g.addColorStop(i / 10, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; };
}
