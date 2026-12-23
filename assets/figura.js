// Figura do topo: busto anônimo tecido em fios que lembram vasos, sobre um volume 3D calculado no navegador.
// Começa olhando para o título e acompanha o mouse. No celular ignora o dedo e se move sozinha, olhando para cima. WebGL puro, sem biblioteca, sem foto e sem imagem.
(() => {
  const caixa = document.querySelector('.hero.com-figura'); if (!caixa) return;
  const some = () => caixa.classList.remove('com-figura');
  // onde a figura fica: à direita do título no computador, abaixo dos botões no celular → [x, y, escala, giro, inclinação]
  const mede = (w, a) => {
    const c = caixa.getBoundingClientRect();
    if (w > 900) { const fim = Math.max(...[...caixa.querySelectorAll('h1 .w')].map(e => e.getBoundingClientRect().right)) - c.left, e = Math.min((a - 60) / 3.75, (w - fim) / 2.5, 300); const m = caixa.querySelector('h1').getBoundingClientRect().left - c.left; // mesma margem dos dois lados
      return [Math.max(w - m - .76 * e, fim + 1.02 * e), 84 + 1.16 * e, e, -.62, .05]; }
    const b = caixa.querySelector('.ctas').getBoundingClientRect().bottom - c.top, e = Math.min((a - b - 20) / 3.1, w / 3); return [w * .52, b + 26 + 1.12 * e, e, -.38, -.26]; };
  const cv = document.createElement('canvas'); cv.className = 'figura'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return some();
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(hover: none)');
  // ---- volume: crânio, rosto sem traços, orelhas, pescoço e ombros
  let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, hyp = Math.hypot;
  const elip = (x, y, z, a, b, c) => { const k0 = hyp(x / a, y / b, z / c), k1 = hyp(x / a / a, y / b / b, z / c / c); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
  const caps = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => { const X = x - ax, Y = y - ay, Z = z - az, u = bx - ax, v = by - ay, w = bz - az, h = Math.max(0, Math.min(1, (X * u + Y * v + Z * w) / (u * u + v * v + w * w))); return hyp(X - u * h, Y - v * h, Z - w * h) - (r1 + (r2 - r1) * h); };
  const une = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; }, tira = (a, b, k) => -une(-a, b, k);
  const vol = (x, y, z) => {
    const m = Math.abs(x); let d = elip(x, y - .30, z + .10, .72, .80, .88);
    d = une(d, elip(x, y + .26, z - .20, .53, .78, .58), .30); d = une(d, elip(x, y + .84, z - .46, .27, .20, .24), .26); // rosto e queixo
    d = une(d, caps(x, y, z, 0, .10, .74, 0, -.20, .82, .06, .11), .26); d = une(d, elip(x, y - .26, z - .62, .46, .12, .20), .16); // nariz e testa
    d = tira(d, elip(x, y - .02, z - 1.02, .62, .13, .20), .24); // só uma dobra suave na altura do olhar
    d = une(d, elip(m - .73, y - .02, z + .10, .07, .22, .14), .08); // orelhas
    d = une(d, caps(x, y, z, 0, -.60, -.16, 0, -1.65, -.30, .40, .46), .22);
    d = une(d, caps(m, y, z, .10, -1.55, -.34, 1.40, -2.12, -.30, .34, .40), .34); d = une(d, elip(m - 1.50, y + 2.40, z + .24, .46, .56, .46), .30);
    return une(d, elip(x, y + 2.90, z + .14, 1.40, 1.15, .66), .34); };
  const nor = (x, y, z) => { const e = .012, a = vol(x + e, y - e, z - e), b = vol(x - e, y - e, z + e), c = vol(x - e, y + e, z - e), d = vol(x + e, y + e, z + e), u = a - b - c + d, v = -a - b + c + d, w = -a + b - c + d, l = 1 / (hyp(u, v, w) || 1); return [u * l, v * l, w * l]; };
  const ond = (x, y, z, s) => [Math.sin(y * 2.3 + s) + Math.sin(z * 3.1 + s * 1.7 + x), Math.sin(z * 2.1 + s * 2.3) + Math.sin(x * 2.9 - s + y), Math.sin(x * 2.5 + s * .7) + Math.sin(y * 3.3 - s * 1.3 + z)];
  // ---- vasos: cada tronco caminha sobre o volume, afina e se divide em ramos cada vez mais finos
  const V = []; let nv = 0;
  const vaso = (p, d, n, pref, esp, nivel, ini, solto) => {
    const s = rnd() * 40, P = [], br = .55 + rnd() * .6, f1 = .06 + rnd() * .08, f2 = rnd() * 6.3, h = .058, fundo = (rnd() - .7) * .07; let N = nor(...p);
    for (let i = 0; i < n; i++) {
      const o = ond(p[0] * 1.25, p[1] * 1.25, p[2] * 1.25, s), q = pref(p, N), u = i / (n - 1), off = fundo * Math.min(1, i / 8) + .02 * Math.sin(i * f1 + f2) + solto * Math.pow(Math.sin(u * 3.1416), 2);
      for (let k = 0; k < 3; k++) d[k] = d[k] * .84 + (o[k] * (.42 + nivel * .16) + q[k]) * .16; const t = d[0] * N[0] + d[1] * N[1] + d[2] * N[2]; for (let k = 0; k < 3; k++) d[k] -= N[k] * t; const l = hyp(...d) || 1; for (let k = 0; k < 3; k++) { d[k] /= l; p[k] += d[k] * h; }
      N = nor(...p); const e = Math.max(-.12, Math.min(.12, vol(...p) - off)); for (let k = 0; k < 3; k++) p[k] -= N[k] * e; P.push([...p, ...N, ...d]); if (p[1] < -3.3) break;
    }
    const m = P.length; if (m < 7) return; const fim = ini + m * .009, poe = (i, l) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], c = P[i], u = i / (m - 1); V.push(c[0], c[1], c[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], c[3], c[4], c[5], l, ini + (fim - ini) * u, s, esp * (1 - .62 * u) * (nivel ? 1 : .25 + .75 * Math.min(1, i / 14)), br * (nivel ? Math.min(1, u * 12) : Math.min(1, i / 10)) * Math.min(1, (1 - u) * 6)); nv++; };
    poe(0, -1); for (let i = 0; i < m; i++) { poe(i, -1); poe(i, 1); } poe(m - 1, 1);
    if (nivel < 2) for (let i = 6 + rnd() * 9 | 0; i < m - 6; i += (nivel ? 11 : 9) + rnd() * 13 | 0) { const c = P[i], g = (rnd() < .5 ? -1 : 1) * (.45 + rnd() * .5), x = [c[4] * c[8] - c[5] * c[7], c[5] * c[6] - c[3] * c[8], c[3] * c[7] - c[4] * c[6]], e = [0, 1, 2].map(k => c[6 + k] * Math.cos(g) + x[k] * Math.sin(g)); fila.push(() => vaso([c[0], c[1], c[2]], e, (nivel ? 9 : 16) + rnd() * (nivel ? 16 : 26) | 0, (p, N) => { const z = pref(p, N); return [z[0] * .35 + e[0] * .5, z[1] * .35 + e[1] * .5, z[2] * .35 + e[2] * .5]; }, esp * (1 - .62 * i / m) * .62, nivel + 1, ini + (fim - ini) * i / m, 0)); }
  };
  const nasce = (c, r) => { let p; for (let k = 0; k < 20; k++) { const a = rnd() * 6.283, z = rnd() * 2 - 1, q = Math.sqrt(1 - z * z); p = [c[0] + r[0] * q * Math.cos(a), c[1] + r[1] * z, c[2] + r[2] * q * Math.sin(a)]; for (let j = 0; j < 6; j++) { const N = nor(...p), e = vol(...p); for (let t = 0; t < 3; t++) p[t] -= N[t] * e; } if (Math.abs(vol(...p)) < .02) break; } return p; };
  const assenta = p => { for (let j = 0; j < 8; j++) { const N = nor(...p), e = vol(...p); for (let t = 0; t < 3; t++) p[t] -= N[t] * e; } return p; };
  const q = innerWidth < 700 ? .7 : 1, fila = [], lado = () => rnd() < .5 ? -1 : 1;
  // sobem do peito pelo pescoço e se abrem na cabeça
  for (let i = 0; i < 46 * q; i++) { const t = (i + rnd()) / (46 * q) * 6.283, l = Math.cos(t) < 0 ? -1 : 1; const x = l * (.25 + rnd() * 1.25); fila.push(() => vaso(assenta([x, -2.25 - rnd() * .5, Math.sin(t) * .7 - .2]), [-x * .4, .8, 0], 84 + rnd() * 30 | 0, (p, N) => p[1] < -1.55 ? [-(p[0] - l * .28) * 1.5, .75, 0] : p[1] < -.75 ? [-p[0] * .3, 1.5, 0] : [l * .35 * N[2], 1, -.35 * l * N[0]], 1.0 + rnd() * .8, 0, 0, 0)); }
  // contornam a cabeça
  for (let i = 0; i < 74 * q; i++) { const v = lado(), g = rnd(); fila.push(() => vaso(nasce([0, .1, 0], [.8, 1, .9]), [rnd() - .5, rnd() - .5, rnd() - .5], 26 + rnd() * 34 | 0, (p, N) => p[1] < -.9 ? [0, 1.2, 0] : g < .6 ? [N[2] * v * .2, v, -N[0] * v * .2] : [-N[2] * v * .8, .35 * v, N[0] * v * .8], .7 + rnd() * .8, 0, .25 + rnd() * .3, rnd() < .12 ? .09 : 0)); }
  // descem pelos ombros e pelo peito
  for (let i = 0; i < 50 * q; i++) { const a = rnd() * 6.283, l = Math.cos(a) < 0 ? -1 : 1; fila.push(() => vaso([Math.cos(a) * .44, -.95 - rnd() * .45, -.28 + Math.sin(a) * .44], [0, -1, 0], 54 + rnd() * 26 | 0, p => p[1] > -1.4 ? [0, -1.4, 0] : [l * 1.25, -.62 - .5 * Math.max(0, Math.abs(p[0]) - 1.1), .05], 1.1 + rnd() * .9, 0, 0, rnd() < .1 ? .07 : 0)); }
  for (let i = 0; i < 48 * q; i++) { const l = lado(); fila.push(() => vaso(nasce([0, -2.5, -.2], [1.9, .7, .7]), [l, -.4, 0], 24 + rnd() * 30 | 0, () => [l * .7, -.7, 0], .7 + rnd() * .7, 0, .2 + rnd() * .3, 0)); }
  // ---- desenho
  const VS = `attribute vec3 a,d,m;attribute vec4 b;attribute float br;uniform vec2 R,C,G,Mz;uniform vec3 Hu;uniform float E,T,L,X,K;varying float c,i,h;varying float o;
    mat3 M,Bc;const vec3 O=vec3(0.,-.95,-.18);
    void prepara(float w){float y=Hu.y*.16,cy=cos(y),sy=sin(y);Bc=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);y=G.x*w;float x=-G.y*w,cx=cos(x),sx=sin(x);cy=cos(y);sy=sin(y);M=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(1.,0.,0., 0.,cx,-sx, 0.,sx,cx);float z=Hu.x*w,cz=cos(z),sz=sin(z);M=M*mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);}
    vec3 pos(vec3 p,vec3 v){return M*(Bc*(p+v)-O)+O;}
    vec2 tela(vec3 p){return C+p.xy*vec2(1.,-1.)*E/(1.-p.z*.13);}
    void main(){float w=smoothstep(-1.75,-.55,a.y);prepara(w*w*(3.-2.*w)*.5+w*.5);
      vec3 v=vec3(.014*sin(T*.7+b.z+b.y*7.),(.012*sin(T*.9)+Hu.z)*(1.-w)+Hu.z*.6*w+.014*sin(T*.6+b.z*2.+b.y*6.),0.),p=pos(a,v),q=pos(a+d*.5,v);vec2 s=tela(p),e=tela(q)-s;float l=length(e);e=l>1e-4?e/l:vec2(1.,0.);
      vec3 N=M*m;
      vec3 t=normalize(q-p+1e-5),l1=normalize(vec3(-.55,.62,.56)),l2=normalize(vec3(.92,.05,.25)),H=normalize(l1+vec3(0.,0.,1.));
      float frente=smoothstep(-.55,.45,N.z),k=dot(t,H),br1=pow(max(0.,1.-k*k),9.),dif=max(0.,dot(N,l1)),cont=max(0.,dot(N,l2));
      float pu=fract(b.y*.55-T*.085+fract(b.z*.37)*.22);pu=exp(-pow((pu-.5)*7.,2.));i=br*(.07+.10*frente+.40*dif*dif+.80*br1*dif*dif+.34*cont*cont*(1.-abs(N.z)*.6)+.20*pu*(.25+dif))*mix(.28,1.,frente);
      float dm=distance(s,Mz)/(E*.75);i*=1.+.45*K*exp(-dm*dm);h=clamp(i*1.15-.42,0.,1.);
      i*=smoothstep(b.y*.8-.03,b.y*.8+.07,X*1.25);i*=smoothstep(-3.1,-2.1,a.y);
      float g=max(.42,b.w*E*.0088)*L*(1.+p.z*.16);c=b.x;o=g;s+=vec2(-e.y,e.x)*b.x*(g+.5);gl_Position=vec4((s/R*2.-1.)*vec2(1.,-1.),0.,1.);}`;
  const FS = `precision mediump float;varying float c,i,h,o;uniform float L;
    void main(){float r=abs(c);
      if(L>1.5){float f=1.-r;f*=f;gl_FragColor=vec4(vec3(.90,.07,.025)*f*i*.10,0.);return;}
      float f=1.-smoothstep(max(0.,1.-1./(o+.5)),1.,r),j=clamp(i,0.,1.3);vec3 k=mix(vec3(.30,.014,.014),vec3(.86,.115,.045),smoothstep(.03,.60,j));k=mix(k,vec3(1.,.50,.24),h*h*.8);
      float v=f*min(1.,.08+j*.98);gl_FragColor=vec4(k*v*.84,v*.16);}`;
  let U, dados;
  function monta() {
  const pr = gl.createProgram(); for (const [t, f] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, t === gl.FRAGMENT_SHADER ? f.replace('uniform float L;', 'uniform highp float L;') : f); gl.compileShader(s); gl.attachShader(pr, s); }
  ['a', 'd', 'm', 'b', 'br'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { return false; }
  gl.useProgram(pr); U = {}; for (const k of ['R', 'C', 'G', 'Mz', 'Hu', 'E', 'T', 'L', 'X', 'K']) U[k] = gl.getUniformLocation(pr, k);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [[3, 0], [3, 12], [3, 24], [4, 36], [1, 52]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (dados) gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); return true;
  }
  if (!monta()) return some();
  // tece aos poucos, sem travar a página
  let pronto = false, nT = 0, falta = fila.length; const tece = () => { const t = performance.now(); while (fila.length && performance.now() - t < 9) { fila.shift()(); if (--falta === 0) nT = nv; } if (fila.length) return setTimeout(tece, 0); dados = new Float32Array(V); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); V.length = 0; pronto = true; cv.dataset.pronto = 1; liga(); };
  let nivel = 0, par = false, nit = 2, qn = 0, qt = 0, lg = null, lw = 0, lh = 0, lt = 0, W = 0, H = 0, t0 = -1, ta = 0, id = 0, vis = false; const g = { on: 0, x: 0, y: 0, k: 0, mx: 0, my: 0, yaw: null, pit: 0, vy: 0, vp: 0 };
  // celular: move-se como gente. Olha para o canto de cima de um lado, depois do outro, e para em três quartos, olhando para a pessoa; a altura do olhar
  // chega um instante depois do giro, a cabeça inclina junto, o corpo vem atrás e a respiração nunca para.
  const POSES = [[-.30, -.03, 3.2], [-.64, -.42, 1.0], [.46, -.42, 1.0]], // giro, altura, pausa
    hu = { de: POSES[0], pa: POSES[0], t: 0, dur: 1, fica: 1.6, n: 0, corpo: null, rol: 0 };
  const suave = u => { u = Math.max(0, Math.min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); }, sorte = (a, b) => a + Math.random() * (b - a);
  function gente(t, dt) {
    hu.t += dt;
    if (hu.t > hu.dur + hu.fica) {
      const n = hu.n = (hu.n + 1) % 3, p = POSES[n]; hu.de = hu.pa; hu.pa = [p[0] + sorte(-.04, .04), p[1] + sorte(-.03, .03)];
      hu.dur = 1.2 + Math.hypot(hu.pa[0] - hu.de[0], hu.pa[1] - hu.de[1]) * 1.5 + sorte(0, .35); hu.fica = p[2] + sorte(0, .7); hu.t = 0;
    }
    const a = t / 1000, gx = suave(hu.t / hu.dur), gy = suave((hu.t - .16) / hu.dur), ar = Math.sin(a * 1.45);
    return [hu.de[0] + (hu.pa[0] - hu.de[0]) * gx + .010 * Math.sin(a * .83) + .006 * Math.sin(a * 1.9 + 2), hu.de[1] + (hu.pa[1] - hu.de[1]) * gy + .035 * Math.sin(3.1416 * gx) * Math.min(1, Math.abs(hu.pa[0] - hu.de[0]) * 4) - .012 * ar + .006 * Math.sin(a * 1.1)];
  }
  function desenha(t) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const q = Math.min(nit, devicePixelRatio || 1); if (W !== (w * q | 0) || H !== (h * q | 0)) { W = cv.width = w * q | 0; H = cv.height = h * q | 0; gl.viewport(0, 0, W, H); }
    if (!lg || w !== lw || h !== lh || t - lt > 600) { lg = mede(w, h); lw = w; lh = h; lt = t; }
    const [cx, cy, e, oy, op] = lg, dt = Math.min(.05, (t - ta) / 1000); ta = t; if (t0 < 0) t0 = t;
    // olhar: mira no cursor; sem cursor, volta para o título. No celular: olha para cima, para o título, e passeia bem devagar
    const so = toque.matches, hm = so && !calmo ? gente(t, dt) : null, ry = hm ? hm[0] : so ? -.30 : oy, rp = hm ? hm[1] : so ? -.03 : op;
    const lim = (v, a) => a * Math.tanh(v / a), ty = g.on && !calmo ? lim((g.x - cx) / (e * 1.7), 1.0) : ry, tp = g.on && !calmo ? lim((g.y - cy) / (e * 3.4), .42) : rp;
    if (g.yaw === null) { g.yaw = ry; g.pit = rp; } const mola = 13, atr = 6.6; g.vy += ((ty - g.yaw) * mola - g.vy * atr) * dt; g.vp += ((tp - g.pit) * mola - g.vp * atr) * dt; g.yaw += g.vy * dt; g.pit += g.vp * dt;
    const s = r => 1 - Math.pow(1 - r, dt * 60); g.k += ((g.on ? 1 : 0) - g.k) * s(.05); g.mx += (g.x - g.mx) * s(.1); g.my += (g.y - g.my) * s(.1); const T = calmo ? 0 : t / 1000, X = calmo ? 1 : Math.min(1, (t - t0) / 2800);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.R, w, h); cv.__g = [cx, cy, e, 1.15, 1.6]; gl.uniform2f(U.C, cx, cy); gl.uniform1f(U.E, e); gl.uniform1f(U.T, T); gl.uniform1f(U.X, 1 - (1 - X) ** 2); gl.uniform1f(U.K, calmo ? 0 : g.k); gl.uniform2f(U.Mz, g.mx, g.my);
    if (hu.corpo === null) hu.corpo = g.yaw; hu.corpo += (g.yaw - hu.corpo) * (1 - Math.exp(-dt * 1.7)); hu.rol += ((g.yaw + .30) * .15 - hu.rol) * (1 - Math.exp(-dt * 3.2));
    if (hm) gl.uniform3f(U.Hu, hu.rol + .012 * Math.sin(T * .52), hu.corpo * 1.5, .020 * Math.sin(T * 1.45)); else gl.uniform3f(U.Hu, 0, g.yaw + .03 * Math.sin(T * .45), 0);
    cv.dataset.olhar = g.yaw.toFixed(3) + ' ' + g.pit.toFixed(3) + ' ' + g.on;
    gl.uniform2f(U.G, g.yaw + (hm ? 0 : .03 * Math.sin(T * .45)), g.pit + (hm ? 0 : .018 * Math.sin(T * .6))); const passe = l => { gl.uniform1f(U.L, l); gl.drawArrays(gl.TRIANGLE_STRIP, 0, l > 1 ? nT : nv); };
     if (nivel < 3) passe(7); passe(1);
  }
  // aparelho lento: a cada meio segundo ruim, baixa um pouco a nitidez e corta os brilhos; no fim, desenha um quadro sim, um não
  const passo = t => {
    id = calmo ? 0 : requestAnimationFrame(passo); if (nivel > 3 && (par = !par)) return; desenha(t);
    if (!qt) { qt = t; qn = 0; } else { qn++; if (t - qt > 500) { const fps = qn * 1000 / (t - qt); if (fps < 42 && nivel < 4 && t - t0 > 900) { nivel++; nit = (innerWidth < 900 ? [2, 1.6, 1.5, 1.4, 1.4] : [2, 1, .9, .85, .8])[nivel]; } qt = t; qn = 0; } }
  }, liga = () => { const d = pronto && vis && !document.hidden; if (d && !id) { qt = 0; id = requestAnimationFrame(passo); } if (!d && id) { cancelAnimationFrame(id); id = 0; } };
  const move = e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(); g.x = e.clientX - r.left; g.y = e.clientY - r.top; if (g.k < .02) { g.mx = g.x; g.my = g.y; } g.on = 1; };
  for (const v of ['pointermove', 'pointerdown']) document.addEventListener(v, move, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { g.on = 0; }); document.addEventListener('pointercancel', () => { g.on = 0; }); document.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') g.on = 0; });
  new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; liga(); }).observe(cv); document.addEventListener('visibilitychange', liga); addEventListener('resize', () => { if (calmo && pronto) requestAnimationFrame(desenha); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pronto = false; liga(); }); cv.addEventListener('webglcontextrestored', () => { W = H = 0; if (monta() && dados) { pronto = true; liga(); } });
  caixa.prepend(cv); setTimeout(tece, 0);
})();
