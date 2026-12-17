// DNA de vidro em 3D da seção Sobre. Gera assets/dna.js com: node scripts/dna/bundle.mjs
// Gira e torce conforme a rolagem; acompanha o mouse de leve no computador.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, BufferGeometry, Float32BufferAttribute,
  CatmullRomCurve3, TubeGeometry, CylinderGeometry, SphereGeometry, Vector3, Quaternion, Matrix4,
  MeshPhysicalMaterial, PointsMaterial, PMREMGenerator, CanvasTexture, SRGBColorSpace, AdditiveBlending,
  ACESFilmicToneMapping, PointLight, DirectionalLight, Color,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function mount(box) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (_) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  box.appendChild(canvas);

  const scene = new Scene();
  // Fundo: brilho laranja vindo de baixo, como na direção de arte da marca.
  const bg = document.createElement('canvas'); bg.width = 256; bg.height = 256;
  const g = bg.getContext('2d');
  g.fillStyle = '#070707'; g.fillRect(0, 0, 256, 256);
  const grad = g.createRadialGradient(150, 230, 0, 150, 230, 230);
  grad.addColorStop(0, '#d9560c'); grad.addColorStop(.35, '#8a2406'); grad.addColorStop(.7, '#2a0a04'); grad.addColorStop(1, 'rgba(7,7,7,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const bgTex = new CanvasTexture(bg); bgTex.colorSpace = SRGBColorSpace;
  scene.background = bgTex;

  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 1.1;

  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 13);

  const key = new PointLight(new Color('#ff7a1a'), 80, 30); key.position.set(2.5, -3, 4); scene.add(key);
  const back = new PointLight(new Color('#ff3d00'), 90, 25); back.position.set(-1, 1, -4); scene.add(back);
  const rim = new DirectionalLight(new Color('#ffd2a0'), 1.6); rim.position.set(-4, 5, 3); scene.add(rim);

  // ---------- hélice ----------
  const H = 10, R = 1.2, TURNS = 2.3, STEPS = 240;
  const at = (t, phase) => { const a = t * TURNS * Math.PI * 2 + phase; return new Vector3(Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R); };
  const strand = phase => new TubeGeometry(new CatmullRomCurve3(Array.from({ length: STEPS + 1 }, (_, i) => at(i / STEPS, phase))), 420, 0.17, 24, false);
  const strands = mergeGeometries([strand(0), strand(Math.PI)]);

  const rungParts = [], beads = [];
  const up = new Vector3(0, 1, 0);
  const RUNGS = 26;
  for (let i = 1; i < RUNGS; i++) {
    const t = i / RUNGS, a = at(t, 0), b = at(t, Math.PI);
    const dir = b.clone().sub(a), len = dir.length();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new Quaternion().setFromUnitVectors(up, dir.normalize());
    // cada degrau em duas metades, com uma pequena "conta" no meio (os pares de bases)
    for (const [s, e] of [[a, mid], [mid, b]]) {
      const c = new CylinderGeometry(0.07, 0.07, len / 2 - 0.1, 12, 1);
      c.applyMatrix4(new Matrix4().compose(s.clone().add(e).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
      rungParts.push(c);
    }
    const bead = new SphereGeometry(0.11, 18, 14); bead.translate(mid.x, mid.y, mid.z); beads.push(bead);
  }
  const rungs = mergeGeometries([...rungParts, ...beads]);

  // Torção controlada pela rolagem: gira cada ponto em torno do eixo conforme a altura.
  const uTwist = { value: 0 };
  const twist = m => {
    m.onBeforeCompile = sh => {
      sh.uniforms.uTwist = uTwist;
      sh.vertexShader = 'uniform float uTwist;\nmat3 tw(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = tw(position.y*uTwist)*objectNormal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tw(position.y*uTwist)*transformed;');
    };
    return m;
  };
  const glass = twist(new MeshPhysicalMaterial({
    color: new Color('#ff8c2e'), roughness: 0.04, metalness: 0, transmission: 0.92, thickness: 0.8, ior: 1.52,
    attenuationColor: new Color('#e04800'), attenuationDistance: 0.7, clearcoat: 1, clearcoatRoughness: 0.03,
    emissive: new Color('#ff4d00'), emissiveIntensity: 0.06, specularIntensity: 1, specularColor: new Color('#fff1e0'),
    iridescence: 0.3, iridescenceIOR: 1.3, envMapIntensity: 3,
  }));
  const amber = twist(new MeshPhysicalMaterial({
    color: new Color('#ff9a40'), roughness: 0.35, metalness: 0, transmission: 0.75, thickness: 0.5, ior: 1.45,
    attenuationColor: new Color('#d04000'), attenuationDistance: 0.5, emissive: new Color('#ff6a00'), emissiveIntensity: 0.2,
    clearcoat: 0.8, envMapIntensity: 2.2,
  }));

  const helix = new Group();
  helix.add(new Mesh(strands, glass), new Mesh(rungs, amber));
  const tilt = new Group(); tilt.add(helix); scene.add(tilt);

  // ---------- partículas (poeira luminosa) ----------
  const N = 260, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = (Math.random() - 0.5) * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1; seed[i] = Math.random(); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const dg = dot.getContext('2d'); const rg = dg.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, 'rgba(255,220,180,1)'); rg.addColorStop(.35, 'rgba(255,140,40,.55)'); rg.addColorStop(1, 'rgba(255,100,0,0)');
  dg.fillStyle = rg; dg.fillRect(0, 0, 32, 32);
  const dust = new Points(pg, new PointsMaterial({ size: 0.09, map: new CanvasTexture(dot), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.8 }));
  scene.add(dust);

  // ---------- tamanho, rolagem, mouse ----------
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // em telas largas e baixas (celular) a hélice deita mais e afasta um pouco
    const wide = w / h > 1.1;
    tilt.rotation.z = wide ? -1.1 : -0.5;
    camera.position.z = wide ? 13 : 17;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(box); size();

  let progress = 0.5, target = 0.5, mx = 0, my = 0, tmx = 0, tmy = 0, visible = false, raf = 0;
  const readScroll = () => { const r = box.getBoundingClientRect(); target = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))); };
  addEventListener('scroll', readScroll, { passive: true }); readScroll(); progress = target;
  if (matchMedia('(hover: hover)').matches) box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width - 0.5; tmy = (e.clientY - r.top) / r.height - 0.5; });
  box.addEventListener('pointerleave', () => { tmx = tmy = 0; });

  const t0 = performance.now();
  const frame = () => {
    const t = calm ? 0 : (performance.now() - t0) / 1000;
    progress += (target - progress) * (calm ? 1 : 0.07);
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    helix.rotation.y = progress * Math.PI * 2.4 + t * 0.12;      // gira com a rolagem
    uTwist.value = (progress - 0.5) * 0.5;                        // torce e destorce
    helix.position.y = Math.sin(t * 0.6) * 0.12;                  // flutua de leve
    tilt.rotation.x = my * 0.25; helix.rotation.x = 0;
    tilt.rotation.y = mx * 0.35;
    dust.rotation.y = t * 0.02 + progress * 0.6;
    dust.position.y = (progress - 0.5) * -2.5;                    // poeira sobe em paralaxe
    key.intensity = 75 + Math.sin(t * 1.3) * 15;
    renderer.render(scene, camera);
    if (visible && !calm) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting; cancelAnimationFrame(raf);
    if (visible) { readScroll(); calm ? frame() : (raf = requestAnimationFrame(frame)); }
  }, { rootMargin: '100px' }).observe(box);
  if (calm) addEventListener('scroll', () => { if (visible) frame(); }, { passive: true });

  frame();
  requestAnimationFrame(() => box.classList.add('live'));
  return renderer;
}
