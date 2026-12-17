// DNA 3D da seção Sobre. Gera assets/dna.js com esbuild (ver README).
// Estrutura de vidro transparente (faixas e hastes com bordas iluminadas e reflexo furta-cor)
// envolta por poeira de luz laranja e feixes de luz suaves. Sem fundo próprio.
// Gira conforme a rolagem da seção Sobre, do início do manifesto até a assinatura.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, BufferGeometry, Float32BufferAttribute,
  CylinderGeometry, SphereGeometry, PlaneGeometry, Vector3, Quaternion, Matrix4, ShaderMaterial,
  AdditiveBlending, NormalBlending, DoubleSide, Color,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- vidro: corpo quase transparente, bordas acesas, reflexos e furta-cor ----------
const GVERT = /* glsl */`
  varying vec3 vN, vV; varying float vY;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    vN = normalize(normalMatrix * normal); vV = -mv.xyz; vY = position.y;
    gl_Position = projectionMatrix * mv;
  }`;
const GFRAG = /* glsl */`
  uniform vec3 uTint, uHot; uniform float uTime, uOpacity;
  varying vec3 vN, vV; varying float vY;
  void main() {
    vec3 n = normalize(vN), v = normalize(vV);
    if (!gl_FrontFacing) n = -n;
    float ndv = abs(dot(n, v));
    float f = pow(1. - ndv, 2.4);
    vec3 l1 = normalize(vec3(.55, .75, .5)), l2 = normalize(vec3(-.7, -.2, .45));
    float s1 = pow(max(dot(n, normalize(l1 + v)), 0.), 90.);
    float s2 = pow(max(dot(n, normalize(l2 + v)), 0.), 36.);
    vec3 irid = .5 + .5 * cos(6.2831 * (f * 1.3 + vY * .05 + vec3(0., .33, .67)));
    float band = .5 + .5 * sin(vY * 1.4 - uTime * 1.2);
    vec3 r = reflect(-v, n);
    float strip = smoothstep(.9, .94, r.y) * (1. - smoothstep(.97, .995, r.y)) + smoothstep(.95, .985, -r.x) * .5 + smoothstep(.96, .99, r.x) * .35;
    vec3 col = uTint * (.3 + f * 2.2) + uHot * band * .25 + irid * f * .55 + vec3(1., .97, .92) * (s1 * 2.4 + s2 * .9 + strip * .7);
    float a = (.05 + f * .85 + s1 * .95 + s2 * .4 + strip * .3 + band * .04) * uOpacity;
    gl_FragColor = vec4(col, clamp(a, 0., 1.));
  }`;

// ---------- poeira de luz ----------
const PVERT = /* glsl */`
  uniform float uTime, uPR, uSize;
  attribute float aSize, aSeed;
  varying float vA;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * .6 + aSeed * 40.) * .03; p.z += cos(uTime * .5 + aSeed * 30.) * .03;
    p.y += sin(uTime * .3 + aSeed * 20.) * .04;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    vA = .55 + .45 * sin(uTime * 1.7 + aSeed * 50.);
    gl_PointSize = uSize * aSize * uPR * (10. / -mv.z);
  }`;
const PFRAG = /* glsl */`
  uniform vec3 uA; uniform float uK; varying float vA;
  void main() {
    float r = length(gl_PointCoord - .5); if (r > .5) discard;
    float c = pow(smoothstep(.5, 0., r), 1.8);
    gl_FragColor = vec4(uA * (1. + c * (1. - uK)), c * vA * (uK > 0. ? uK : 1.));
  }`;

// ---------- feixes de luz ----------
const RVERT = /* glsl */`varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const RFRAG = /* glsl */`
  uniform vec3 uA; uniform float uO; varying vec2 vU;
  void main(){ float x = 1. - abs(vU.x - .5) * 2.; float y = sin(vU.y * 3.1416);
    gl_FragColor = vec4(uA, pow(x, 3.) * y * uO); }`;

export function mount(box) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false }); }
  catch (_) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  box.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 18);

  const ORANGE = new Color('#ff5a14'), HOT = new Color('#ff8a00'), AMBER = new Color('#ff7a2a');
  const H = 9.5, R = 1.3, TURNS = 1.75;
  const ang = t => t * TURNS * Math.PI * 2;
  const at = (t, ph) => { const a = ang(t) + ph; return new Vector3(Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R); };

  // faixas de vidro (achatadas, voltadas para fora, como na referência)
  const ribbon = ph => {
    const SEG = 320, RAD = 28, w = 0.3, h = 0.06, pos = [], idx = [];
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, c = at(t, ph), a = ang(t) + ph;
      const N = new Vector3(Math.cos(a), 0, Math.sin(a));
      const Tg = at(Math.min(1, t + 1e-3), ph).sub(at(Math.max(0, t - 1e-3), ph)).normalize();
      const B = new Vector3().crossVectors(Tg, N).normalize();
      const taper = Math.min(1, Math.min(t, 1 - t) * 14);
      for (let j = 0; j < RAD; j++) {
        const q = (j / RAD) * Math.PI * 2;
        const p = c.clone().addScaledVector(B, Math.cos(q) * w * (0.35 + 0.65 * taper)).addScaledVector(N, Math.sin(q) * h);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + (j + 1) % RAD, c = a + RAD, d = b + RAD;
      idx.push(a, c, b, b, c, d);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // hastes de vidro com pontas arredondadas
  const rods = [], up = new Vector3(0, 1, 0), RUNGS = 16;
  for (let i = 1; i < RUNGS; i++) {
    const t = i / RUNGS, a = at(t, 0), b = at(t, Math.PI);
    const dir = b.clone().sub(a), len = dir.length(), mid = a.clone().add(b).multiplyScalar(0.5);
    const c = new CylinderGeometry(0.05, 0.05, len * 0.86, 20, 1, true);
    c.applyMatrix4(new Matrix4().compose(mid, new Quaternion().setFromUnitVectors(up, dir.normalize()), new Vector3(1, 1, 1)));
    rods.push(c.toNonIndexed());
    for (const e of [a.clone().lerp(b, 0.07), b.clone().lerp(a, 0.07)]) { const s = new SphereGeometry(0.08, 20, 14); s.translate(e.x, e.y, e.z); rods.push(s.toNonIndexed()); }
  }
  for (const g of rods) g.deleteAttribute('uv');

  const U = { uTint: { value: ORANGE }, uHot: { value: HOT }, uTime: { value: 0 }, uOpacity: { value: 1 } };
  const glass = new ShaderMaterial({ uniforms: U, vertexShader: GVERT, fragmentShader: GFRAG, transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending });
  const helix = new Group();
  helix.add(new Mesh(mergeGeometries([ribbon(0), ribbon(Math.PI)]), glass), new Mesh(mergeGeometries(rods), glass));

  // poeira: concentrada nos filamentos e nos degraus, mais um pouco solta em volta
  const P = [], S = [], SEED = [];
  const dust = (v, s) => { P.push(v.x, v.y, v.z); S.push(s); SEED.push(Math.random()); };
  const rnd = k => (Math.random() - 0.5) * k;
  for (const ph of [0, Math.PI]) for (let i = 0; i < 520; i++) { const t = Math.random(), c = at(t, ph); dust(c.add(new Vector3(rnd(0.55), rnd(0.35), rnd(0.55))), 0.25 + Math.random() * 0.6); }
  for (let i = 1; i < RUNGS; i++) { const t = i / RUNGS, a = at(t, 0), b = at(t, Math.PI); for (let k = 0; k < 6; k++) dust(a.clone().lerp(b, Math.random()).add(new Vector3(rnd(0.12), rnd(0.12), rnd(0.12))), 0.25 + Math.random() * 0.4); }
  for (let i = 0; i < 70; i++) dust(new Vector3(rnd(5), rnd(H * 1.05), rnd(4)), 0.2 + Math.random() * 0.4);
  const pg = new BufferGeometry();
  pg.setAttribute('position', new Float32BufferAttribute(P, 3));
  pg.setAttribute('aSize', new Float32BufferAttribute(S, 1));
  pg.setAttribute('aSeed', new Float32BufferAttribute(SEED, 1));
  const PU = { uTime: U.uTime, uPR: { value: renderer.getPixelRatio() }, uSize: { value: 13 }, uA: { value: AMBER }, uK: { value: 0 } };
  helix.add(new Points(pg, new ShaderMaterial({ uniforms: PU, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, blending: AdditiveBlending })));
  // brilho volumétrico: pontos grandes e quase transparentes ao longo dos filamentos
  const G = [], GS = [], GSEED = [];
  for (const ph of [0, Math.PI]) for (let i = 0; i <= 70; i++) { const c = at(i / 70, ph); G.push(c.x, c.y, c.z); GS.push(1); GSEED.push(Math.random()); }
  const gg = new BufferGeometry();
  gg.setAttribute('position', new Float32BufferAttribute(G, 3)); gg.setAttribute('aSize', new Float32BufferAttribute(GS, 1)); gg.setAttribute('aSeed', new Float32BufferAttribute(GSEED, 1));
  const GU = { uTime: U.uTime, uPR: PU.uPR, uSize: { value: 95 }, uA: { value: ORANGE }, uK: { value: 0.075 } };
  helix.add(new Points(gg, new ShaderMaterial({ uniforms: GU, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, blending: AdditiveBlending })));

  // feixes de luz atrás da hélice, bem sutis
  const rays = new Group();
  for (const [x, rz, w, o] of [[-0.6, 0.5, 1.6, 0.16], [0.9, 0.35, 1.0, 0.12], [0.1, -0.25, 2.2, 0.1]]) {
    const m = new Mesh(new PlaneGeometry(w, H * 1.6), new ShaderMaterial({ uniforms: { uA: { value: HOT }, uO: { value: o } }, vertexShader: RVERT, fragmentShader: RFRAG, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    m.position.set(x, 0, -2.5); m.rotation.z = rz; rays.add(m);
  }
  const axis = new Group(); axis.rotation.z = Math.PI / 2 - 0.14; axis.add(rays, helix);   // hélice deitada (horizontal)
  scene.add(axis);

  // ---------- tamanho, rolagem, mouse ----------
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const k = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.z = Math.max((H * 0.56) / k / camera.aspect, (R * 2.6) / k);   // cabe na largura
    PU.uSize.value = w < 700 ? 8 : 13;   // menos brilho de partículas em telas pequenas
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(box); size();

  // progresso da rolagem pela seção Sobre
  const sec = box.closest('section') || box;
  let progress = 0, target = 0, mx = 0, tmx = 0, visible = false, raf = 0;
  const readScroll = () => { const r = sec.getBoundingClientRect(); target = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight))); };
  addEventListener('scroll', readScroll, { passive: true }); readScroll(); progress = calm ? 0.5 : target;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { if (visible) tmx = e.clientX / innerWidth - 0.5; }, { passive: true });

  const t0 = performance.now();
  const frame = () => {
    const t = calm ? 3 : (performance.now() - t0) / 1000;
    if (!calm) progress += (target - progress) * 0.08;
    mx += (tmx - mx) * 0.04;
    U.uTime.value = t;
    helix.rotation.y = progress * Math.PI * 2.6 + t * 0.12 + mx * 0.5;
    helix.position.x = Math.sin(t * 0.5) * 0.1;
    axis.rotation.x = mx * 0.15;
    rays.rotation.z = Math.sin(t * 0.2) * 0.05 + progress * 0.2;
    renderer.render(scene, camera);
    if (visible && !calm) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting; cancelAnimationFrame(raf);
    if (visible) { readScroll(); raf = requestAnimationFrame(frame); }
  }, { rootMargin: '100px' }).observe(box);

  frame();
  requestAnimationFrame(() => box.classList.add('live'));
  return renderer;
}
