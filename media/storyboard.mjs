// storyboard.mjs: uma folha com o quadro final de cada tomada de docs/tomadas.json (recorte + legenda),
// para aprovar o roteiro antes da animação. Sai em out/lancamento/storyboard.png.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const FILME = path.join(AQUI, 'lancamento');
const { tomadas, celula: [cw, ch] } = JSON.parse(fs.readFileSync(path.join(FILME, 'docs/tomadas.json'), 'utf8'));
const W = 640, H = 360, K = W / 1920;
const quadro = (t) => {
  const [c, l, nc, nl] = t.ate;
  const s = Math.min(1920 / (nc * cw), 1080 / (nl * ch)) * K;
  const img = `file://${FILME}/assets/shots/${t.captura}.png`;
  const x = (W - nc * cw * s) / 2, y = (H - nl * ch * s) / 2;
  const texto = t.cartao
    ? `<div class="cartao"><b>${t.titulo}</b>${[].concat(t.comando).map((c) => `<code><span>claude</span>${c.slice(6)}</code>`).join('')}</div>`
    : `${t.titulo ? `<div class="tit">${t.titulo}</div>` : ''}<div class="leg">${t.legenda}</div>`;
  const fundo = t.cartao ? '' : `<div class="img" style="left:${x}px;top:${y}px;width:${nc * cw * s}px;height:${nl * ch * s}px;background:url(${img}) ${-c * cw * s}px ${-l * ch * s}px / auto no-repeat;background-size:${'IMGW'}"></div>`;
  return `<figure><div class="q">${fundo.replace("'IMGW'", '')}${texto}</div><figcaption>${t.n} · batidas ${t.batidas.join('–')} · ${(t.batidas[0] * 0.46875).toFixed(2)}–${(t.batidas[1] * 0.46875).toFixed(2)} s · ${t.captura}</figcaption></figure>`;
};
// tamanho natural das capturas, para escalar o fundo
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1980, height: 1000 } });
const tam = {};
for (const t of tomadas) {
  if (tam[t.captura]) continue;
  await page.goto(`file://${FILME}/assets/shots/${t.captura}.png`);
  tam[t.captura] = await page.evaluate(() => [document.images[0].naturalWidth, document.images[0].naturalHeight]);
}
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:D;src:url(file://${FILME}/fonts/display.ttf)}@font-face{font-family:U;src:url(file://${FILME}/fonts/ui.ttf)}
body{margin:0;padding:16px;background:#0c0a10;display:flex;flex-wrap:wrap;gap:16px;width:1980px;font-family:U;color:#aaa;font-size:13px}
figure{margin:0}.q{position:relative;width:${W}px;height:${H}px;background:#17141f;overflow:hidden}
.img{position:absolute}
.leg,.tit{position:absolute;left:${96 * K}px;font-family:D;color:#fff;background:#17141f;padding:2px 6px}
.leg{bottom:${70 * K}px;font-size:${46 * K}px}.tit{bottom:${140 * K}px;font-size:${110 * K}px;color:#d78787}
.cartao{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding-left:${96 * K}px;gap:${30 * K}px}
.cartao b{font-family:D;color:#fff;font-size:${96 * K}px}.cartao code{font-family:U;color:#d8cdb1;font-size:${38 * K}px}.cartao span{color:#d78787}
</style>${tomadas.map((t) => {
  const [iw] = tam[t.captura];
  const [c, l, nc, nl] = t.ate;
  const s = Math.min(1920 / (nc * cw), 1080 / (nl * ch)) * K;
  return quadro(t).replace('background-size:', `background-size:${iw * s}px auto;`);
}).join('')}`;
fs.mkdirSync(path.join(AQUI, 'out/lancamento'), { recursive: true });
fs.writeFileSync(path.join(AQUI, 'out/lancamento/storyboard.html'), html);
await page.goto('file://' + path.join(AQUI, 'out/lancamento/storyboard.html'));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(AQUI, 'out/lancamento/storyboard.png'), fullPage: true });
await browser.close();
console.log('out/lancamento/storyboard.png');
