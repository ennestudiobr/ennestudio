// DNA 3D da seção Sobre: hélice de partículas de luz, sem fundo próprio.
// Gera assets/dna.js com esbuild (ver README). Fica fixo na seção e reage à rolagem:
// as partículas se juntam ao entrar, a hélice gira e torce, e um pulso de luz percorre os filamentos.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Points, LineSegments, BufferGeometry, Float32BufferAttribute,
  ShaderMaterial, AdditiveBlending, Color,
} from 'three';

const VERT = /* glsl */`
  uniform float uTime, uTwist, uAssemble, uPR, uSize;
  attribute float aT, aSize, aSeed, aKind;
  attribute vec3 aScatter;
  varying float vGlow, vKind, vT;
  mat3 tw(float a){ float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  void main() {
    vec3 p = tw(position.y * uTwist) * position;
    // ao entrar na seção, as partículas vêm de longe e se juntam na hélice
    float k = smoothstep(0., 1., clamp(uAssemble * 1.25 - aSeed * .25, 0., 1.));
    p = mix(p + aScatter, p, k);
    p.x += sin(uTime * .8 + aSeed * 40.) * .015;
    p.y += cos(uTime * .7 + aSeed * 30.) * .015;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    // pulso de luz que percorre os filamentos
    float d = fract(aT - uTime * .07);
    float pulse = exp(-pow((d - .5) * 14., 2.));
    vGlow = 1.15 + pulse * 1.3 + sin(uTime * 2. + aSeed * 60.) * .12;
    vKind = aKind; vT = aT;
    gl_PointSize = uSize * aSize * uPR * (1. + pulse * .6) * (10. / -mv.z);
  }`;
const FRAG = /* glsl */`
  uniform vec3 uA, uB, uC;
  varying float vGlow, vKind, vT;
  void main() {
    vec2 q = gl_PointCoord - .5; float r = length(q);
    if (r > .5) discard;
    float core = smoothstep(.5, 0., r);
    float a = pow(core, 1.6);
    vec3 col = mix(uA, uB, vT);
    col = mix(col, uC, min(vKind, 1.) * .65);
    if (vKind > 1.5) { a *= .12; col = mix(uA, uB, vT); }   // halo: brilho difuso em volta dos filamentos
    col += vec3(1., .85, .6) * pow(core, 8.) * .9;
    gl_FragColor = vec4(col * vGlow, a * vGlow);
  }`;
const LVERT = /* glsl */`
  uniform float uTwist, uAssemble;
  attribute float aAlpha;
  varying float vA;
  mat3 tw(float a){ float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  void main() { vA = aAlpha * smoothstep(.55, 1., uAssemble); gl_Position = projectionMatrix * modelViewMatrix * vec4(tw(position.y * uTwist) * position, 1.); }`;
const LFRAG = /* glsl */`
  uniform vec3 uC; varying float vA;
  void main() { gl_FragColor = vec4(uC, vA); }`;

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
  camera.position.set(0, 0, 16);

  // ---------- geometria da hélice ----------
  const H = 9, R = 1.3, TURNS = 2.2;
  const at = (t, ph) => { const a = t * TURNS * Math.PI * 2 + ph; return [Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R]; };
  const P = [], T = [], S = [], SEED = [], K = [], SC = [];
  const push = (xyz, t, size, kind, spread = 6) => {
    P.push(...xyz); T.push(t); S.push(size); SEED.push(Math.random()); K.push(kind);
    const u = Math.random() * Math.PI * 2, v = Math.acos(2 * Math.random() - 1), d = spread * (0.5 + Math.random());
    SC.push(Math.sin(v) * Math.cos(u) * d, Math.cos(v) * d * 0.6, Math.sin(v) * Math.sin(u) * d);
  };
  // filamentos: muitas partículas pequenas com leve dispersão (aspecto de luz, não de tubo)
  const STRAND = 900;
  for (const ph of [0, Math.PI]) for (let i = 0; i < STRAND; i++) {
    const t = i / STRAND, [x, y, z] = at(t, ph), j = () => (Math.random() - 0.5) * 0.09;
    push([x + j(), y + j(), z + j()], t, 0.6 + Math.random() * 0.9, 0);
    if (i % 6 === 0) push([x, y, z], t, 7 + Math.random() * 3, 2);
  }
  // nós brilhantes nas pontas dos degraus e pontos ao longo deles
  const RUNGS = 30, lp = [], la = [];
  for (let i = 1; i < RUNGS; i++) {
    const t = i / RUNGS, a = at(t, 0), b = at(t, Math.PI);
    push(a, t, 2.6, 1); push(b, t, 2.6, 1);
    const n = 9;
    for (let k = 1; k < n; k++) { const f = k / n; push([a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f], t, 0.9, 1); }
    lp.push(...a, ...b); la.push(0.4, 0.4);
  }
  // poeira ao redor
  for (let i = 0; i < 220; i++) push([(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 13, (Math.random() - 0.5) * 6], Math.random(), 0.35 + Math.random() * 0.8, 0.5, 2);

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(P, 3));
  geo.setAttribute('aT', new Float32BufferAttribute(T, 1));
  geo.setAttribute('aSize', new Float32BufferAttribute(S, 1));
  geo.setAttribute('aSeed', new Float32BufferAttribute(SEED, 1));
  geo.setAttribute('aKind', new Float32BufferAttribute(K, 1));
  geo.setAttribute('aScatter', new Float32BufferAttribute(SC, 3));

  const U = {
    uTime: { value: 0 }, uTwist: { value: 0 }, uAssemble: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uSize: { value: 9 },
    uA: { value: new Color('#ff5a1f') }, uB: { value: new Color('#ffa040') }, uC: { value: new Color('#ffd29a') },
  };
  const pts = new Points(geo, new ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending }));

  const lg = new BufferGeometry();
  lg.setAttribute('position', new Float32BufferAttribute(lp, 3));
  lg.setAttribute('aAlpha', new Float32BufferAttribute(la, 1));
  const lines = new LineSegments(lg, new ShaderMaterial({ uniforms: { uTwist: U.uTwist, uAssemble: U.uAssemble, uC: U.uB }, vertexShader: LVERT, fragmentShader: LFRAG, transparent: true, depthWrite: false, blending: AdditiveBlending }));

  const helix = new Group(); helix.add(lines, pts);
  const tilt = new Group(); tilt.add(helix); scene.add(tilt);

  // ---------- tamanho, rolagem, mouse ----------
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const narrow = w < 700;
    tilt.rotation.z = narrow ? -0.32 : -0.38;
    camera.position.z = narrow ? 20 : 17;
    U.uSize.value = narrow ? 8 : 9;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(box); size();

  // progresso da rolagem pela seção inteira (o DNA fica fixo enquanto o texto passa)
  const sec = box.closest('section') || box;
  let progress = 0, target = 0, mx = 0, my = 0, tmx = 0, tmy = 0, visible = false, raf = 0;
  const readScroll = () => { const r = sec.getBoundingClientRect(); target = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))); };
  addEventListener('scroll', readScroll, { passive: true }); readScroll(); progress = calm ? 0.5 : target;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { if (!visible) return; tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });

  const t0 = performance.now();
  const frame = () => {
    const t = calm ? 2 : (performance.now() - t0) / 1000;
    if (!calm) progress += (target - progress) * 0.08;
    mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
    U.uTime.value = t;
    U.uAssemble.value = calm ? 1 : Math.min(1, Math.max(0, (progress - 0.06) / 0.3));
    U.uTwist.value = (progress - 0.5) * 0.55;
    helix.rotation.y = progress * Math.PI * 3 + t * 0.15;
    helix.position.y = Math.sin(t * 0.5) * 0.15;
    tilt.rotation.x = my * 0.2; tilt.rotation.y = mx * 0.3;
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
