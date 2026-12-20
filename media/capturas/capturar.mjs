// capturar.mjs: captura as telas reais do ec-studio para o vídeo.
//
//   node capturas/capturar.mjs [cena ...]        (sem nomes: todas as cenas de cenas.json)
//
// Remonta o projeto de demonstração (demo.sh, ligado ao eusener/ec-studio-demo), abre o Claude Code com o
// ec-studio instalado num tmux de 160 × 45 sem barra de status, e com um --settings próprio, sem a linha de
// status do usuário. Para cada cena: aperta as teclas, espera a tela parar, confere a versão do painel,
// varre o texto do recorte (varredura.mjs) e grava o PNG em lancamento/assets/shots/<cena>.png.
//
// Antes de tudo confere que a versão instalada do ec-studio tem uma tag no remoto (ec-studio-v<versão>).
// As cenas da issue ao vivo apagam antes a issue ao vivo da captura anterior, se houver.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { gravarCena, textoDoRecorte } from './cena.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..');
const SHOTS = path.resolve(AQUI, '..', 'lancamento', 'assets', 'shots');
const CONFIG = JSON.parse(fs.readFileSync(path.join(AQUI, 'cenas.json'), 'utf8'));
const { repo: REPO, projeto: PROJETO, colunas: COLS, linhas: ROWS } = CONFIG;
const SOCKET = 'ec-studio-captura';
const ALVO = `${SOCKET}:0`;

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', ...opts });
const tmux = (...args) => run('tmux', ['-L', SOCKET, ...args]);
const tela = (cores = false) => tmux('capture-pane', '-p', ...(cores ? ['-e', '-N'] : []), '-t', ALVO);

/** A versão do ec-studio instalado pelo marketplace, e a conferência da tag no remoto. */
function versaoPublicada() {
  const lista = run('claude', ['plugin', 'list']);
  const m = lista.match(/ec-studio@ec-studio[\s\S]*?Version:\s*([0-9.]+)/);
  if (!m) throw new Error('o ec-studio não está instalado pelo marketplace (ec-studio@ec-studio)');
  const tag = `ec-studio-v${m[1]}`;
  const remoto = run('git', ['-C', RAIZ, 'ls-remote', '--tags', 'origin', tag]).trim();
  if (!remoto) throw new Error(`a versão instalada ${m[1]} não tem a tag ${tag} no remoto`);
  return m[1];
}

/** Espera a tela ficar igual em duas leituras seguidas. */
async function estavel(max = 15000) {
  let antes = '';
  const fim = Date.now() + max;
  while (Date.now() < fim) {
    await dormir(700);
    const agora = tela(true);
    if (agora === antes) return agora;
    antes = agora;
  }
  return antes;
}

async function ate(regex, max = 30000) {
  const re = new RegExp(regex);
  const fim = Date.now() + max;
  while (Date.now() < fim) {
    if (re.test(tela())) return;
    await dormir(400);
  }
  throw new Error(`a tela não mostrou /${regex}/ em ${max / 1000} s`);
}

/** Desce o cursor (j) até a linha do ❯ conter o texto. */
async function cursorAte(texto, max = 60) {
  for (let i = 0; i < max; i++) {
    if (tela().split('\n').some((l) => l.includes('❯') && l.includes(texto))) return;
    tmux('send-keys', '-t', ALVO, 'j');
    await dormir(350);
  }
  throw new Error(`o cursor não chegou a "${texto}"`);
}

/** Apaga as issues ao vivo de capturas anteriores (mesmo título, número acima das 3 do demo). */
function limparIssueAoVivo(titulo) {
  const lista = JSON.parse(run('gh', ['issue', 'list', '-R', REPO, '--state', 'all', '--json', 'number,title', '--limit', '100']));
  for (const i of lista.filter((i) => i.title === titulo && i.number > 3)) {
    run('gh', ['issue', 'delete', String(i.number), '-R', REPO, '--yes']);
    console.log(`  issue ao vivo anterior #${i.number} apagada`);
  }
}

async function passo(p) {
  if (p.teclas) for (const t of p.teclas) { tmux('send-keys', '-t', ALVO, t); await dormir(p.pausa ?? 500); }
  if (p.texto) { tmux('send-keys', '-t', ALVO, '-l', p.texto); await dormir(400); }
  if (p.espera) await dormir(p.espera);
  if (p.ate) await ate(p.ate, p.max);
  if (p.cursorAte) await cursorAte(p.cursorAte);
  if (p.limparIssueAoVivo) limparIssueAoVivo(p.limparIssueAoVivo);
  if (p.teclarAte) {
    // aperta a tecla até a tela mostrar o texto (para chegar a uma sub-aba sem depender da cena anterior)
    const re = new RegExp(p.teclarAte.ate);
    for (let i = 0; i < 8 && !re.test(tela()); i++) { tmux('send-keys', '-t', ALVO, p.teclarAte.tecla); await dormir(1500); }
    if (!re.test(tela())) throw new Error(`a tela não mostrou /${p.teclarAte.ate}/ apertando ${p.teclarAte.tecla}`);
  }
  if (p.seMostrar && new RegExp(p.seMostrar).test(tela())) {
    for (const t of p.entao) { tmux('send-keys', '-t', ALVO, t); await dormir(400); }
  }
}

/**
 * Uma série de capturas enquanto o agente trabalha: a cada `intervalo` ms grava <cena>-<n>.png, até a tela
 * mostrar `fim` ou chegar a `max`. Um quadro barrado pela varredura é pulado, sem parar a série.
 */
async function serie(browser, cena) {
  const { intervalo, max, fim } = cena.serie;
  const recorte = CONFIG.recortes[cena.recorte];
  for (let n = 1; n <= max; n++) {
    await dormir(intervalo);
    const ansi = tela(true);
    const textoPuro = tela();
    const nome = `${cena.nome}-${String(n).padStart(2, '0')}`;
    try {
      await gravarCena(browser, { nome, ansi, textoPuro, recorte, colunas: COLS, saida: path.join(SHOTS, `${nome}.png`) });
      fs.writeFileSync(path.join(SHOTS, `${nome}.txt`), textoDoRecorte(textoPuro, recorte) + '\n');
      console.log(`ok  ${nome}`);
    } catch (e) {
      console.error(`pulado  ${e.message}`);
    }
    if (new RegExp(fim).test(textoPuro)) return;
  }
  throw new Error(`cena ${cena.nome}: o agente não terminou em ${max} capturas`);
}

async function abrirSessao() {
  try { run('tmux', ['-L', SOCKET, 'kill-server'], { stdio: 'ignore' }); } catch { /* nenhum servidor */ }
  run('bash', [path.join(AQUI, 'demo.sh'), PROJETO], { env: { ...process.env, DEMO_REMOTE: `https://github.com/${REPO}.git` } });
  run('git', ['-C', PROJETO, 'fetch', '-q', 'origin']);
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'captura-'));
  const settings = path.join(pasta, 'settings.json');
  // Sem a linha de status do usuário; e o agente da tomada do chat não mexe no GitHub.
  fs.writeFileSync(settings, JSON.stringify({
    statusLine: { type: 'command', command: 'true' },
    permissions: { deny: ['Bash(git push:*)', 'Bash(gh:*)'] },
  }));
  tmux('-f', '/dev/null', 'new-session', '-d', '-s', SOCKET, '-x', String(COLS), '-y', String(ROWS), '-c', PROJETO,
    `claude --settings ${settings}`);
  tmux('set', '-g', 'status', 'off');
  const fim = Date.now() + 40000;
  while (Date.now() < fim) {
    const t = tela();
    if (/trust this folder/.test(t)) { tmux('send-keys', '-t', ALVO, 'Down', 'Enter'); }
    if (/ec-studio v\d/.test(t) && /❯/.test(t)) return;
    await dormir(800);
  }
  throw new Error('o Claude Code não abriu com o painel do ec-studio');
}

const versao = versaoPublicada();
console.log(`ec-studio ${versao} instalado, tag ec-studio-v${versao} no remoto`);
const pedidas = process.argv.slice(2);
// Cenas "separadas" (a do agente, que muda o projeto) só rodam quando pedidas pelo nome, numa sessão própria.
const cenas = pedidas.length ? CONFIG.cenas.filter((c) => pedidas.includes(c.nome)) : CONFIG.cenas.filter((c) => !c.separada);
if (pedidas.length && cenas.length !== pedidas.length) throw new Error('cena desconhecida: ' + pedidas.filter((n) => !cenas.some((c) => c.nome === n)).join(', '));

fs.mkdirSync(SHOTS, { recursive: true });
await abrirSessao();
const browser = await chromium.launch();
let falhas = 0;
try {
  for (const cena of cenas) {
    try {
      tmux('send-keys', '-t', ALVO, 'Escape');
      await dormir(400);
      for (const p of cena.passos) await passo(p);
      const ansi = await estavel();
      const textoPuro = tela();
      if (process.env.CAPTURA_ANSI) fs.writeFileSync(path.join(process.env.CAPTURA_ANSI, `${cena.nome}.ansi`), ansi); // depuração
      if (!cena.semPainel && !textoPuro.includes(`ec-studio v${versao}`)) throw new Error(`cena ${cena.nome}: o painel não mostra ec-studio v${versao}`);
      if (cena.serie) { await serie(browser, cena); continue; }
      // Os passos de "depois" (como o segundo toque que publica) correm antes do PNG, dentro da janela de 5 s.
      for (const p of cena.depois ?? []) await passo(p);
      const recorte = typeof cena.recorte === 'string' ? CONFIG.recortes[cena.recorte] : cena.recorte;
      const saida = path.join(SHOTS, `${cena.nome}.png`);
      await gravarCena(browser, { nome: cena.nome, ansi, textoPuro, recorte, colunas: COLS, saida });
      fs.writeFileSync(path.join(SHOTS, `${cena.nome}.txt`), textoDoRecorte(textoPuro, recorte) + '\n');
      console.log(`ok  ${cena.nome}`);
    } catch (e) {
      falhas++;
      console.error(`ERRO  ${e.message}`);
    }
  }
} finally {
  await browser.close();
  tmux('kill-server');
}
process.exit(falhas ? 1 : 0);
