// ec-studio: vídeo de lançamento. Função pura do tempo: window.seek(t) pinta o quadro t (lib/motion.js).
// O tempo é em batidas (u) sobre a grade medida (beats.json, 128 bpm). O roteiro aprovado está em
// docs/tomadas.json (e, em tabela, em docs/shotlist.md): este arquivo só o executa.
//
// Só telas reais: cada tomada desenha uma captura de assets/shots/ com recorte, zoom e movimento.
// Os únicos elementos desenhados aqui são as legendas, o sublinhado coral e o cartão final.
import * as M from './lib/motion.js';

const { W, H, E, prog, lerp, springU, SPRING, font, layout, glyph, text, fill } = M;

const ROTEIRO = await fetch('docs/tomadas.json').then((r) => r.json());
const DURACAO = (await fetch('film.json').then((r) => r.json())).duration;
const TOMADAS = ROTEIRO.tomadas;
const [CW, CH] = ROTEIRO.celula;

// Guia de estilo: fundo do terminal, texto branco, um destaque só (o coral do painel).
const C = { fundo: '#17141f', texto: '#ffffff', claro: '#d8cdb1', coral: '#d78787' };
const DISPLAY = 'Display', UI = 'UI';
const MARGEM = 96;            // margem esquerda das legendas
const FAIXA = 190;            // altura reservada às legendas embaixo: o recorte se encaixa acima dela
const LEGENDA = 54;           // corpo da legenda: altura de x ~29 px (mínimo 22)

// Sons: cada "nome@batida" do roteiro vira um hit. sfx.mjs põe o som exatamente na batida.
const HITS = TOMADAS.flatMap((t) => t.som.map((s) => {
  const [nome, b] = s.split('@');
  const opts = { pop: { pitch: 'A5' }, bell: { pitch: 'E6' }, blip: { pitch: 'A5' }, whoosh: { len: 0.45 }, type: { len: 0.8, n: 6 }, sub: { len: 0.6 } }[nome];
  return [Number(b), `${t.n}: ${t.legenda ?? t.titulo}`, nome, ...(opts ? [opts] : [])];
})).sort((a, b) => a[0] - b[0]);

const tomadaEm = (u) => TOMADAS.find((t) => u >= t.batidas[0] && u < t.batidas[1]) ?? TOMADAS[TOMADAS.length - 1];

// ------------------------------------------------------------------ câmera sobre a captura

/** Escala e origem que encaixam o recorte [c, l, nc, nl] (em células) na área acima da faixa. */
function enquadra([c, l, nc, nl]) {
  const w = nc * CW, h = nl * CH;
  const s = Math.min(W / w, (H - FAIXA) / h);
  return { s, cx: c * CW + w / 2, cy: l * CH + h / 2 };
}

/** Zoom logarítmico de 'de' para 'ate' (s = a·(b/a)^p) com o centro acompanhando. */
function camera(t, u) {
  const b = enquadra(t.ate);
  if (!t.de) return b;
  const a = enquadra(t.de);
  const [u0, u1] = t.batidas;
  // o movimento ocupa do primeiro quarto da tomada até 70% dela; o fim fica parado para leitura
  const p = E.inOutCubic(prog(u, u0 + (u1 - u0) * 0.15, u0 + (u1 - u0) * 0.7));
  const s = a.s * (b.s / a.s) ** p;
  // o centro anda junto com a largura de vista (1/s): o zoom parece um dolly reto
  const q = Math.abs(a.s - b.s) < 1e-6 ? p : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s);
  return { s, cx: lerp(a.cx, b.cx, q), cy: lerp(a.cy, b.cy, q) };
}

function desenhaCaptura(ctx, img, cam, { clip } = {}) {
  const x0 = W / 2 - cam.cx * cam.s, y0 = (H - FAIXA) / 2 - cam.cy * cam.s;
  ctx.save();
  // a captura nunca entra na faixa das legendas
  // e corta numa divisa de linha, nunca no meio de uma linha de texto
  const linhas = Math.floor((H - FAIXA + 12 - y0) / (CH * cam.s));
  ctx.beginPath(); ctx.rect(0, 0, W, Math.min(H - FAIXA + 12, y0 + linhas * CH * cam.s)); ctx.clip();
  if (clip) { ctx.beginPath(); ctx.rect(...clip(x0, y0, cam.s)); ctx.clip(); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x0, y0, img.width * cam.s, img.height * cam.s);
  ctx.restore();
  return { x0, y0 };
}

/** Sublinhado coral sob [coluna, linha, largura] da captura, crescendo da esquerda a partir da batida. */
function marca(ctx, u, t, cam, origem) {
  if (!t.marca) return;
  const [c, l, n, b] = t.marca;
  const p = E.outCubic(prog(u, b, b + 0.75));
  if (p <= 0) return;
  const x = origem.x0 + c * CW * cam.s, y = origem.y0 + (l + 1) * CH * cam.s - 2;
  ctx.fillStyle = C.coral;
  ctx.fillRect(x, y, n * CW * cam.s * p, Math.max(4, 0.09 * CH * cam.s));
}

// ------------------------------------------------------------------ legendas

/** Palavras entrando de baixo, uma a uma, em mola; um bloco do fundo atrás para separar da tela. */
function legenda(ctx, u, str, u0, { size = LEGENDA, y = H - 74, cor = C.texto, peso = 700 } = {}) {
  const f = font(size, peso, DISPLAY);
  const L = layout(ctx, str, f, -0.01 * size);
  ctx.fillStyle = C.fundo;
  const k0 = springU(u, u0, SPRING.snappy);
  if (k0 > 0) ctx.fillRect(0, y - size * 1.05, (MARGEM + L.width + 40) * Math.min(1, k0 * 1.2), size * 1.5);
  let palavra = 0;
  L.glyphs.forEach((g) => {
    if (g.ch === ' ') { palavra++; return; }
    const k = springU(u, u0 + palavra * 0.25, SPRING.snappy);
    if (k <= 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y - size * 1.05, W, size * 1.5); ctx.clip();
    glyph(ctx, g.ch, MARGEM + g.cx, y + (1 - k) * size * 0.9, f, cor);
    ctx.restore();
  });
}

/** Começo da legenda: a tomada em que ela apareceu pela primeira vez (tomadas seguidas a repetem sem reanimar). */
function inicioDaLegenda(t) {
  let i = TOMADAS.indexOf(t);
  while (i > 0 && TOMADAS[i - 1].legenda === t.legenda) i--;
  return TOMADAS[i].batidas[0];
}

// ------------------------------------------------------------------ tomadas especiais

const PAINEL = 88;   // coluna do separador entre o chat e o painel nas capturas de tela inteira

/** Tomada 2: a captura abre do chat para a tela inteira, e o painel desliza da direita (a doca). */
function doca(ctx, u, t, IMG, cam) {
  const img = IMG[t.captura];
  const k = springU(u, t.batidas[0], SPRING.snappy);          // 0 → 1: painel entrando
  const desloc = (1 - k) * (img.width - PAINEL * CW) * cam.s;
  const o = desenhaCaptura(ctx, img, cam, { clip: (x0, y0, s) => [0, 0, x0 + PAINEL * CW * s, H] });
  ctx.save();
  ctx.translate(desloc, 0);
  desenhaCaptura(ctx, img, cam, { clip: (x0, y0, s) => [x0 + PAINEL * CW * s, 0, W, H] });
  ctx.restore();
  return o;
}

/** Cartão final: a doca recolhe (88–89), a tela escurece, a frase entra no 89 e os comandos no 90. */
function cartao(ctx, u, t, IMG) {
  fill(ctx, C.fundo);
  const img = IMG['agente-03'];
  const cam = enquadra([0, 0, 160, 41]);
  const k = springU(u, t.batidas[0], SPRING.snappy);
  const sai = k * (img.width - PAINEL * CW) * cam.s;
  const escuro = E.outCubic(prog(u, 88, 89.5));
  if (escuro < 1) {
    desenhaCaptura(ctx, img, cam, { clip: (x0, y0, s) => [0, 0, x0 + PAINEL * CW * s, H] });
    ctx.save(); ctx.translate(sai, 0);
    desenhaCaptura(ctx, img, cam, { clip: (x0, y0, s) => [x0 + PAINEL * CW * s, 0, W, H] });
    ctx.restore();
    ctx.fillStyle = C.fundo; ctx.globalAlpha = escuro; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
  legenda(ctx, u, t.titulo, 89, { size: 120, y: 450 });
  t.comando.forEach((cmd, i) => {
    const p = E.outQuint(prog(u, 90 + i * 0.5, 90.6 + i * 0.5));
    if (p <= 0) return;
    const y = 600 + i * 88 + (1 - p) * 30;
    ctx.globalAlpha = p;
    const f = font(54, 500, UI);
    text(ctx, 'claude', MARGEM, y, f, C.coral);
    ctx.font = f;
    text(ctx, cmd.slice(6), MARGEM + ctx.measureText('claude').width, y, f, C.claro);
    ctx.globalAlpha = 1;
  });
}

// ------------------------------------------------------------------ filme

M.film({
  fonts: [font(100, 700, DISPLAY), font(40, 500, UI)],
  images: Object.fromEntries([...new Set(TOMADAS.flatMap((t) => [t.captura, t.depois?.captura].filter(Boolean)).concat('agente-03'))]
    .map((n) => [n, `assets/shots/${n}.png`])),
  hits: HITS,
  draw(ctx, u, t_, IMG) {
    // Pôster: o vídeo acaba em 45 s, então um tempo depois disso pinta o quadro de 3,6 s
    // (batida 7,68: o nome sobre o chat e o painel) sem a legenda. film.json aponta "poster" para cá.
    const poster = t_ >= DURACAO;
    if (poster) u = 7.68;
    const t = tomadaEm(u);
    if (t.cartao) { cartao(ctx, u, t, IMG); return; }
    fill(ctx, C.fundo);
    const cam = camera(t, u);
    const nome = t.depois && u >= t.depois.batida ? t.depois.captura : t.captura;
    const soChat = t.n === 1 ? { clip: (x0, y0, s) => [0, 0, x0 + PAINEL * CW * s, H] } : {};
    const origem = t.n === 2 ? doca(ctx, u, t, IMG, cam) : desenhaCaptura(ctx, IMG[nome], cam, soChat);
    marca(ctx, u, t, cam, origem);
    if (t.titulo) legenda(ctx, u, t.titulo, t.batidas[0] + 0.5, { size: 150, y: H - 190, cor: C.coral });
    if (poster) return;
    const gancho = t.n === 1;
    legenda(ctx, u, t.legenda, gancho ? -0.25 : inicioDaLegenda(t), gancho ? { size: 92, y: H - 80 } : {});
  },
});
