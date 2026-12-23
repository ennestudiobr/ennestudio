// Fundo do topo: um véu de luz atravessa a tela devagar. O preto domina; o laranja é só apoio.
// WebGL puro, sem biblioteca. Sem WebGL, fica o degradê parado do style.css (.hero::before).
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'veu';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
    uniform vec2 R;uniform float T;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float g(float x){return exp(-x*x);}
    // cor contínua: do preto ao vinho, brasa e âmbar, sem faixas; a potência segura a luz fraca no preto
    vec3 cor(float v){float x=pow(clamp(v,0.,1.1),1.9);return vec3(.0275)+vec3(.90*pow(x,1.25),.44*pow(x,2.5),.035*x*(1.-x)+.10*pow(x,4.));}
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
    void main(){
      vec2 u=gl_FragCoord.xy/R;float ar=R.x/R.y;vec3 c=cor(luz(u,ar));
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
    for (const k of ['R', 'T']) U[k] = gl.getUniformLocation(pr, k);
    return true;
  }
  if (!monta()) return;
  hero.prepend(cv);

  let nitidez = 1, salto = 1; // ajustados sozinhos em máquinas lentas
  let W = 0, H = 0;

  function desenha(t) {
    const w = hero.clientWidth, a = hero.clientHeight;
    if (!w || !a) return;
    const s = Math.min(1.5, devicePixelRatio, Math.sqrt(1.5e6 / (w * a))) * nitidez;
    if (W !== (w * s | 0) || H !== (a * s | 0)) { W = cv.width = w * s | 0; H = cv.height = a * s | 0; gl.viewport(0, 0, W, H); }
    gl.uniform2f(U.R, W, H);
    gl.uniform1f(U.T, t / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    hero.classList.add('com-veu');
  }

  // movimento reduzido: a mesma luz, parada
  if (calm) {
    desenha(0);
    addEventListener('resize', () => desenha(0));
    return;
  }

  let visivel = true, id = 0, n = 0, t0 = 0, antes = 0, quadro = 0;
  function anima(t) {
    id = requestAnimationFrame(anima);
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
