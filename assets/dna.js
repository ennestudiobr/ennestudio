// DNA da seção Sobre tecido em fios de luz, no mesmo estilo da figura do topo. WebGL puro, sem biblioteca.
// Gira com a rolagem, do início do manifesto até a assinatura, e responde de leve ao mouse. Sem fundo próprio.
export function mount(box) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) throw new Error('sem WebGL');
  let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, { sin, cos, PI, hypot, min, max, pow } = Math;
  const H = 9.6, R = 1.32, VOLTAS = 1.75, V = []; let nv = 0, nT = 0;
  // cada fio vira uma faixa voltada para a câmera
  const fita = (P, esp, br, afina) => {
    const s = rnd() * 40, m = P.length, poe = (i, l) => { const a = P[max(0, i - 1)], b = P[min(m - 1, i + 1)], c = P[i], u = i / (m - 1), k = hypot(c[1], c[2]) || 1, pt = min(1, min(u, 1 - u) * 9); V.push(c[0], c[1], c[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], c[3] ?? c[1] / k, c[4] ?? c[2] / k, l, s, esp * (afina ? 1 - .6 * u : 1) * (.3 + .7 * pt), br * pt); nv++; };
    poe(0, -1); for (let i = 0; i < m; i++) { poe(i, -1); poe(i, 1); } poe(m - 1, 1);
  };
  const eixo = (t, f) => { const a = t * VOLTAS * 2 * PI + f; return [(t - .5) * H, cos(a) * R, sin(a) * R, a]; };
  const mov = innerWidth < 700, q = mov ? .7 : 1;
  // duas fitas: feixes que se torcem em volta da curva e se soltam nas pontas
  for (const f of [0, PI]) for (let i = 0; i < 40 * q; i++) {
    const fora = rnd(), r0 = .13 + .25 * pow(rnd(), .6), g = rnd() * 6.283, tor = (1.2 + rnd() * 3.6) * (rnd() < .8 ? 1 : -1), a0 = rnd() < .62 ? -.03 - rnd() * .03 : rnd() * .7, a1 = a0 < 0 && rnd() < .55 ? 1.03 + rnd() * .03 : min(1.05, a0 + .25 + rnd() * .5), n = max(24, (a1 - a0) * 190 | 0), o1 = rnd() * 9, P = [];
    for (let j = 0; j <= n; j++) { const t = a0 + (a1 - a0) * j / n, [x, y, z, a] = eixo(t, f), ponta = max(0, .1 - t, t - .9) * 10, r = r0 * (1 + .35 * sin(t * 17 + o1)) + ponta * ponta * .22 * (fora - .2), h = g + t * tor * 6.283, c = cos(h) * r * .72, d = sin(h) * r * 1.35; P.push([x + d, y + cos(a) * c, z + sin(a) * c, cos(a) * (.45 + .55 * cos(h)) , sin(a) * (.45 + .55 * cos(h))]); }
    fita(P, .55 + rnd() * rnd() * 1.35, .42 + rnd() * .7);
  }
  nT = nv;
  // degraus: feixes finos que saem de uma fita, se cruzam no meio e chegam à outra
  const D = 15; for (let k = 0; k < D; k++) { const t = .045 + .91 * k / (D - 1), A = eixo(t, 0), B = eixo(t, PI); for (let i = 0; i < 9 * q; i++) {
    const n = 26, g = rnd() * 6.283, r = .03 + rnd() * .10, tor = 1.5 + rnd() * 2.5, l0 = (rnd() - .5) * .5, l1 = (rnd() - .5) * .5, ate = rnd() < .75 ? 1 : .35 + rnd() * .4, vira = rnd() < .5, P = [];
    for (let j = 0; j <= n; j++) { const u = j / n * ate, w = vira ? 1 - u : u, abre = pow(Math.abs(w * 2 - 1), 3), c = g + w * tor * 6.283, rr = r * (.55 + abre * 1.4), ca = cos(A[3]), sa = sin(A[3]); P.push([A[0] + cos(c) * rr + abre * (w < .5 ? l0 : l1), A[1] * (1 - w) + B[1] * w - sa * sin(c) * rr, A[2] * (1 - w) + B[2] * w + ca * sin(c) * rr, ca * (1 - 2 * w), sa * (1 - 2 * w)]); }
    fita(P, .55 + rnd() * .8, .8 + rnd() * .7, ate < 1); } }
  // capilares: raminhos soltos que escapam das fitas
  for (let i = 0; i < 190 * q; i++) { const f = rnd() < .5 ? 0 : PI, t = rnd(), [x, y, z, a] = eixo(t, f), P = [[x, y, z]]; let p = [x, y, z], s = rnd() < .5 ? 1 : -1, d = [s * (.5 + rnd() * .5), -sin(a) * s + (rnd() - .5) * 1.4, cos(a) * s + (rnd() - .5) * 1.4]; const o = rnd() * 20, n = 14 + rnd() * 22 | 0;
    for (let j = 0; j < n; j++) { d = [d[0] + .20 * sin(p[1] * 3 + o), d[1] - p[1] * .05 + .20 * sin(p[2] * 3 + o * 2), d[2] - p[2] * .05 + .20 * sin(p[0] * 3 + o * 3)]; const l = hypot(...d) || 1; d = d.map(v => v / l); p = p.map((v, k) => v + d[k] * .045); P.push([...p]); } fita(P, .4 + rnd() * .5, .6 + rnd() * .6, true); }
  const dados = new Float32Array(V); V.length = 0;
  const VS = `attribute vec3 a,d;attribute vec2 m;attribute vec4 b;uniform vec2 R,G,Mz;uniform float E,T,L,X,K,A,F;varying float c,i,h,o;
    vec3 gira(vec3 p){float y=cos(A),z=sin(A);p=vec3(p.x,y*p.y-z*p.z,z*p.y+y*p.z);y=cos(G.y);z=sin(G.y);p=vec3(y*p.x+z*p.z,p.y,y*p.z-z*p.x);y=cos(G.x);z=sin(G.x);return vec3(y*p.x-z*p.y,z*p.x+y*p.y,p.z);}
    vec2 tela(vec3 p){return R*.5+p.xy*vec2(1.,-1.)*E/(1.-p.z*.055);}
    void main(){vec3 v=.018*vec3(0.,sin(T*.7+b.y+a.x*1.7),cos(T*.6+b.y*2.+a.x*1.3)),p=gira(a+v),q=gira(a+v+d*.5);vec2 s=tela(p),e=tela(q)-s;float l=length(e);e=l>1e-4?e/l:vec2(1.,0.);
      vec3 N=gira(vec3(0.,m)),t=normalize(q-p+1e-5),l1=normalize(vec3(-.40,.72,.56)),Hv=normalize(l1+vec3(0.,0.,1.));
      float fr=smoothstep(-1.5,1.3,p.z),k=dot(t,Hv),es=pow(max(0.,1.-k*k),9.),df=max(0.,dot(N,l1)),ct=max(0.,dot(N,normalize(vec3(.5,-.75,.3)))),pu=fract(a.x*.11-T*.075+fract(b.y*.37)*.16);pu=exp(-pow((pu-.5)*7.,2.));
      i=b.w*(.12+.12*fr+.30*df*df+.85*es*df+.26*ct*ct+.26*pu)*mix(.40,1.0,fr);
      float dm=distance(s,Mz)/(E*1.3);i*=1.+.5*K*exp(-dm*dm);i*=smoothstep(-.02,.10,X*1.15-(a.x/9.6+.5));h=clamp(i*1.15-.40,0.,1.);
      s+=vec2(-e.y,e.x)*sin(T*46.+b.y*9.+a.x*6.)*F*exp(-dm*dm*5.)*E*.05;float g=max(.42,b.z*E*.0155)*L*(1.+p.z*.10);c=b.x;o=g;s+=vec2(-e.y,e.x)*b.x*(g+.5);gl_Position=vec4((s/R*2.-1.)*vec2(1.,-1.),0.,1.);}`;
  const FS = `precision mediump float;varying float c,i,h,o;uniform highp float L;
    void main(){float r=abs(c);if(L>1.5){float f=1.-r;f*=f;gl_FragColor=vec4(vec3(.90,.09,.025)*f*i*.055,0.);return;}
      float f=1.-smoothstep(max(0.,1.-1./(o+.5)),1.,r),j=clamp(i,0.,1.3);vec3 k=mix(vec3(.30,.014,.014),vec3(.86,.115,.045),smoothstep(.03,.60,j));k=mix(k,vec3(1.,.50,.24),h*h*.8);float v=f*min(1.,.08+j*.98);gl_FragColor=vec4(k*v*.88,v*.2);}`;
  let U; const monta = () => { const pr = gl.createProgram(); for (const [t, f] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, f); gl.compileShader(s); gl.attachShader(pr, s); } ['a', 'd', 'm', 'b'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); U = {}; for (const k of ['R', 'G', 'Mz', 'E', 'T', 'L', 'X', 'K', 'A', 'F']) U[k] = gl.getUniformLocation(pr, k); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); [[3, 0], [3, 12], [2, 24], [4, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true; };
  if (!monta()) throw new Error('sem WebGL');
  const sec = box.closest('section') || box; let W = 0, Hh = 0, id = 0, vis = false, t0 = 0, ta = 0, alvo = 0, prog = null, nivel = 0, qt = 0, qn = 0, par = false; const g = { on: 0, k: 0, x: 0, y: 0, mx: 0, my: 0, ix: 0, iy: 0 };
  const rola = () => { const r = sec.getBoundingClientRect(); alvo = min(1, max(0, (innerHeight - r.top) / (r.height + innerHeight))); };
  const desenha = t => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const nit = min(mov ? [2, 1.6, 1.5, 1.4][nivel] : [2, 1, .9, .85][nivel], devicePixelRatio || 1); if (W !== (w * nit | 0) || Hh !== (h * nit | 0)) { W = cv.width = w * nit | 0; Hh = cv.height = h * nit | 0; gl.viewport(0, 0, W, Hh); }
    if (!t0) t0 = t; const dt = min(.05, (t - (ta || t)) / 1000); ta = t; const s = r => 1 - pow(1 - r, dt * 60), T = calmo ? 3 : (t - t0) / 1000; if (prog === null) prog = calmo ? .5 : alvo; else if (!calmo) prog += (alvo - prog) * s(.08);
    g.k += (g.on - g.k) * s(.05); g.mx += (g.x - g.mx) * s(.1); g.my += (g.y - g.my) * s(.1); g.ix += ((g.on ? g.x / w - .5 : 0) - g.ix) * s(.04); g.iy += ((g.on ? g.y / h - .5 : 0) - g.iy) * s(.04);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.R, w, h); gl.uniform2f(U.Mz, g.mx, g.my); g.f = (g.f || 0) * Math.exp(-dt * 2.6); gl.uniform1f(U.F, calmo ? 0 : g.f); gl.uniform1f(U.K, calmo ? 0 : g.k); gl.uniform1f(U.T, T); gl.uniform1f(U.E, min(w * .80 / H, h * .34)); gl.uniform1f(U.X, calmo ? 1 : 1 - pow(1 - min(1, T / 2.4), 2)); gl.uniform2f(U.G, -.14 + g.iy * -.10, .10 * sin(T * .3) + g.ix * .35); gl.uniform1f(U.A, prog * PI * 2.6 + T * .12);
    if (nivel < 2) { gl.uniform1f(U.L, 6); gl.drawArrays(gl.TRIANGLE_STRIP, 0, nT); } gl.uniform1f(U.L, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, nv);
  };
  // aparelho lento: baixa um pouco a nitidez, corta o brilho e, no fim, desenha um quadro sim, um não
  const passo = t => { id = calmo ? 0 : requestAnimationFrame(passo); if (nivel > 2 && (par = !par)) return; desenha(t); if (!qt) { qt = t; qn = 0; } else { qn++; if (t - qt > 500) { if (qn * 1000 / (t - qt) < 42 && nivel < 3) nivel++; qt = t; qn = 0; } } };
  const liga = () => { const d = vis && !document.hidden; if (d && !id) { qt = 0; ta = 0; rola(); id = requestAnimationFrame(passo); } if (!d && id) { cancelAnimationFrame(id); id = 0; } };
  addEventListener('scroll', rola, { passive: true }); rola(); new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; liga(); }, { rootMargin: '100px' }).observe(box); document.addEventListener('visibilitychange', liga); new ResizeObserver(() => { if (calmo) requestAnimationFrame(desenha); }).observe(box);
  if (matchMedia('(hover: hover)').matches) sec.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); g.f = min(1, (g.f || 0) + (g.on ? hypot(e.clientX - r.left - g.x, e.clientY - r.top - g.y) / 190 : 0)); g.x = e.clientX - r.left; g.y = e.clientY - r.top; if (g.k < .02) { g.mx = g.x; g.my = g.y; } g.on = 1; }, { passive: true }); sec.addEventListener('pointerleave', () => { g.on = 0; });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); vis = false; liga(); }); cv.addEventListener('webglcontextrestored', () => { W = Hh = 0; if (monta()) { vis = true; liga(); } });
  box.appendChild(cv); requestAnimationFrame(() => box.classList.add('live'));
}
