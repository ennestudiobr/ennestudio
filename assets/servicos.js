// ennestudio — Serviços: três teclas fotografadas (scripts/teclas/), a luz que acompanha o mouse e os sons da página.
(() => {
const o = document.querySelector('.tk'), sec = document.getElementById('servicos'), M = window.enneMove; if (!o || !M) return;
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)], calmo = M.calm;
const FOTOS = ['l0', 'l1', 'l2', 'l3', 'brasa', 'icone'].map(n => $('.tk-foto img', o).src.replace('prova', n));
// Sons calculados na hora, sem arquivo de áudio. O navegador só libera depois do primeiro clique, toque ou tecla na página.
// Clique dos serviços: um único toque de tecla, seco e curto (dois contatos quase juntos), sem a volta e sem eco.
const TIMBRES = {
  seco: { modos: [[1250, .8, .0042], [2150, 1, .0030], [3300, .55, .0020], [5100, .25, .0012]], corpo: 240, cg: .35, chia: .30 }, };
function ondaTecla(sr, t, s) {
  const n = sr * .06 | 0, x = new Float32Array(n), j = () => Math.random() * 2 - 1, k = .97 + s * .06, bate = (t0, amp, br) => { for (let i = t0 * sr | 0, q = 0; i < n; i++, q++) { const u = q / sr; let y = 0; for (const m of t.modos) y += m[1] * Math.sin(6.283 * m[0] * k * br * u) * Math.exp(-u / m[2]); y += t.cg * Math.sin(6.283 * t.corpo * k * u) * Math.exp(-u / .009) + t.chia * j() * Math.exp(-u / .0011); x[i] += amp * y * Math.min(1, u / .00025); } };
  bate(0, .45, 1.12); bate(.0052, 1, 1);
  let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= .75 / p * Math.min(1, (n - i) / (sr * .02)); return x;
}
function sonsEnne() {
  const AC = window.AudioContext || window.webkitAudioContext, mudo = { toca() {}, mao() {} }; if (!AC) return mudo;
  let ac = null, sai, tk = {}, at, ab, ag, nome = 'seco', ult = 0, quer = null;
  const buf = x => { const b = ac.createBuffer(1, x.length, ac.sampleRate); b.copyToChannel(x, 0); return b; }, solta = (b, v, pan = 0, rt = 1, corte = 0) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rt; g.gain.value = v; let u = s.connect(g); if (corte) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; u = u.connect(f); } if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; u = u.connect(p); } u.connect(sai); s.start(); };
  const teclas = () => tk[nome] || (tk[nome] = Array.from({ length: 11 }, (_, i) => buf(ondaTecla(ac.sampleRate, TIMBRES[nome], i / 10))));
  // tudo é preparado junto com a página; o primeiro toque só precisa ligar a saída
  const prepara = () => { if (ac) return; { ac = new AC(); ac.onstatechange = () => { const q = quer; quer = null; if (ac.state === 'running' && q && performance.now() - q[2] < 500) api.toca(q[0], q[1]); }; sai = ac.createGain(); sai.gain.value = .55; sai.connect(ac.destination); teclas(); const r = new Float32Array(ac.sampleRate * 2).map(() => Math.random() * 2 - 1); at = ac.createBufferSource(); at.buffer = buf(r); at.loop = true; ab = ac.createBiquadFilter(); ab.type = 'lowpass'; ab.Q.value = .2; ab.frequency.value = 420; ag = ac.createGain(); ag.gain.value = 0; at.connect(ab).connect(ag).connect(sai); at.start(); } };
  const libera = () => { prepara(); if (ac.state !== 'running') ac.resume().catch(() => {}); };
  // depois de recarregar, alguns navegadores já deixam o som ligado: tenta sem esperar o primeiro toque
  const cedo = () => setTimeout(libera, 150); document.readyState === 'complete' ? cedo() : addEventListener('load', cedo, { once: true });
  for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) addEventListener(e, libera, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  const api = {
    toca(tipo, s = .5) { if (!ac) return; if (ac.state !== 'running') { quer = [tipo, s, performance.now()]; return; } const t = ac.currentTime, v = { toca: .55, onda: .22, passa: .30, clique: .75 }[tipo] || .4; if (v < .5 && t - ult < .04) return; ult = t; const l = teclas(); solta(l[Math.random() * l.length | 0], v * (.9 + Math.random() * .2), (s - .5) * .3, 1 + (Math.random() - .5) * .04, v < .5 ? 2600 : 0); },
    mao(v, p) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime; ag.gain.cancelScheduledValues(t); ag.gain.setTargetAtTime(Math.pow(v, 1.4) * .085, t, .16); ag.gain.setTargetAtTime(0, t + .16, .38); ab.frequency.setTargetAtTime(300 + p * 220 + v * 380, t, .18); },
  };
  return api;
}
const som = sonsEnne();
// a mão nos fios: ao passar o mouse sobre o DNA ou a figura do topo, ouve-se só o atrito leve, sem notas
function maoNosFios(area, dentro, tom = 0) { let x = 0, y = 0, t = 0, ac = 0, prox = 30; area.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const n = performance.now(), d = Math.hypot(e.clientX - x, e.clientY - y), dt = n - t; x = e.clientX; y = e.clientY; t = n; if (dt > 160) { ac = 0; return; } const p = dentro(e.clientX, e.clientY); if (p === null) { ac = 0; return; } const v = Math.min(1, d / Math.max(8, dt) / 2.2); som.mao(v, p); }, { passive: true }); }
{ const s = document.querySelector('#sobre'), b = s && s.querySelector('.dna'); if (b) maoNosFios(s, (X, Y) => { const r = b.getBoundingClientRect(), E = Math.min(r.width * .8 / 9.6, r.height * .34), dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2, c = Math.cos(.14), q = Math.sin(.14), al = dx * c - dy * q, pe = dx * q + dy * c; return Math.abs(al) < E * 4.9 && Math.abs(pe) < E * 1.8 ? al / (E * 9.8) + .5 : null; });
  const h = document.querySelector('.hero'); if (h) maoNosFios(h, (X, Y) => { const f = h.querySelector('.figura'), g = f && f.__g; if (!g) return null; const r = f.getBoundingClientRect(), x = (X - r.left - g[0]) / g[2], y = (Y - r.top - g[1]) / g[2]; return Math.hypot(x / g[3], y / g[4]) < 1 ? .85 - (y / g[4] + 1) * .4 : null; }, -.08); }

// Três teclas fotografadas (render/): a página soma as seis luzes do estúdio e muda o peso de cada uma. FOTOS: faixa de luz em quatro posições, brasa e ícone aceso.
function teclasFoto(cv, { calmo }) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
  const VS = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}', FS = `precision highp float;varying vec2 u;uniform sampler2D A,B,C,D,E,I;uniform vec3 At,Pr,Su,Fl;uniform float M,T,G;
    vec3 luz(sampler2D s,vec2 p){vec3 c=pow(texture2D(s,p).rgb,vec3(2.2));return -log(max(vec3(.004),1.-c))/1.15;}
    void main(){float x=(u.x-.5)*3.04/.968,k=clamp(floor(x+.5),-1.,1.);vec3 e=vec3(k<-.5,abs(k)<.5,k>.5);float a=dot(e,At),p=dot(e,Pr),s=dot(e,Su),f=dot(e,Fl);vec2 c0=vec2(.5+k*.968/3.04,.5);
      vec2 q=c0+(u-c0)*(1.+p*.045);q.y+=(p*.012+(1.-s)*.10);
      vec3 l=luz(A,q)*exp(-pow((M+1.5)/.8,2.))+luz(B,q)*exp(-pow((M+.5)/.8,2.))+luz(C,q)*exp(-pow((M-.5)/.8,2.))+luz(D,q)*exp(-pow((M-1.5)/.8,2.));
      l*=(.20+.80*a)*(1.-.22*p);l+=luz(E,q)*(.14+(.72+.10*sin(T*1.1))*a+1.5*f);l+=luz(I,q)*(.03+(.62+.08*sin(T*1.7))*a+1.3*f);
      l*=2.35*G*s;l=1.-exp(-l);l=pow(l,vec3(1.28));vec3 c=pow(l,vec3(1./2.2));float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);gl_FragColor=vec4(max(vec3(0.),c+(r-.5)*.008*step(.012,c.r)),1.);}`;
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; } gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(p, n), u = {}; for (const n of ['At', 'Pr', 'Su', 'Fl', 'M', 'T', 'G']) u[n] = U(n); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  let prontas = 0; FOTOS.forEach((src, i) => { gl.uniform1i(U('ABCDEI'[i]), i); const im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (++prontas === FOTOS.length) { liga(); if (calmo) requestAnimationFrame(quadro); } }; im.src = src; });
  const n3 = v => [v, v, v], at = n3(0), pr = n3(0), vp = n3(0), ap = n3(0), su = n3(calmo ? 1 : 0), fl = n3(0); let pa = 0, mx = null, ax = -1.6, g = calmo ? 1 : 0, fo = 1, id = 0, vis = false, ant = 0;
  const quadro = t => { if (prontas < FOTOS.length) return; const w = cv.clientWidth, h = cv.clientHeight, q = Math.min(2, devicePixelRatio || 1); if (cv.width !== (w * q | 0) || cv.height !== (h * q | 0)) { cv.width = w * q | 0; cv.height = h * q | 0; gl.viewport(0, 0, cv.width, cv.height); } const dt = Math.min(.04, (t - ant) / 1000); ant = t; const s = v => calmo ? 1 : 1 - Math.exp(-dt * v);
    for (let i = 0; i < 3; i++) { at[i] += ((i === pa ? 1 : 0) - at[i]) * s(i === pa ? 6 : 3.4); vp[i] += ((ap[i] - pr[i]) * 900 - vp[i] * 36) * dt; pr[i] = calmo ? 0 : pr[i] + vp[i] * dt; su[i] += ((fo > .28 + i * .2 ? 1 : 0) - su[i]) * s(4.2); fl[i] *= Math.exp(-dt * 4.5); }
    ax += ((mx === null ? Math.sin(t * .00042) * 1.5 : mx) - ax) * s(mx === null ? 1.4 : 4); g += (Math.min(1, fo * 1.3) - g) * s(6);
    gl.uniform3fv(u.At, at); gl.uniform3fv(u.Pr, pr); gl.uniform3fv(u.Su, su); gl.uniform3fv(u.Fl, fl); gl.uniform1f(u.M, calmo ? -.5 : ax); gl.uniform1f(u.T, calmo ? 0 : t / 1000); gl.uniform1f(u.G, g); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const laco = t => { id = requestAnimationFrame(laco); quadro(t); }, liga = () => { const d = vis && !document.hidden && prontas === FOTOS.length && !calmo; if (d && !id) { ant = performance.now(); id = requestAnimationFrame(laco); } if (!d && id) { cancelAnimationFrame(id); id = 0; } };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; liga(); }, { rootMargin: '80px' }).observe(cv); document.addEventListener('visibilitychange', liga); addEventListener('resize', () => { if (calmo) requestAnimationFrame(quadro); }); cv.addEventListener('webglcontextlost', () => cv.closest('.tk').classList.add('sem3d'));
  return { vai(k) { pa = k; if (calmo) requestAnimationFrame(quadro); }, aperta(k, v) { ap[k] = v; if (v) fl[k] = .55; }, luz(x) { mx = x; }, forca(v) { fo = v; } };
}

// ---------- troca de serviço ----------
let mouse=false,at=0,mexeu=calmo,vis=false,tm=0,h=0;const foto=$('.tk-foto',o),fx=teclasFoto($('canvas',o),{calmo}),bs=$$('.tk-bs button',o),ts=$$('.tk-t',o);if(!fx)o.classList.add('sem3d');let entrou=calmo;const frase=()=>{if(entrou)M.writeLight($('.tk-frase',ts[at]),60)};new IntersectionObserver((e,io)=>{if(e[0].isIntersecting){entrou=true;o.classList.add('viu');frase();io.disconnect()}},{rootMargin:'0px 0px -12% 0px'}).observe($('.tk-txt',o));
if(!calmo&&fx)M.onRoll(()=>{const r=foto.getBoundingClientRect(),v=innerHeight,k=Math.max(0,Math.min(1,(v-r.top)/(v*.62)));fx.forca(k*k*(3-2*k));});
function gira(){clearTimeout(tm);if(vis&&!mexeu)tm=setTimeout(()=>usa((at+1)%3),5200)}
function usa(k,eu){if(eu)mexeu=true;if(k!==at){at=k;bs.forEach((b,i)=>b.setAttribute('aria-selected',i===k));ts.forEach((t,i)=>t.classList.toggle('on',i===k));frase();foto.style.setProperty('--k',k);fx&&fx.vai(k)}gira()}
const bate=(k,forte,mudo)=>{if(!mudo)som.toca('toca',.2+k*.3);if(fx){fx.aperta(k,1);setTimeout(()=>fx.aperta(k,0),forte?130:95)}};foto.style.setProperty('--k',0);
// toque: o som sai no fim do toque, sem depender do tipo que o navegador informa no clique (alguns celulares dizem "mouse")
let dedo=-1e9;
bs.forEach((b,i)=>{b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){clearTimeout(h);h=setTimeout(()=>{if(i!==at){usa(i,1)}else{mexeu=true;clearTimeout(tm)}bate(i)},60)}});b.addEventListener('pointerleave',()=>clearTimeout(h));b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')bate(i,1,1)});b.addEventListener('click',e=>{if(performance.now()-dedo>800&&(e.detail===0||e.pointerType!=='mouse'))bate(i,1);usa(i,1)});b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();const k=(i+d+3)%3;bs[k].focus();usa(k,1);bate(k)}}});
let x0=null,y0=0;foto.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});foto.addEventListener('touchend',e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;const b=bs.indexOf(e.target);if(b>=0&&Math.hypot(d,dy)<12){dedo=performance.now();bate(b,1);return}if(Math.abs(d)>40){const k=Math.max(0,Math.min(2,at+(d<0?1:-1)));if(k!==at){usa(k,1);bate(k)}}},{passive:true});
$$('a[data-of]',o).forEach(a=>a.onclick=()=>{const c=$('#'+a.dataset.of);if(c&&!c.checked)c.click()});
sec.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!fx)return;mouse=true;const r=foto.getBoundingClientRect();const X=(e.clientX-r.left)/r.width-.5,Y=(e.clientY-r.top)/r.height-.5;fx.luz(X*3.4);foto.style.setProperty('--ry',(Math.max(-1,Math.min(1,X*1.6))*5).toFixed(2)+'deg');foto.style.setProperty('--rx',(Math.max(-1,Math.min(1,Y))*-5).toFixed(2)+'deg')});sec.addEventListener('pointerleave',()=>{mouse=false;fx&&fx.luz(null);foto.style.setProperty('--ry','0deg');foto.style.setProperty('--rx','0deg')});
new IntersectionObserver(e=>{vis=e[0].isIntersecting;gira()},{threshold:.4}).observe(o);
})();
