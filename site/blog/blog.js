/* O Boo do blog: o mesmo desenho do pagina.js, sem o resto da página inicial. Criado em 2026-12-30. */
{
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const limita = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const suave = (a, b, v) => { const u = limita((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const mistura = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t);
const MANHA = [[.56,.78,.96],[.80,.91,.93],[.84,.80,.97]];
const TARDE = [[.52,.74,.70],[.90,.85,.74],[.62,.68,.88]];
const NOITE = [[.95,.60,.40],[.64,.36,.54],[.30,.25,.50]];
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

// Só anda quando está à vista, a 30 quadros por segundo; com movimento reduzido, fica parado.
for (const tela of document.querySelectorAll('[data-boo]')) {
  const f = { tela, escala: .86 }, cor = tons({ manha: MANHA, tarde: TARDE, noite: NOITE }[tela.dataset.boo]);
  let visto = false, antes = 0;
  const quadro = agora => {
    if (!visto) return;
    if (agora - antes > 32) {
      antes = agora; const t = agora / 1000;
      f.piscar = calmo.matches ? 0 : piscada(t); f.folego = calmo.matches ? .5 : .5 - .5 * Math.cos(t * Math.PI / 4);
      desenhar(f, calmo.matches ? 1 : t, cor);
    }
    if (!calmo.matches) requestAnimationFrame(quadro);
  };
  new IntersectionObserver(es => { const v = es.at(-1).isIntersecting; if (v && !visto) { visto = v; antes = 0; requestAnimationFrame(quadro); } visto = v; }).observe(tela);
}
// A página inicial escolhe a língua pelo navegador; quem vem de um artigo continua na língua do artigo.
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[data-lingua]');
  if (a) try { localStorage.setItem('lingua', a.dataset.lingua); } catch { /* sem armazenamento, vale a do navegador */ }
});
}

// O e-mail só é montado aqui, para os robôs de spam não o lerem no HTML
document.querySelectorAll('[data-correio]').forEach(a => { const e = a.dataset.correio + '@' + 'gmail.com'; a.textContent = e; a.href = 'mailto:' + e; });
