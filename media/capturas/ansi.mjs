// ansi.mjs: transforma a tela de um tmux (capture-pane -e -p) em HTML e PNG.
//
// A tela vira uma grade de células na JetBrainsMono Nerd Font Mono do filme, com as cores da própria
// sequência ANSI: 24 bits, 256 cores, as 16 do tema (tema.json), negrito, esmaecido, itálico, sublinhado
// e invertido. O fundo e o texto padrão vêm do tema. O PNG sai do Chromium do Playwright em escala 2.
//
//   import { parse, toHtml, renderPng } from './ansi.mjs'
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const TEMA = JSON.parse(fs.readFileSync(path.join(AQUI, 'tema.json'), 'utf8'));
const FONTES = path.join(AQUI, '..', 'lancamento', 'fonts');

/** Medidas da grade, em px CSS (o PNG sai em escala 2). */
export const CELULA = { fonte: 15, largura: 9, altura: 20, escala: 2 };

const NIVEIS = [0, 95, 135, 175, 215, 255];
const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/** A cor de um índice da paleta de 256 cores (0–15 vêm do tema). */
export function cor256(n) {
  if (n < 16) return TEMA.cores[n];
  if (n < 232) {
    const i = n - 16;
    return hex(NIVEIS[Math.floor(i / 36)], NIVEIS[Math.floor(i / 6) % 6], NIVEIS[i % 6]);
  }
  const g = 8 + 10 * (n - 232);
  return hex(g, g, g);
}

/** Quantas células um caractere ocupa: 2 para os largos (CJK, emoji), 1 para o resto. */
export function largura(ch) {
  const c = ch.codePointAt(0);
  if (c >= 0x1100 && (c <= 0x115f || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3)
    || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xff60)
    || (c >= 0x1f300 && c <= 0x1faff) || (c >= 0x20000 && c <= 0x3fffd))) return 2;
  return 1;
}

const PADRAO = () => ({ fg: null, bg: null, negrito: false, fraco: false, italico: false, sublinhado: false, invertido: false });

function aplicarSgr(estado, params) {
  const p = params.length ? params : [0];
  for (let i = 0; i < p.length; i++) {
    const n = p[i];
    if (n === 0) Object.assign(estado, PADRAO());
    else if (n === 1) estado.negrito = true;
    else if (n === 2) estado.fraco = true;
    else if (n === 3) estado.italico = true;
    else if (n === 4) estado.sublinhado = true;
    else if (n === 7) estado.invertido = true;
    else if (n === 22) { estado.negrito = false; estado.fraco = false; }
    else if (n === 23) estado.italico = false;
    else if (n === 24) estado.sublinhado = false;
    else if (n === 27) estado.invertido = false;
    else if (n >= 30 && n <= 37) estado.fg = TEMA.cores[n - 30];
    else if (n >= 90 && n <= 97) estado.fg = TEMA.cores[n - 90 + 8];
    else if (n >= 40 && n <= 47) estado.bg = TEMA.cores[n - 40];
    else if (n >= 100 && n <= 107) estado.bg = TEMA.cores[n - 100 + 8];
    else if (n === 39) estado.fg = null;
    else if (n === 49) estado.bg = null;
    else if (n === 38 || n === 48) {
      const alvo = n === 38 ? 'fg' : 'bg';
      if (p[i + 1] === 5) { estado[alvo] = cor256(p[i + 2]); i += 2; }
      else if (p[i + 1] === 2) { estado[alvo] = hex(p[i + 2], p[i + 3], p[i + 4]); i += 4; }
    }
  }
}

/**
 * A tela em linhas de células `{ ch, fg, bg, negrito, fraco, italico, sublinhado, invertido }`.
 * Um caractere largo ocupa duas células: a segunda tem `ch: ''`.
 */
export function parse(texto, colunas) {
  const linhas = texto.replace(/\n$/, '').split('\n');
  const estado = PADRAO();
  return linhas.map((linha) => {
    const celulas = [];
    const re = /\x1b\[([0-9;:]*)([A-Za-z])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|([^\x1b]+)/gu;
    let m;
    while ((m = re.exec(linha))) {
      if (m[2] === 'm') aplicarSgr(estado, m[1] ? m[1].split(/[;:]/).map(Number) : []);
      else if (m[3]) {
        for (const ch of m[3]) {
          const w = largura(ch);
          celulas.push({ ch, ...estado });
          if (w === 2) celulas.push({ ...estado, ch: '' });
        }
      }
    }
    while (colunas && celulas.length < colunas) celulas.push({ ch: ' ', ...PADRAO() });
    return celulas;
  });
}

/** As cores finais de uma célula, com o invertido e o esmaecido aplicados. */
export function coresDe(c) {
  let fg = c.fg ?? TEMA.texto;
  let bg = c.bg ?? TEMA.fundo;
  if (c.invertido) [fg, bg] = [bg, fg];
  if (c.fraco) fg = mistura(fg, bg, 0.5);
  return { fg, bg };
}

function mistura(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return hex(...pa.map((v, i) => Math.round(v * (1 - t) + pb[i] * t)));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** HTML da grade. `recorte` = { linha, coluna, linhas, colunas } (contados de 0) limita o que entra. */
export function toHtml(grade, recorte) {
  const { fonte, largura: cw, altura: lh } = CELULA;
  const r = recorte ?? { linha: 0, coluna: 0, linhas: grade.length, colunas: Math.max(...grade.map((l) => l.length)) };
  const partes = [];
  for (let y = 0; y < r.linhas; y++) {
    const linha = grade[r.linha + y] ?? [];
    for (let x = 0; x < r.colunas; x++) {
      const c = linha[r.coluna + x];
      if (!c || c.ch === '') continue;
      const { fg, bg } = coresDe(c);
      const w = largura(c.ch) * cw;
      const estilo = [`left:${x * cw}px`, `top:${y * lh}px`, `width:${w}px`];
      if (bg !== TEMA.fundo) estilo.push(`background:${bg}`);
      if (c.ch !== ' ') {
        estilo.push(`color:${fg}`);
        if (c.negrito) estilo.push('font-weight:700');
        if (c.italico) estilo.push('font-style:italic');
        if (c.sublinhado) estilo.push('text-decoration:underline');
      } else if (bg === TEMA.fundo) continue;
      partes.push(`<i style="${estilo.join(';')}">${c.ch === ' ' ? '' : esc(c.ch)}</i>`);
    }
  }
  const url = (f) => 'file://' + path.join(FONTES, f);
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:UI;src:url(${url('ui.ttf')});font-weight:400}
@font-face{font-family:UI;src:url(${url('ui-bold.ttf')});font-weight:700}
html,body{margin:0;background:${TEMA.fundo}}
#t{position:relative;width:${r.colunas * cw}px;height:${r.linhas * lh}px;font:${fonte}px/${lh}px UI;font-variant-ligatures:none}
#t i{position:absolute;height:${lh}px;font-style:normal;text-align:center;white-space:pre;overflow:visible}
</style><div id="t">${partes.join('')}</div>`;
}

/** Grava o PNG do HTML com o Chromium do Playwright, em escala 2. Recebe um `browser` já aberto. */
export async function renderPng(browser, html, saida) {
  const page = await browser.newPage({ deviceScaleFactor: CELULA.escala, viewport: { width: 400, height: 300 } });
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'ansi-'));
  const arquivo = path.join(pasta, 'tela.html');
  fs.writeFileSync(arquivo, html);
  await page.goto('file://' + arquivo, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#t').screenshot({ path: saida, omitBackground: false });
  await page.close();
  fs.rmSync(pasta, { recursive: true, force: true });
}
