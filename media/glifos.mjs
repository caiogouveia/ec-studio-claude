// glifos.mjs: confere que as fontes do filme têm os caracteres que ele usa.
// A fonte de interface precisa de todos os ícones de mods/ec-studio/hooks/icons.ts;
// a de título, das letras acentuadas do português.
import fs from 'node:fs';
import opentype from 'opentype.js';

const icons = fs.readFileSync(new URL('../mods/ec-studio/hooks/icons.ts', import.meta.url), 'utf8');
const strings = [...icons.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]);
const decode = (s) => s.replace(/\\u\{([0-9a-f]+)\}|\\u([0-9a-f]{4})/gi, (_, a, b) => String.fromCodePoint(parseInt(a ?? b, 16)));
const iconChars = new Set([...strings.map(decode).join('')].filter((c) => c.codePointAt(0) > 0x7f));
const pt = 'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ';

let falhas = 0;
for (const [arquivo, chars] of [['ui.ttf', iconChars], ['ui-bold.ttf', iconChars], ['ui.ttf', pt], ['display.ttf', pt]]) {
  const buf = fs.readFileSync(new URL(`lancamento/fonts/${arquivo}`, import.meta.url));
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const faltam = [...chars].filter((c) => font.charToGlyphIndex(c) === 0);
  falhas += faltam.length;
  console.log(`${arquivo}: ${[...chars].length} caracteres, ${faltam.length ? 'faltam ' + faltam.map((c) => 'U+' + c.codePointAt(0).toString(16)).join(' ') : 'todos presentes'}`);
}
process.exit(falhas ? 1 : 0);
