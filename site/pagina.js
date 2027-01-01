/* A membrana (App/Pausa/Membrana.metal) em WebGL, o fantasminha (Nucleo/Fantasma.swift) em canvas
   e a rolagem que faz o dia passar. Sem bibliotecas e sem pedidos a outros endereços. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const limita = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const suave = (a, b, v) => { const u = limita((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const mistura = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t);
const T = JSON.parse($('#textos').textContent);
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Cores do dia (PaletaDoDia e TonsDoPersonagem) ----------
const MANHA = [[.56,.78,.96],[.80,.91,.93],[.84,.80,.97]];
const TARDE = [[.52,.74,.70],[.90,.85,.74],[.62,.68,.88]];
const NOITE = [[.95,.60,.40],[.64,.36,.54],[.30,.25,.50]];
const entre = (p, q, t) => p.map((c, i) => mistura(c, q[i], t));
const paleta = h => h < 14 ? entre(MANHA, TARDE, suave(11.5, 13.5, h)) : entre(TARDE, NOITE, suave(17.2, 17.8, h));
const clarear = (c, q) => c.map(v => v + (1 - v) * q);
const css = (c, a = 1) => `rgb(${c.map(v => Math.round(v * 255)).join(' ')}/${a})`;
const tons = ([a, b, c]) => ({
  claro: clarear(mistura(b, a, .25), .55), medio: clarear(mistura(a, c, .5), .32),
  denso: mistura(a, c, .6), tinta: [c[0] * .28, c[1] * .26, c[2] * .30] });

// ---------- Fantasminha ----------
function contorno(t, folego, w, h, { esticar = 0, olharX = 0, olharY = 0 } = {}) {
  // A barra dele nunca para; nos tamanhos pequenos ela ondula mais, para o movimento continuar visível
  const forte = 1.7 - .7 * suave(60, 200, w), PI2 = Math.PI * 2, LAT = 1.12, FUN = .27, VAR = .42, FLU = .05;
  const cheio = Math.min(w / 2, h / (1 + LAT + FUN * (1 + VAR) + 2 * FLU)) / 1.04;
  const r0 = cheio * (.88 + .12 * folego), r = r0 * (1 - .08 * esticar), lat = LAT * (1 + .9 * esticar);
  const flu = FLU * r0 * (.7 * Math.sin(PI2 * t / 4.3) + .3 * Math.sin(PI2 * t / 6.7 + 1));
  const cx = w / 2, base = h / 2 - r0 * (1 + LAT + FUN) / 2 + flu + r0 * (1 + LAT), cy = base - r * lat;
  const p = [];
  for (let k = 0; k <= 10; k++) { const a = Math.PI * (1 + k / 10); p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  for (const f of [1 / 3, 2 / 3, 1]) p.push([cx + r, cy + r * lat * f]);
  for (let k = 0; k < 3; k++) {
    const fundo = FUN * (1 + VAR * forte * Math.sin(PI2 * t / 4.6 - k * 1.7));
    for (const g of [25, 50, 75, 90, 105, 130, 155]) {
      const a = g * Math.PI / 180, u = (k + (1 - Math.cos(a)) / 2) / 3;
      const balanco = .055 * forte * Math.sin(PI2 * t / 5.3 - u * 4.8) * Math.sin(Math.PI * u);
      p.push([cx + r - 2 * r * u + r * balanco, base + r * fundo * Math.sin(a)]);
    }
  }
  p.push([cx - r, base]);
  for (const f of [2 / 3, 1 / 3]) p.push([cx - r, cy + r * lat * f]);
  const n = p.length, q = i => p[(i + n) % n], corpo = new Path2D();
  corpo.moveTo(...p[0]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    corpo.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c);
  }
  return { corpo, cx: cx + olharX * r * .07, cy: cy + olharY * r * .05, r, base };
}

function piscada(t) {                       // uma piscada lenta a cada 10 s, em momento sorteado
  const i = Math.floor(t / 10), s = Math.abs((Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1);
  const u = (t - (i * 10 + 2 + s * 6.8)) / 1.2;
  if (u <= 0 || u >= 1) return 0;
  return suave(0, 1, u < .4 ? u / .4 : 1 - (u - .4) / .6);
}

// O lembrete de piscar (CoreografiaDoLembrete.swift): -1 = o olho normal, 0 = um traço, 1 = o arco virado para cima. Duas piscadas e o olhinho feliz.
function olharDoPiscar(t) {
  let v = -1;
  for (const [em, para, dur] of [[.75, 0, .26], [1.06, -1, .26], [1.5, 0, .26], [1.81, -1, .26], [2.27, 1, .45]]) v += (para - v) * suave(em, em + dur, t);
  return v;
}
function bocejo(t) { const u = (t % 9 - 4) / 2.2; return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0; }
function temperar(cor, cansaco, animo) {            // cansado, um pouco sem cor; animado, um fio mais vivo
  const sat = 1 - .28 * cansaco + .18 * animo, luz = -.05 * cansaco;
  return Object.fromEntries(Object.entries(cor).map(([n, c]) => { const m = .213 * c[0] + .715 * c[1] + .072 * c[2]; return [n, c.map(v => limita(m + (v - m) * sat + luz))]; }));
}

function desenhar(f, t, cor) {
  const cansaco = limita(-(f.energia || 0)), animo = limita(f.energia || 0), sorriso = limita((animo - .55) / .15);
  if (f.energia) cor = temperar(cor, cansaco, animo);
  const { tela } = f, dpr = Math.min(devicePixelRatio || 1, 2);
  const L = tela.clientWidth, A = tela.clientHeight;
  if (!L || !A) return;
  if (tela.width !== Math.round(L * dpr) || tela.height !== Math.round(A * dpr)) {
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
  }
  const x = f.x ||= tela.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, L, A);
  const escala = f.escala ?? .86, w = L * escala, h = A * escala;      // folga para o brilho em volta
  x.translate((L - w) / 2, f.pousado ? A - h * 1.02 : (A - h) / 2);
  const g = contorno(t, f.folego ?? .5, w, h, { ...f, esticar: (f.esticar || 0) + .1 * animo }), aperto = f.olhar == null ? f.piscar ?? 0 : 0, tombo = (f.inclinar || 0) + 4 * cansaco;
  if (tombo) { x.translate(w / 2, g.base); x.rotate(tombo * Math.PI / 180); x.translate(-w / 2, -g.base); }
  if (aperto) { x.translate(w / 2, h); x.scale(1 + .02 * aperto, 1 - .035 * aperto); x.translate(-w / 2, -h); }

  const luz = x.createRadialGradient(w * .38, h * .32, 0, w * .38, h * .32, w * .62);
  luz.addColorStop(0, css(cor.claro)); luz.addColorStop(1, css(cor.medio));
  x.save(); x.shadowColor = css(cor.claro, .55); x.shadowBlur = w * .1 * dpr; x.fillStyle = luz; x.fill(g.corpo); x.restore();
  // Volume e borda luminosa: traços sobrepostos por dentro, no lugar do desfoque (o Safari não tem ctx.filter).
  x.save(); x.clip(g.corpo); x.lineJoin = 'round';
  x.strokeStyle = css(cor.denso, .075);
  for (let i = 1; i <= 10; i++) { x.lineWidth = w * .025 * i; x.stroke(g.corpo); }
  const fio = x.createLinearGradient(0, 0, w, h);
  fio.addColorStop(0, 'rgb(255 255 255/.27)'); fio.addColorStop(1, 'rgb(255 255 255/.05)');
  x.strokeStyle = fio;
  for (let i = 1; i <= 4; i++) { x.lineWidth = Math.max(w * .013 * i, .6); x.stroke(g.corpo); }
  x.restore();

  const o = limita(90 / w, 1, 1.6), r = g.r;
  x.strokeStyle = x.fillStyle = css(cor.tinta); x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  // Um olho só para tudo: na piscada a curva achata até virar um traço (e, no lembrete, vira para cima), sem mudar de tamanho nem de grossura
  const fecha = f.olhar == null ? aperto : 1 + f.olhar, meia = r * .11 * o, queda = r * .035 * o * cansaco;
  const curva = r * .07 * o * (1 - .7 * cansaco) * (1 - fecha), y = g.cy + r * (.22 + .05 * cansaco) + r * .035 * o * fecha;
  x.lineWidth = Math.max(r * .055 * o, 1);
  for (const s of [-1, 1]) { const ex = g.cx + s * r * .30 * Math.min(o, 1.25), q = -s * queda; x.moveTo(ex - meia, y + q); x.quadraticCurveTo(ex, y + curva * 2, ex + meia, y - q); }
  x.stroke();
  const solta = 1 - (f.folego ?? .5), boceja = calmo.matches ? 0 : cansaco * bocejo(t), yb = g.cy + r * (.22 + .22 * Math.min(o, 1.25));
  if (sorriso < 1) {
    x.globalAlpha = 1 - sorriso; x.beginPath();
    x.ellipse(g.cx, yb + r * .06 * boceja, r * o * (.055 + .02 * solta + .10 * boceja) / 2, r * o * (.045 + .03 * solta + .17 * boceja) / 2, 0, 0, 7);
    x.fill();
  }
  if (sorriso > 0) {
    const m = r * .095 * o, y = yb - r * .02;
    x.globalAlpha = sorriso; x.lineWidth = Math.max(r * .05 * o, 1); x.beginPath(); x.moveTo(g.cx - m, y); x.quadraticCurveTo(g.cx, y + r * .13 * o, g.cx + m, y); x.stroke();
  }
  x.globalAlpha = 1;
}

const fantasmas = {};
const olho = new IntersectionObserver(es => es.forEach(e => { fantasmas[e.target.dataset.fantasma].visivel = e.isIntersecting; }), { rootMargin: '80px' });
$$('[data-fantasma]').forEach((tela, i) => { fantasmas[tela.dataset.fantasma] = { tela, fase: i * 2.3 }; olho.observe(tela); });
fantasmas.b1.cor = tons(MANHA); fantasmas.b2.cor = tons(TARDE); fantasmas.b3.cor = tons(NOITE);   // um para cada parte do dia
for (const n of ['postura', 'visita']) fantasmas[n].tela.dataset.espia = '';

// ---------- Espiando do canto: as molas e os tempos do app (CoreografiaDoLembrete.programarEspiada) ----------
const mola = (m, alvo, rigidez, atrito, dt) => { for (let i = 0; i < 4; i++) { const h = dt / 4; m.v += ((alvo - m.x) * rigidez - m.v * atrito) * h; m.x += m.v * h; } };
class Espiada {
  constructor(f, tipo) { Object.assign(this, { f, tipo, t: 0, sobe: { x: 0, v: 0 }, torto: { x: 1, v: 0 }, fala: { x: 0, v: 0 }, saindo: false, acabou: false }); }
  get reta() { return this.tipo === 'postura' && this.t >= 1.9; }
  andar(dt) {
    this.t += dt; const { f, tipo, sobe, torto, fala } = this, reta = this.reta;
    mola(sobe, this.saindo ? 0 : reta ? 1 : tipo === 'postura' ? .8 : .95, tipo === 'piscar' ? 26 : reta ? 34 : 16, tipo === 'piscar' ? 10.2 : reta ? 8.6 : 8, dt);
    mola(torto, tipo === 'piscar' ? .45 : reta ? 0 : 1, 26, 8, dt);
    mola(fala, this.saindo ? 0 : +(this.t >= .55), 40, 12.6, dt);
    if (this.saindo && sobe.x < .01 && fala.x < .01) this.acabou = true;
    f.olhar = tipo === 'piscar' ? olharDoPiscar(this.t - .45) : null;
    this.pousar();
  }
  // A caixa do corpo é 86% da tela do desenho; em 0 nem o brilho em volta da cabeça passa da borda
  pousar(sobe = this.sobe.x, torto = this.torto.x) {
    const { f } = this, A = f.tela.clientHeight, w = A * .86, g = contorno(0, .6, w, w), alto = (A - w) / 2 + g.cy - g.r;
    f.tela.style.transform = `translateY(${(A - alto + .115 * w - .837 * w * sobe).toFixed(1)}px)`; f.inclinar = -6 * torto;
  }
}

// ---------- Cursor: só o rosto do fantasminha grande o acompanha ----------
const rato = { forca: 0, visto: -9e9, px: 0, py: 0 };
addEventListener('pointermove', e => { rato.px = e.clientX; rato.py = e.clientY; rato.visto = performance.now(); }, { passive: true });
function andarRato(agora, dt) {
  const alvo = !calmo.matches && agora - rato.visto < 1800 ? 1 : 0;
  rato.forca += (alvo - rato.forca) * (1 - Math.exp(-dt * (alvo ? 4 : 1.4)));
}
function olhar(f, dt) {
  const r = f.tela.getBoundingClientRect(), k = 1 - Math.exp(-dt * 4);
  const dx = (rato.px - r.left - r.width / 2) / innerWidth * 2, dy = (rato.py - r.top - r.height / 2) / innerHeight * 2;
  f.olharX = (f.olharX || 0) + (limita(dx, -1, 1) * rato.forca - (f.olharX || 0)) * k;
  f.olharY = (f.olharY || 0) + (limita(dy, -1, 1) * rato.forca - (f.olharY || 0)) * k;
}

// ---------- Membrana ----------
const gl = $('#membrana').getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
let pintar = () => {};
if (gl) {
  const FRAG = `precision highp float;
uniform vec2 tam;uniform float t,folego,noite;uniform vec3 a,b,c;
float al(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 campoCor(vec2 q,float t,vec3 a,vec3 b,vec3 c){
 float x=smoothstep(-.7,.7,q.x+.25*sin(q.y*1.7+t*.05)),y=smoothstep(-.6,.6,q.y+.2*sin(q.x*1.3-t*.04));
 return mix(mix(a,b,x),c,y*.65);}
void main(){
 vec2 pos=vec2(gl_FragCoord.x,tam.y-gl_FragCoord.y);
 vec2 p=(pos-tam*.5)/min(tam.x,tam.y);
 vec2 w=p+.035*vec2(sin(p.y*5.+t*.13),sin(p.x*4.-t*.11));
 float campo=0.;vec2 g=vec2(0.);
 for(int i=0;i<5;i++){float f=float(i);
  vec2 ce=vec2(.48*sin(t*(.031+.007*f)+f*1.9),.30*cos(t*(.027+.006*f)+f*2.7));
  ce*=max(vec2(1.),tam/min(tam.x,tam.y)*.8);
  float r=(.20+.045*sin(t*.11+f*1.3))*(1.+.10*folego);
  vec2 d=w-ce;float d2=dot(d,d)+.0004,k=r*r/d2;campo+=k;g+=-2.*k*d/d2;}
 vec2 n=g/(length(g)+1.);
 float dentro=smoothstep(.94,1.10,campo),borda=exp(-pow(abs((campo-1.)*5.),2.));
 vec2 q=p+n*.06*borda;
 vec3 fora=campoCor(p,t,a,b,c),liq=campoCor(q*.8+vec2(.3,-.2),t+30.,c,a,b);
 liq=mix(liq,liq*.82+.18*(a+b+c)/3.,.5);
 vec3 cor=mix(fora,liq,dentro);
 float luz=clamp(dot(normalize(n+vec2(.0001)),normalize(vec2(-.6,-.8))),0.,1.);
 cor+=borda*(.06+.14*luz);
 cor*=mix(.88,1.,smoothstep(.95,.25,length(p)));
 cor*=mix(vec3(1.),vec3(.58,.40,.66),noite);                       // de noite, mais escura que no app: há texto por cima
 cor+=(al(floor(pos))-.5)*.022;
 gl_FragColor=vec4(clamp(cor,0.,1.),1.);}`;
  const prog = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['tam', 't', 'folego', 'noite', 'a', 'b', 'c'].map(n => [n, gl.getUniformLocation(prog, n)]));
    pintar = (t, folego, noite, cores) => {
      const tela = gl.canvas, e = .75, W = Math.round(tela.clientWidth * e), H = Math.round(tela.clientHeight * e);
      if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; gl.viewport(0, 0, W, H); }
      gl.uniform2f(u.tam, W, H);
      gl.uniform1f(u.t, t); gl.uniform1f(u.folego, folego); gl.uniform1f(u.noite, noite);
      gl.uniform3fv(u.a, cores[0]); gl.uniform3fv(u.b, cores[1]); gl.uniform3fv(u.c, cores[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const faixa = Math.round(barra.clientHeight * e);            // a faixa de cima da membrana, no mesmo lugar em que ela está atrás da barra
      if (fundo.width !== W || fundo.height !== faixa) { fundo.width = W; fundo.height = faixa; }
      fundoX.drawImage(tela, 0, 0, W, faixa, 0, 0, W, faixa);
    };
    const barra = $('.barra'), fundo = document.createElement('canvas'), fundoX = fundo.getContext('2d');
    fundo.setAttribute('aria-hidden', 'true'); barra.prepend(fundo); barra.classList.add('pintada');
  } else gl.canvas.hidden = true;
}

// ---------- A rolagem é o relógio ----------
let ultimaEscolha = -9e9, coresNoMeio = null, noiteNoMeio = 0, marcos = [], hora = 9.2, coresDeAgora = paleta(9.2), noiteDeAgora = 0;
const cena = $('#como'), postura = $('#postura');
const topo = el => el.getBoundingClientRect().top + scrollY;
function medir() { marcos = $$('[data-hora]').map(el => ({ y: topo(el) + el.offsetHeight / 2, h: +el.dataset.hora })); }
function lerHora() {
  const y = scrollY + innerHeight / 2;
  if (y <= marcos[0].y) return marcos[0].h;
  for (let i = 1; i < marcos.length; i++) if (y < marcos[i].y) {
    const a = marcos[i - 1], b = marcos[i]; return a.h + (b.h - a.h) * (y - a.y) / (b.y - a.y);
  }
  return marcos.at(-1).h;
}
new ResizeObserver(medir).observe(document.body); medir();

function copiarMembrana(tela, x) {
  const W = Math.round(tela.clientWidth * .75), H = Math.round(tela.clientHeight * .75);
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  if (gl) x.drawImage(gl.canvas, 0, 0, W, H); else { x.fillStyle = css(coresDeAgora[1]); x.fillRect(0, 0, W, H); }
}

// ---------- O app em dez segundos: toca sozinho, mudo, enquanto está à vista; as legendas são da página, na língua dela ----------
const clipe = $('#clipe'), parar = $('#parar'), legendas = $$('.legendas li'), TEMPOS = [0, 2.1, 4, 7.7];
const quieto = () => calmo.matches || navigator.connection?.saveData;
let parou = false, clipeVisto = false, inteiro = false;
const tocar = () => { if (clipeVisto && !parou && !quieto()) clipe.play().catch(() => {}); else clipe.pause(); };
new IntersectionObserver(es => { clipeVisto = es.at(-1).isIntersecting; if (!inteiro) tocar(); else if (!clipeVisto) clipe.pause(); }, { threshold: .3 }).observe(clipe);
parar.addEventListener('click', () => { if (clipe.paused) { parou = false; clipe.play(); } else { parou = true; clipe.pause(); } });
for (const e of ['play', 'pause']) clipe.addEventListener(e, () => parar.setAttribute('aria-pressed', clipe.paused));
parar.setAttribute('aria-pressed', true);
$('#inteiro').addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); inteiro = true;
  clipe.innerHTML = ''; clipe.src = e.currentTarget.href; clipe.loop = clipe.muted = false; clipe.controls = true;
  parar.hidden = $('#legendas').hidden = true; e.currentTarget.closest('p').hidden = true; clipe.play().catch(() => {}); clipe.focus();
});
function legendar() {
  const t = clipe.currentTime || (clipe.paused ? 5.6 : 0), n = TEMPOS.findLastIndex(x => t >= x);       // parado, a legenda é a da capa
  legendas.forEach((l, i) => l.classList.toggle('agora', i === n));
}

// ---------- Postura: ele sobe devagar pela tela, se estica e segue para cima, como no Mac; a frase se endireita com ele ----------
const palavra = $('#palavra'); let letras = [], frase = -1, letra = 'torta', letraDesde = 0, espia = null, voltas = 0, folga = .3;
const balao = $('#balao');
function escreverFrase() {
  frase = (frase + 1) % T.frases.length; balao.textContent = T.frases[frase];
  palavra.innerHTML = [...T.frases[frase]].map(l => `<span aria-hidden="true">${l === ' ' ? '&nbsp;' : l}</span>`).join('');
  letras = [...palavra.children]; caber();
}
function caber() {
  palavra.style.fontSize = '100px';
  const w = letras.reduce((s, l) => s + l.offsetWidth, 0);
  palavra.style.fontSize = Math.min(palavra.clientWidth / w * 97, palavra.clientHeight * .86, 190) + 'px';
}
escreverFrase(); addEventListener('resize', caber);
$('#outra').addEventListener('click', () => {
  if (calmo.matches) { letraDesde = performance.now(); return escreverFrase(); }
  voltas = 0; folga = .15; if (espia) espia.saindo = true;
});
const monitor = $('#monitor');
function animarPostura(agora, dt) {
  const f = fantasmas.postura;
  // Vale a partir da frase, e não da telinha: no celular a telinha fica bem mais embaixo, e a frase esperava parada
  const dentro = palavra.getBoundingClientRect().top < innerHeight * .8 && monitor.getBoundingClientRect().bottom > innerHeight * .15;
  if (calmo.matches) {                                              // com "reduzir movimento", nada anda: uma frase dá lugar à outra
    new Espiada(f, 'postura').pousar(1, 0);
    let s = (agora - letraDesde) / 1000;
    if (s > 5) { if (letraDesde && dentro) escreverFrase(); letraDesde = agora; s = 0; }
    palavra.style.opacity = balao.style.opacity = limita(Math.min(s, 5 - s) / .5);
    return;
  }
  if (!dentro && voltas > 4) { voltas = 0; if (espia) espia.saindo = true; }      // quem volta à seção vê de novo
  if (!espia && dentro && voltas < 5 && (folga -= dt) <= 0) {
    if (voltas++ || letra !== 'torta') { letra = 'cai'; letraDesde = agora; }
    espia = new Espiada(f, 'postura');
  }
  if (espia) {
    espia.andar(dt);
    if (espia.reta && letra === 'torta') { letra = 'sobe'; letraDesde = agora; }
    if (espia.t > 6.5 && voltas < 5) espia.saindo = true;             // na última volta ele fica
    balao.style.opacity = limita(espia.fala.x); balao.style.transform = `translateY(${(10 * (1 - espia.fala.x)).toFixed(1)}px)`;
    if (espia.acabou) { espia = null; folga = Math.min(folga, 0) + .5; }
  } else { new Espiada(f, 'postura').pousar(0); balao.style.opacity = 0; }
  const e = (agora - letraDesde) / 1000;
  let s = letra === 'torta' ? 0 : letra === 'reta' ? 1 : letra === 'sobe' ? suave(0, 1.6, e) : 1 - suave(0, .8, e);
  if (letra === 'sobe' && e > 1.6) letra = 'reta';
  if (letra === 'cai' && e > .8) { escreverFrase(); letra = 'torta'; s = 0; }
  const q = 1 - s, n = letras.length - 1;
  letras.forEach((l, i) => { const u = i / n; l.style.transform = q ? `translateY(${(u * u * .34 * q).toFixed(3)}em) rotate(${(u * 24 * q).toFixed(2)}deg)` : ''; });
}

// ---------- Teste da digitação: a página dá o exemplo até a pessoa escrever ----------
const teste = $('#teste'), recado = $('#recado'), campo = $('#frase'); let espera, volta, tocado = false, visto = false;
const dizer = (texto, descansa) => { escrever(recado, texto); teste.classList.toggle('descansa', !!descansa); };
const escrever = (el, s) => { if (el.textContent !== s) el.textContent = s; };
new IntersectionObserver(es => { visto = es[0].isIntersecting; }, { threshold: .4 }).observe(teste);
const dormir = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  if (calmo.matches) { campo.placeholder = T.demo; return; }
  for (let volta = 0; volta < 3 && !tocado; volta++) {
    while (!visto) await dormir(300);
    for (let i = 1; i <= T.demo.length && !tocado; i++) { campo.placeholder = T.demo.slice(0, i); dizer(T.espero); await dormir(45 + 70 * Math.random()); }
    await dormir(2600); if (tocado) break;
    dizer(T.longe, true); await dormir(4200); if (tocado) break;
    dizer(T.continue_); await dormir(1800);
  }
})();
campo.addEventListener('focus', () => { if (!tocado) { tocado = true; campo.placeholder = ''; recado.setAttribute('role', 'status'); dizer(T.aqui); } });
campo.addEventListener('input', () => {
  clearTimeout(espera); clearTimeout(volta); dizer(T.espero);
  espera = setTimeout(() => { dizer(T.longe, true); volta = setTimeout(() => dizer(T.continue_), 7000); }, 3000);
});

// ---------- Do seu jeito: as cores escolhidas pintam a página ----------
const jeito = $('#jeito'), previa = $('#membrana-previa'), previaX = previa.getContext('2d');
const FIXAS = { manha: MANHA, tarde: TARDE, noite: NOITE }; let escolha = null;   // sem escolha, a rolagem é o relógio; depois de um clique, a cor fica na página toda
$$('[name=cor]').forEach(i => i.addEventListener('change', () => { escolha = i.value; ultimaEscolha = performance.now(); }));
// "Acompanhar o horário" usa a hora de quem visita, com as mesmas faixas do app (PaletaDoDia.swift)
function doHorario(h) {
  const [p, q, t] = h < 5 || h >= 18 ? [NOITE, NOITE, 0] : h < 6 ? [NOITE, MANHA, h - 5] : h < 11 ? [MANHA, MANHA, 0]
    : h < 12 ? [MANHA, TARDE, h - 11] : h < 17 ? [TARDE, TARDE, 0] : [TARDE, NOITE, h - 17];
  const maior = t < .5 ? p : q;
  return { cores: entre(p, q, t), parte: Object.keys(FIXAS).find(n => FIXAS[n] === maior) };
}
const horaDaqui = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function escreverNota() {
  const h = new Date().toLocaleTimeString(document.documentElement.lang, { hour: 'numeric', minute: '2-digit' });
  const parte = T.partes[(escolha || 'horario') === 'horario' ? doHorario(horaDaqui()).parte : escolha];
  escrever($('#nota-cor'), ((escolha || 'horario') === 'horario' ? T.segue : T.fixa).replace('{h}', h).replace('{parte}', parte));
}
$$('[name=cor]').forEach(i => i.addEventListener('change', escreverNota)); escreverNota(); setInterval(escreverNota, 20000);
// minutos entre pausas, de quantas em quantas vem a longa, segundos da curta e minutos da longa (RitmoPronto.swift; o Foco de 25 não mexe na longa, que fica na de fábrica)
const RITMOS = { suave: [40, 2, 20, 5], equilibrado: [20, 3, 20, 5], intenso: [15, 4, 20, 5], foco25: [25, 3, 30, 5], pomodoro: [25, 4, 300, 15] };
function mostrarRitmo() {
  const nome = $('[name=ritmo]:checked').value, [cada, longa, curta, dura] = RITMOS[nome], n = Math.floor(120 / cada), longas = Math.floor(n / longa);
  $('#previa-ritmo').textContent = T.ritmos[nome];
  escrever($('#nota-ritmo'), T.notaRitmo.replace('{cada}', T.ritmos[nome]).replace('{c}', n - longas).replace('{l}', T.longas[longas]).replace('{e}', dura)
    .replace('{d}', curta < 60 ? T.segundos.replace('{n}', curta) : T.minutos.replace('{n}', curta / 60)));
  $('#regua').innerHTML = `<span>${T.agora}</span><div>${Array.from({ length: n }, (_, i) => `<i class="${(i + 1) % longa ? '' : 'longa'}" style="left:${(i + 1) * cada / 1.2}%;animation-delay:${i * 60}ms"></i>`).join('')}</div><span>${T.duasHoras}</span>`;
}
$$('[name=ritmo]').forEach(i => i.addEventListener('change', mostrarRitmo)); mostrarRitmo();
$('#sugestao').addEventListener('input', e => { $('#previa-titulo').textContent = e.target.value || '\u00a0'; });
function pintarDia(dt) {
  const r = jeito.getBoundingClientRect();
  const dia = escolha && (escolha === 'horario' ? doHorario(horaDaqui()) : { cores: FIXAS[escolha], parte: escolha });
  const alvo = dia ? dia.cores : paleta(hora < 17.5 ? Math.min(hora, 17) : 20), noite = dia ? +(dia.parte === 'noite') : +(hora >= 17.5);
  // Dois filtros em sequência: a cor parte devagar e chega devagar, em cerca de 4 s (mais rápido se a pessoa acabou de escolher)
  const primeira = !coresNoMeio, k = primeira ? 1 : 1 - Math.exp(-dt * (performance.now() - ultimaEscolha < 3000 ? 4 : 1.3));
  coresNoMeio = entre(coresNoMeio || alvo, alvo, k); noiteNoMeio += (noite - noiteNoMeio) * k;
  coresDeAgora = entre(coresDeAgora, coresNoMeio, k); noiteDeAgora += (noiteNoMeio - noiteDeAgora) * k;
  if (r.top < innerHeight && r.bottom > 0) copiarMembrana(previa, previaX);
}

// ---------- Estatísticas de exemplo ----------
function mostrarAba(aba) {
  const d = T.est[aba], teto = aba === 'hoje' ? 60 : 24;
  $$('[data-aba]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
  $('#numeros').innerHTML = d.numeros.map((n, i) => `<div><dt>${T.est.nomes[i]}</dt><dd>${n}</dd></div>`).join('');
  $('#grafico-titulo').textContent = d.titulo; $('#chave').style.visibility = aba === 'hoje' ? 'hidden' : '';
  $('#grafico').setAttribute('aria-label', d.titulo + ': ' + d.rotulos.map((r, i) => `${r} ${d.barras[i].join(' + ')}`).join(', '));
  $('#grafico').innerHTML = [teto, teto / 2, 0].map(v => `<em style="bottom:${v / teto * 100}%">${v}</em>`).join('') +
    d.barras.map((b, i) => `<div><span style="animation-delay:${i * 45}ms">${b.map(v => `<i style="height:${v / teto * 100}%"></i>`).reverse().join('')}</span><small>${d.rotulos[i]}</small></div>`).join('');
}
$$('[data-aba]').forEach(b => b.addEventListener('click', () => mostrarAba(b.dataset.aba))); mostrarAba('semana');

// ---------- Água ----------
let copos = 4;
const gotas = $('#gotas');
gotas.innerHTML = Array(8).fill('<svg viewBox="0 0 17 21"><path d="M8.5 1.5C11 5.500 15 9 15 13a6.500 6.500 0 0 1-13 0C2 9 6 5.500 8.500 1.500Z"/></svg>').join('');
function mostrarCopos() {
  [...gotas.children].forEach((g, i) => g.classList.toggle('cheia', i < copos));
  $('#copos').textContent = copos < 8 ? T.copos.replace('{n}', copos) : T.meta;
  $('#bebi').disabled = copos >= 8;
}
$('#bebi').addEventListener('click', () => { copos = Math.min(copos + 1, 8); fantasmas.agua.feliz = performance.now(); mostrarCopos(); });
mostrarCopos();

// ---------- A pausa de 20 segundos ----------
const pausa = $('#pausa'), sair = $('#sair'), anel = $('#anel');
let inicioDaPausa = 0, chegada = Date.now(), quemAbriu;
$$('[data-pausa]').forEach(b => b.addEventListener('click', () => {
  quemAbriu = b; inicioDaPausa = performance.now() + 1200;
  $('#pausa-titulo').textContent = T.longe;
  $('#pausa-texto').textContent = T.longeTexto;
  sair.textContent = T.pular; document.body.classList.add('pausando');
  pausa.showModal(); $('#pausa-titulo').focus();
}));
sair.addEventListener('click', () => pausa.close());
pausa.addEventListener('close', () => { inicioDaPausa = 0; document.body.classList.remove('pausando'); quemAbriu?.focus({ preventScroll: true }); });
function andarPausa(agora) {
  const s = (agora - inicioDaPausa) / 1000;
  if (s >= 20) {
    if (sair.textContent !== T.voltar) {
      escrever($('#pausa-titulo'), T.fim);
      escrever($('#pausa-texto'), T.fimTexto);
      escrever($('#folego'), ''); escrever($('#conta'), '');
      sair.textContent = T.voltar; anel.style.strokeDashoffset = 0; chegada = Date.now();
    }
    return .5 + .5 * Math.sin(agora / 1600);
  }
  const c = Math.max(s, 0) % 10;
  escrever($('#folego'), c < 4 ? T.inspire : T.solte);
  escrever($('#conta'), '0:' + String(Math.ceil(20 - Math.max(s, 0))).padStart(2, '0'));
  anel.style.strokeDashoffset = 1 - limita(s / 20);
  return c < 4 ? suave(0, 4, c) : 1 - suave(4, 10, c);
}

// ---------- Visitas: como no Mac, ele espia do canto de baixo, avisa e desce ----------
// Só conta tempo com a página à vista; nunca durante a pausa, enquanto a pessoa escreve nem nas partes que já mostram um aviso.
const visita = $('#visita'), falaDaVisita = $('#visita p'); let ronda = null, quantas = 0, faltaVisita = 16, sobre = false, semVisitas = false;
try { semVisitas = sessionStorage.getItem('semVisitas') === '1'; } catch {}
const naTela = el => { const r = el.getBoundingClientRect(); return r.top < innerHeight * .8 && r.bottom > innerHeight * .2; };
const ocupada = () => pausa.open || document.activeElement?.matches('input[type=text],textarea') || naTela($('#inicio')) || naTela(cena) || naTela(postura) || naTela($('#pet')) || naTela($('#duvidas'));
const cobriria = () => $$('main :is(a,button,input,textarea,video)').some(el => { const r = el.getBoundingClientRect(); return r.width && r.bottom > innerHeight - 90 && r.top < innerHeight && r.right > innerWidth - 340; });   // não chega por cima de um botão
function recolher() {
  if (visita.contains(document.activeElement)) document.activeElement.blur();
  if (ronda) ronda.saindo = true; visita.inert = true;
}
visita.addEventListener('pointerenter', () => { sobre = true; }); visita.addEventListener('pointerleave', () => { sobre = false; });
$('#visita-fechar').addEventListener('click', () => { semVisitas = true; recolher(); try { sessionStorage.setItem('semVisitas', '1'); } catch {} });
addEventListener('keydown', e => { if (e.key === 'Escape' && ronda) recolher(); });
function andarVisita(dt) {
  if (!ronda) {
    if (semVisitas || quantas >= T.visitas.length || (faltaVisita -= dt) > 0 || ocupada() || cobriria()) return;
    const [texto, tipo] = T.visitas[quantas++];
    $('#visita-texto').textContent = texto; ronda = new Espiada(fantasmas.visita, tipo); ronda.dura = 0;
    visita.inert = false; visita.classList.add('aqui');
  }
  if (pausa.open || ocupada()) recolher();
  if (!sobre && !visita.contains(document.activeElement)) ronda.dura += dt;
  if (ronda.dura > (ronda.tipo === 'piscar' ? 5 : 6)) recolher();
  if (calmo.matches) {
    ronda.t += dt; ronda.pousar(1, 0); fantasmas.visita.olhar = null;
    mola(ronda.fala, +!ronda.saindo, 40, 12.6, dt); visita.style.opacity = limita(ronda.fala.x); falaDaVisita.style.opacity = 1; ronda.acabou = ronda.saindo && ronda.fala.x < .01;
  } else {
    ronda.andar(dt); falaDaVisita.style.opacity = limita(ronda.fala.x); falaDaVisita.style.transform = `translateY(${(10 * (1 - ronda.fala.x)).toFixed(1)}px)`;
  }
  if (ronda.acabou) { ronda = null; visita.classList.remove('aqui'); faltaVisita = 45; }
}

// ---------- Humor e pulos: as contas do app (HumorDoBoo.swift e PulosDoDia.swift) ----------
let energia = 0, pulos = 5;
function mostrarHumor() {
  escrever($('#humor-nome'), T.humores[energia <= -.6 ? 'cansado' : energia >= .7 ? 'animado' : 'sereno']);
  escrever($('#humor-pulos'), T.pulos[Math.min(pulos, 2)].replace('{n}', pulos));
  escrever($('#pular'), pulos ? T.pularBotao : T.urgente);
  $('#novo-dia').style.visibility = pulos < 5 || energia ? '' : 'hidden';
}
$('#pular').addEventListener('click', () => { energia = Math.max(energia - .34, -1); pulos = Math.max(pulos - 1, 0); mostrarHumor(); });
$('#descansar').addEventListener('click', () => { energia = Math.min(energia < 0 ? Math.min(energia + .5, .25) : energia + .25, 1); fantasmas.humor.feliz = performance.now(); mostrarHumor(); });
$('#novo-dia').addEventListener('click', () => { energia = 0; pulos = 5; mostrarHumor(); $('#pular').focus({ preventScroll: true }); });
mostrarHumor();

// ---------- Sistema: o botão de baixar e os passos seguem o computador da pessoa, ou o que ela escolher ----------
const ua = navigator.userAgent, celular = /Android|iPhone|iPad|Mobile/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
function escolherSistema(so) {
  $$('.dupla').forEach(d => {
    const item = d.querySelector(`.sistemas [data-so=${so}]`), botao = d.querySelector('.botao');
    d.querySelector('.para').textContent = item.querySelector('span').firstChild.data; botao.setAttribute('href', item.dataset.arquivo); botao.dataset.so = so;
    d.querySelector('.qual .maca').replaceWith(item.querySelector('.maca').cloneNode(true));
  });
  $('#requisitos').textContent = T.requisitos[so]; $('#beta').textContent = T.beta[so];
  $('.porque').hidden = !T.motivo[so]; $('#motivo').textContent = T.motivo[so] || '';
  $$('[data-passos]').forEach(p => { p.hidden = p.dataset.passos !== so; });
  $(`[name=so][value=${so}]`).checked = true;
}
$$('.sistemas button').forEach(a => a.addEventListener('click', () => escolherSistema(a.dataset.so)));
$$('[name=so]').forEach(i => i.addEventListener('change', () => escolherSistema(i.value)));
escolherSistema(celular ? 'mac' : /Windows/.test(ua) ? 'windows' : /Linux|X11/.test(ua) ? 'linux' : 'mac');
// O número da versão vem da última publicada (functions/versao.js). Sem resposta, vale o que está no HTML.
fetch('/versao').then(r => r.ok ? r.json() : null).then(v => {
  if (/^\d+(\.\d+)+$/.test(v?.versao)) $$('[data-versao]').forEach(e => { e.textContent = v.versao; });
}).catch(() => {});
if (celular) {
  // No celular não há o que baixar: o botão manda o endereço para o computador, pelo menu de compartilhar ou copiando
  document.body.classList.add('celular');
  $('#beta').textContent = T.beta.celular; $('.porque').hidden = true; $('#requisitos').textContent = T.onde + '.';
  $$('.dupla .botao').forEach(a => {
    const acao = a.querySelector('.acao'), endereco = location.href.split('#')[0];
    acao.textContent = T.enviar; a.querySelector('.so-leitor').remove();
    a.removeAttribute('href'); a.removeAttribute('download'); a.setAttribute('role', 'button'); a.tabIndex = 0;
    const enviar = async () => {
      try { if (navigator.share) return await navigator.share({ title: 'BooBreak', url: endereco }); } catch (e) { if (e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(endereco); acao.textContent = T.copiado; } catch { acao.textContent = location.host; }
    };
    a.addEventListener('click', enviar);
    a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enviar(); } });
  });
} else {
  // Baixou: o caminho para o próximo passo aparece junto do botão, sem mexer na rolagem
  $$('.dupla .botao').forEach(a => a.addEventListener('click', () => { a.closest('.acoes, .chamada').querySelector('.baixou').hidden = false; }));
}

// ---------- Menu de sistemas no botão de baixar ----------
$$('.qual').forEach(b => {
  const menu = b.nextElementSibling, abrir = v => { menu.hidden = !v; b.setAttribute('aria-expanded', v); };
  b.addEventListener('click', () => abrir(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('button')) { abrir(false); b.focus({ preventScroll: true }); } });
  addEventListener('pointerdown', e => { if (!b.parentElement.contains(e.target)) abrir(false); });
  b.parentElement.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { abrir(false); b.focus(); } });
});

// ---------- Menu de línguas e "Por quê?": fecham com um clique fora ou com Esc ----------
for (const m of [$('.idioma'), $('.porque')]) {
  addEventListener('pointerdown', e => { if (!m.contains(e.target)) m.open = false; });
  m.addEventListener('keydown', e => { if (e.key === 'Escape' && m.open) { m.open = false; m.firstElementChild.focus(); } });
}
$('.porque a').addEventListener('click', () => { $('.porque').open = false; });

// ---------- Botões: a luz acompanha o cursor ----------
$$('.botao').forEach(b => b.addEventListener('pointermove', e => {
  const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px');
}));
// Um toque no fantasminha e ele se espreguiça
for (const n of ['inicio', 'baixar', 'humor']) fantasmas[n].tela.addEventListener('click', () => { fantasmas[n].feliz = performance.now(); });

// ---------- Modo pet: uma setinha pega o Boo e solta em outro canto; ele desce devagar e volta andando, como no app ----------
fantasmas.pet.pousado = true;
fantasmas.pet.tela.addEventListener('pointerenter', () => { fantasmas.pet.feliz = performance.now(); });
const telinha = fantasmas.pet.tela.parentElement;
telinha.insertAdjacentHTML('beforeend', '<svg class="seta" viewBox="0 0 20 28"><path d="M2 2v20l5-4.500 3.500 8 4-1.800-3.500-7.700H18Z"/></svg>');
const seta = telinha.lastElementChild;
function andarPet(f, agora, dt, parado) {
  const contente = !parado && f.feliz && agora - f.feliz < 1800, L = telinha.clientWidth, A = telinha.clientHeight;
  f.energia = (f.energia || 0) + (contente - (f.energia || 0)) * (1 - Math.exp(-dt * 7));
  let v = f.volta || 0;
  if (parado) v = 4.1;                                              // com "reduzir movimento", a cena fica parada com ele na mão
  else if (naTela(telinha) && !(contente && (v < 1 || v > 8))) v = f.volta = (v + dt) % 20;      // com carinho, ele para para aproveitar
  const leva = suave(2.7, 5.1, v), volta = suave(11, 17, v), solta = suave(5.5, 7.3, v), segura = suave(2.3, 2.6, v) - suave(5.4, 5.7, v);
  const passo = v > 11 && v < 17 ? Math.sin(Math.PI * (v - 11) / 6) : 0, ida = v > 2.7 && v < 5.1 ? Math.sin(Math.PI * (v - 2.7) / 2.4) : 0;
  const x = -(leva - volta) * L * .56, y = -suave(2.5, 4.3, v) * (1 - solta) * (A - 118) * .8;
  f.inclinar = 5 * passo + 9 * ida;
  if (!contente || y < -1) f.esticar = .1 * segura - (v > 7.1 ? .16 * Math.exp(-(v - 7.1) * 5) * Math.sin((v - 7.1) * 11) : 0);
  f.tela.style.transform = `translate(${x.toFixed(1)}px,${(y - 3 * Math.abs(passo * Math.sin(v * 5))).toFixed(1)}px)`;
  // A setinha chega, aperta, leva o Boo e vai embora
  const longe = 1 - suave(1, 2.2, v), sai = suave(5.9, 7.2, v), naMao = v < 5.5 ? y : -(A - 118) * .8;
  seta.style.opacity = suave(1, 1.5, v) - suave(6.5, 7.2, v);
  seta.style.transform = `translate(${((v < 5.5 ? x : -L * .56) - longe * L * .22 + sai * L * .16).toFixed(1)}px,${(naMao - longe * A * .3 + sai * A * .08).toFixed(1)}px) scale(${1 - .16 * segura})`;
}

// ---------- Topo: alguém trabalha, o Boo sobe no cantinho, dá um lembrete e desce. Um lembrete de cada vez ----------
const vida = fantasmas.inicio, fala = $('#fala'), linhas = $$('.vida .folha i');
let vez = 0, lembrete = null, intervalo = 1.2, escrito = .3;
function viver(f, agora, dt, parado) {
  if (!lembrete && (intervalo -= dt) <= 0) {
    const [texto, tipo] = T.vida[vez++ % T.vida.length];
    escrever(fala, texto); lembrete = new Espiada(f, tipo);
  }
  if (!lembrete) escrito = (escrito + dt / 14) % 1;                 // enquanto ele está lá, a pessoa para de escrever
  linhas.forEach((l, i) => { l.style.transform = `scaleX(${parado ? 1 : limita(escrito * 6.4 - i)})`; l.style.opacity = parado ? 1 : 1 - suave(.96, 1, escrito); });
  if (lembrete) {
    const l = lembrete, antes = l.t;
    if (parado) { l.t += dt; mola(l.fala, +!l.saindo, 40, 12.6, dt); l.acabou = l.saindo && l.fala.x < .01; } else l.andar(dt);
    if (l.tipo === 'agua' && antes < 2.4 && l.t >= 2.4 && !parado) f.feliz = agora;       // bebeu a água
    if (l.t > (l.tipo === 'postura' ? 5.2 : 4.4)) l.saindo = true;
    fala.style.opacity = limita(l.fala.x); fala.style.transform = parado ? '' : `translateY(${(10 * (1 - l.fala.x)).toFixed(1)}px)`;
    if (l.acabou) { lembrete = null; intervalo = parado ? .4 : 1.8; f.olhar = null; }
  }
  if (parado) new Espiada(f, 'postura').pousar(1, 0); else if (!lembrete) new Espiada(f, 'postura').pousar(0);
  const contente = !parado && f.feliz && agora - f.feliz < 1800;    // bebeu a água, ou ganhou carinho
  f.energia = (f.energia || 0) + (contente - (f.energia || 0)) * (1 - Math.exp(-dt * 7));
}

// ---------- Quadro a quadro ----------
let quadro = 0, antes = 0, ceu = '';
const barraDoNavegador = $('meta[name=theme-color]');
document.body.classList.add('viva');
// A cor atrás da membrana e a da barra do navegador no celular acompanham o dia aos poucos, junto com a página
function pintarCeu(cores, noite) {
  const c = css(cores[0].map((v, i) => (v + cores[1][i]) / 2 * (1 - noite * [.42, .6, .34][i])));
  if (c === ceu) return;
  ceu = c; document.body.style.backgroundColor = c; barraDoNavegador.content = c;
}
function andar(agora) {
  requestAnimationFrame(andar);
  const dt = limita((agora - antes) / 1000, .001, .05); antes = agora;
  andarRato(agora, dt); hora = lerHora();
  const parado = calmo.matches, t = parado ? 40 : 40 + agora / 1000;
  const c = t % 10, folegoLivre = parado ? .6 : c < 4 ? suave(0, 4, c) : 1 - suave(4, 10, c);
  const folego = inicioDaPausa ? andarPausa(agora) : folegoLivre;
  pintarDia(dt);
  andarVisita(dt);
  const cores = coresDeAgora, cor = tons(cores), noite = noiteDeAgora;
  document.body.classList.toggle('escuro', noite > .5); if (quadro % 4 === 0) pintarCeu(cores, noite);
  const m = Math.floor(hora * 60);
  escrever($('#relogio'), `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  const falta = Math.ceil(20 - (Date.now() - chegada) / 60000);
  escrever($('#falta'), falta > 0 ? T.testar : T.hora);
  if (quadro++ % 2 === 0 || Math.abs(noite - Math.round(noite)) > .01) pintar(t * 1.6, folego, noite, cores);   // a membrana é lenta: 30 quadros bastam
  if (!inicioDaPausa) { legendar(); animarPostura(agora, dt); }
  for (const [nome, f] of Object.entries(fantasmas)) {
    if (!f.visivel || (inicioDaPausa && nome !== 'pausa')) continue;
    f.folego = nome === 'pausa' ? folego : folegoLivre;
    f.piscar = parado ? 0 : piscada(t + f.fase);
    if (nome === 'piscar' || nome === 'b1') f.olhar = parado ? 1 : t % 6 < 5 ? olharDoPiscar(t % 6 - .3) : 1 - 2 * suave(5, 5.6, t % 6);
    if (nome === 'humor') f.energia = (f.energia || 0) + (energia - (f.energia || 0)) * (parado ? 1 : 1 - Math.exp(-dt * 4));
    if (f.feliz && !parado) {
      const d = (agora - f.feliz) / 900, pulinho = d < 1 ? Math.sin(d * Math.PI * 3) * (1 - d) ** 2 : 0;
      f.esticar = .32 * pulinho;
    }
    if (nome === 'pet') andarPet(f, agora, dt, parado);
    if (nome === 'inicio') viver(f, agora, dt, parado);
    if (!parado && (nome === 'inicio' || nome === 'baixar')) olhar(f, dt);
    if (nome === 'b3' && !parado) f.esticar = .22 * Math.max(0, Math.sin(t * .9)) ** 2;
    desenhar(f, parado ? 0 : t + f.fase, f.cor || cor);
  }
}
requestAnimationFrame(andar);
}

// O e-mail só é montado aqui, para os robôs de spam não o lerem no HTML
document.querySelectorAll('[data-correio]').forEach(a => { const e = a.dataset.correio + '@' + 'gmail.com'; a.textContent = e; a.href = 'mailto:' + e; });
