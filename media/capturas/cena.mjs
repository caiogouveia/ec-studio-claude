// cena.mjs: grava uma cena (o recorte de uma tela do tmux) como PNG, só se a varredura passar.
import fs from 'node:fs';
import { parse, toHtml, renderPng } from './ansi.mjs';
import { varrer } from './varredura.mjs';

/** O texto puro do recorte, como ele vai aparecer no PNG. */
export function textoDoRecorte(textoPuro, r) {
  const linhas = textoPuro.replace(/\n$/, '').split('\n');
  return linhas.slice(r.linha, r.linha + r.linhas).map((l) => [...l].slice(r.coluna, r.coluna + r.colunas).join('')).join('\n');
}

/**
 * Varre o texto do recorte e, se estiver limpo, grava o PNG. Com ocorrência, lança um erro com a
 * linha e o tipo de cada uma (nunca o texto achado) e não grava nada.
 */
export async function gravarCena(browser, { nome, ansi, textoPuro, recorte, colunas, saida }) {
  const r = recorte ?? { linha: 0, coluna: 0, linhas: textoPuro.split('\n').length, colunas };
  const achados = varrer(textoDoRecorte(textoPuro, r));
  if (achados.length) {
    throw new Error(`cena ${nome}: dados pessoais na tela (${achados.map((a) => `linha ${a.linha}: ${a.rotulo}`).join('; ')}); nenhum PNG gravado`);
  }
  await renderPng(browser, toHtml(parse(ansi, colunas), r), saida);
  return saida;
}
