// varredura.mjs: procura dados pessoais no texto de uma tela antes de ela virar PNG.
//
// Os padrões pessoais (usuário do sistema, nome da máquina, nome e e-mail do git global) são lidos
// na hora, desta máquina, e nunca gravados no repositório. Antes da busca saem do texto as
// ocorrências permitidas: o nome da conta junto dos repositórios públicos do vídeo.
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const PERMITIDOS = ['eusener/ec-studio-demo', 'eusener/ec-studio-claude'];

function gitGlobal(chave) {
  try {
    return execFileSync('git', ['config', '--global', chave], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Os padrões desta máquina: [rótulo, RegExp]. */
export function padroes() {
  const lista = [
    ['e-mail', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
    ['pasta pessoal', /\/home\//],
    ['plano da conta', /Claude (Pro|Max|Ultra|Team|Enterprise)\b/],
  ];
  const pessoais = [
    ['nome da máquina', os.hostname()],
    ['usuário do sistema', os.userInfo().username],
    ['nome do git', gitGlobal('user.name')],
    ['e-mail do git', gitGlobal('user.email')],
  ];
  for (const [rotulo, valor] of pessoais) {
    if (valor && valor.length >= 3) lista.push([rotulo, new RegExp(escapar(valor), 'i')]);
  }
  return lista;
}

/** As ocorrências no texto, depois de tirar as permitidas. Lista vazia = tela limpa. */
export function varrer(texto, lista = padroes()) {
  let limpo = texto;
  for (const p of PERMITIDOS) limpo = limpo.split(p).join(' ');
  const achados = [];
  limpo.split('\n').forEach((linha, i) => {
    for (const [rotulo, re] of lista) {
      if (re.test(linha)) achados.push({ linha: i + 1, rotulo });
    }
  });
  return achados;
}
