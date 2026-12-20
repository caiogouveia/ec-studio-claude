// conferir-cores.mjs: confere que o PNG de uma tela tem as cores da sequência ANSI.
//
//   node capturas/conferir-cores.mjs <tela.ansi> [colunas]
//
// Renderiza a tela inteira, escolhe 5 células coloridas (3 com fundo próprio, 2 com texto colorido em
// letras cheias) e compara a cor do pixel com o RGB da sequência. Sai com 1 se alguma diferir mais que 3.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { parse, toHtml, renderPng, coresDe, CELULA, TEMA } from './ansi.mjs';

const [arquivo, cols = '160'] = process.argv.slice(2);
const grade = parse(fs.readFileSync(arquivo, 'utf8'), Number(cols));
const png = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cores-')), 'tela.png');
const browser = await chromium.launch();
await renderPng(browser, toHtml(grade), png);

const celulas = grade.flatMap((linha, y) => linha.map((c, x) => ({ ...c, x, y, ...coresDe(c) })));
const comFundo = celulas.filter((c) => c.bg !== TEMA.fundo && c.ch === ' ');
const comTexto = celulas.filter((c) => c.ch === '█' || (c.negrito && /[A-Za-z]/.test(c.ch) && c.bg === TEMA.fundo && c.fg !== TEMA.texto));
const escolher = (lista, n) => Array.from({ length: Math.min(n, lista.length) }, (_, i) => lista[Math.floor((i * lista.length) / n)]);
const alvos = [...escolher(comFundo, 3).map((c) => ({ ...c, modo: 'fundo' })), ...escolher(comTexto, 2).map((c) => ({ ...c, modo: 'texto' }))];

const page = await browser.newPage();
await page.goto('file://' + png);
const { escala, largura: cw, altura: lh } = CELULA;
const amostras = await page.evaluate(({ alvos, escala, cw, lh }) => {
  const img = document.querySelector('img');
  const cv = document.createElement('canvas');
  cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return alvos.map((a) => {
    const x0 = a.x * cw * escala, y0 = a.y * lh * escala;
    const d = ctx.getImageData(x0, y0, cw * escala, lh * escala).data;
    if (a.modo === 'fundo') {
      const i = (((lh * escala) >> 1) * cw * escala + ((cw * escala) >> 1)) * 4;
      return [d[i], d[i + 1], d[i + 2]];
    }
    // texto: o pixel mais distante do fundo é o miolo da letra
    const bg = [1, 3, 5].map((k) => parseInt(a.bg.slice(k, k + 2), 16));
    let melhor = [0, 0, 0], dist = -1;
    for (let i = 0; i < d.length; i += 4) {
      const q = Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]);
      if (q > dist) { dist = q; melhor = [d[i], d[i + 1], d[i + 2]]; }
    }
    return melhor;
  });
}, { alvos, escala, cw, lh });
await browser.close();

let falhas = 0;
alvos.forEach((a, i) => {
  const esperado = a.modo === 'fundo' ? a.bg : a.fg;
  const rgb = [1, 3, 5].map((k) => parseInt(esperado.slice(k, k + 2), 16));
  const erro = Math.max(...rgb.map((v, k) => Math.abs(v - amostras[i][k])));
  if (erro > 3) falhas++;
  console.log(`linha ${a.y + 1} coluna ${a.x + 1} (${a.modo} '${a.ch}'): esperado ${esperado}, PNG rgb(${amostras[i].join(',')}) ${erro > 3 ? 'DIFERENTE' : 'ok'}`);
});
if (alvos.length < 5) { console.log(`só ${alvos.length} células coloridas na tela`); falhas++; }
process.exit(falhas ? 1 : 0);
