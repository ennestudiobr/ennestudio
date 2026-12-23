// Fundo do topo: um véu de luz atravessa a tela devagar e o mouse revela uma malha fina de linhas.
// WebGL puro, sem biblioteca. Sem WebGL, fica o degradê parado do style.css (.hero::before).
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'veu';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const RASTRO = 14; // pontos guardados do caminho do mouse
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
    uniform vec2 R;uniform float T,Q,Z;uniform vec3 P[${RASTRO}];
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float g(float x){return exp(-x*x);}
    // cor contínua: do preto ao vinho, brasa e âmbar, sem faixas
    vec3 cor(float v){float x=clamp(v,0.,1.1);return vec3(.0275)+vec3(.90*pow(x,1.25),.44*pow(x,2.5),.035*x*(1.-x)+.10*pow(x,4.));}
    // cortina de luz inclinada; enfraquece atrás dos textos e do menu
    float luz(vec2 u,float ar){
      vec2 a=vec2((u.x-.5)*ar,u.y-.5);
      vec2 w=a+.16*vec2(sin(a.y*2.3+T*.11)+.5*sin(a.y*4.1-T*.07+a.x*1.3),sin(a.x*1.9-T*.09)+.5*sin(a.x*3.3+T*.06+a.y*2.));
      float d=(w.x*.86+w.y*.50)/(ar>1.?1.:.62),e=d-.95*sin(.55+T*.07);
      float v=.80*g(e/.44)*(.62+.38*sin(d*5.2+w.y*3.+T*.10))+.30*g(e/.95);
      v=max(v*(.72+.40*smoothstep(.55,-.55,w.y)),0.);
      v=v<.6?v:.6+.26*(1.-exp(-(v-.6)/.26));
      float texto=ar>1.?smoothstep(.78,.42,u.x)*smoothstep(.10,.34,u.y):smoothstep(.12,.36,u.y);
      return v*mix(1.,ar>1.?.42:.38,texto)*mix(1.,.5,smoothstep(.82,.95,u.y));}
    // quanto o quadradinho está aceso: 0 a 1
    const float CEL=18.;
    float aceso(vec2 id,float ar){vec2 uc=(id+.5)*CEL*Q/R;float s=0.;
      for(int i=0;i<${RASTRO};i++){vec2 d=(uc-P[i].xy)*vec2(ar,1.);s=max(s,P[i].z*exp(-dot(d,d)*(ar>1.?34.:80.)));}
      float sorte=h(id+floor(Z));return s*(.7+.3*sin(T*1.1+sorte*40.));}
    void main(){
      vec2 u=gl_FragCoord.xy/R;float ar=R.x/R.y;vec3 c=cor(luz(u,ar));
      // linhas finas que formam quadradinhos no rastro do mouse
      vec2 p=gl_FragCoord.xy/Q/CEL,id=floor(p),f=fract(p)-.5,l=(.5-abs(f))*CEL;
      float dentro=aceso(id,ar);
      float lx=max(dentro,aceso(id+vec2(sign(f.x),0.),ar))*(1.-smoothstep(.5-.4/Q,.5+.4/Q,l.x));
      float ly=max(dentro,aceso(id+vec2(0.,sign(f.y)),ar))*(1.-smoothstep(.5-.4/Q,.5+.4/Q,l.y));
      c+=vec3(1.,.60,.30)*max(lx,ly)*.26;
      c+=(h(gl_FragCoord.xy+fract(T))-.5)/110.; // grão fino: evita faixas na tela
      gl_FragColor=vec4(c,1.);}`;

  const U = {};
  function monta() {
    const pr = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, fonte);
      gl.compileShader(s);
      gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, 'p');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['R', 'T', 'Q', 'Z', 'P']) U[k] = gl.getUniformLocation(pr, k);
    return true;
  }
  if (!monta()) return;
  hero.prepend(cv);

  const semente = Math.random() * 90;
  const m = { x: .5, y: .2, tx: .5, ty: .2, e: 0, te: 0 };
  const rastro = Array.from({ length: RASTRO }, () => [.5, .2, 0]);
  let nitidez = 1, salto = 1; // ajustados sozinhos em máquinas lentas
  let W = 0, H = 0;

  function desenha(t) {
    const w = hero.clientWidth, a = hero.clientHeight;
    if (!w || !a) return;
    const s = Math.min(1.5, devicePixelRatio, Math.sqrt(1.5e6 / (w * a))) * nitidez;
    if (W !== (w * s | 0) || H !== (a * s | 0)) { W = cv.width = w * s | 0; H = cv.height = a * s | 0; gl.viewport(0, 0, W, H); }
    gl.uniform2f(U.R, W, H);
    gl.uniform1f(U.T, t / 1000);
    gl.uniform1f(U.Q, H / a);
    gl.uniform1f(U.Z, semente);
    gl.uniform3fv(U.P, rastro.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    hero.classList.add('com-veu');
  }

  // movimento reduzido: a mesma luz, parada
  if (calm) {
    desenha(0);
    addEventListener('resize', () => desenha(0));
    return;
  }

  const move = (x, y) => {
    const r = hero.getBoundingClientRect();
    m.tx = (x - r.left) / r.width;
    m.ty = 1 - (y - r.top) / r.height;
    if (!m.te && m.e < .02) { m.x = m.tx; m.y = m.ty; } // começa onde o mouse entrou
    m.te = 1;
  };
  hero.addEventListener('pointermove', e => move(e.clientX, e.clientY), { passive: true });
  for (const ev of ['pointerleave', 'pointercancel']) hero.addEventListener(ev, () => { m.te = 0; });
  if (!fine) hero.addEventListener('pointerdown', e => { move(e.clientX, e.clientY); setTimeout(() => { m.te = 0; }, 700); }, { passive: true });

  // sem mouse: a malha passa uma vez pela parte de baixo, depois da abertura
  function apresenta() {
    const t0 = performance.now(), D = 5000;
    (function passo(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / D)), r = hero.getBoundingClientRect();
      move(r.left + r.width * (.1 + .8 * k), r.top + r.height * .86);
      if (k < 1) requestAnimationFrame(passo); else m.te = 0;
    })(t0);
  }
  let apresentou = fine;

  let visivel = true, id = 0, n = 0, t0 = 0, antes = 0, ultimo = 0, quadro = 0;
  function anima(t) {
    id = requestAnimationFrame(anima);
    if (!apresentou && hero.querySelector('.split.in')) { apresentou = true; setTimeout(apresenta, 1200); }
    m.x += (m.tx - m.x) * .14;
    m.y += (m.ty - m.y) * .14;
    m.e += (m.te - m.e) * .035;
    if (t - ultimo > 55) {
      ultimo = t;
      for (let i = RASTRO - 1; i > 0; i--) rastro[i] = [rastro[i - 1][0], rastro[i - 1][1], rastro[i - 1][2] * .93];
    }
    rastro[0] = [m.x, m.y, m.e];
    if (quadro++ % salto === 0) desenha(t);
    if (!t0) { t0 = t; n = 0; } else if (++n === 40) {
      const fps = 40000 / (t - t0);
      t0 = t; n = 0;
      if (t > 6000 && fps < 48) {
        if (nitidez > .6 && (!antes || fps > antes * 1.08)) { antes = fps; nitidez *= .85; }
        else if (fps < 30) salto = 3;
      }
    }
  }
  const liga = () => {
    const deve = visivel && !document.hidden;
    if (deve && !id) { t0 = 0; id = requestAnimationFrame(anima); }
    if (!deve && id) { cancelAnimationFrame(id); id = 0; }
  };
  new IntersectionObserver(e => { visivel = e[e.length - 1].isIntersecting; liga(); }).observe(hero);
  document.addEventListener('visibilitychange', liga);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); hero.classList.remove('com-veu'); visivel = false; liga(); });
  cv.addEventListener('webglcontextrestored', () => { W = H = 0; if (monta()) { visivel = true; liga(); } });
  liga();
})();
