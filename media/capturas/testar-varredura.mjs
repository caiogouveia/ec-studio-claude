// testar-varredura.mjs: telas de teste para a varredura. Duas devem falhar sem PNG, uma deve passar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { gravarCena } from './cena.mjs';

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'varredura-'));
const telas = [
  ['pasta pessoal', `abrindo ${path.join('/home', 'fulano', 'projeto')}\n`, false],
  ['e-mail', 'autor: fulano@exemplo.com\n', false],
  ['nome da conta permitido', 'issues de eusener/ec-studio-demo\n', true],
];
const browser = await chromium.launch();
let falhas = 0;
for (const [nome, texto, devePassar] of telas) {
  const saida = path.join(pasta, nome.replace(/ /g, '-') + '.png');
  let passou = true, motivo = '';
  try {
    await gravarCena(browser, { nome, ansi: texto, textoPuro: texto, colunas: 60, saida });
  } catch (e) {
    passou = false; motivo = e.message;
  }
  const existe = fs.existsSync(saida);
  const ok = passou === devePassar && existe === devePassar;
  if (!ok) falhas++;
  console.log(`${ok ? 'ok' : 'FALHOU'}  ${nome}: ${passou ? 'gravou' : 'barrou'}, PNG ${existe ? 'existe' : 'não existe'}${motivo ? ` (${motivo})` : ''}`);
}
await browser.close();
fs.rmSync(pasta, { recursive: true, force: true });
process.exit(falhas ? 1 : 0);
