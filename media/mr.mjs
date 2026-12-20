// mr.mjs: roda um script da skill motion-reel a partir desta pasta.
//
//   node mr.mjs <script> [args...]     ex.: node mr.mjs render --film lancamento --contact
//
// Acha a skill por MOTION_REEL_SKILL ou, sem ela, pela cópia mais nova instalada em
// ~/.claude/plugins/cache/*/motion-reel/*/skills/motion-reel. Os .py rodam com `uv run`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function findSkill() {
  if (process.env.MOTION_REEL_SKILL) return process.env.MOTION_REEL_SKILL;
  const cache = path.join(os.homedir(), '.claude', 'plugins', 'cache');
  const found = [];
  for (const market of fs.existsSync(cache) ? fs.readdirSync(cache) : []) {
    const plugin = path.join(cache, market, 'motion-reel');
    if (!fs.existsSync(plugin)) continue;
    for (const version of fs.readdirSync(plugin)) {
      const skill = path.join(plugin, version, 'skills', 'motion-reel');
      if (fs.existsSync(path.join(skill, 'SKILL.md'))) found.push(skill);
    }
  }
  found.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return found[0];
}

const [name, ...args] = process.argv.slice(2);
const skill = findSkill();
if (!name || !skill) {
  console.error(!skill ? 'skill motion-reel não encontrada: instale o plugin Motion Reel ou defina MOTION_REEL_SKILL' : 'uso: node mr.mjs <script> [args...]');
  process.exit(1);
}
const js = path.join(skill, 'scripts', `${name}.mjs`);
const py = path.join(skill, 'scripts', `${name}.py`);
const env = { ...process.env, MOTION_REEL_SKILL: skill };
const run = fs.existsSync(js)
  ? spawnSync('node', [js, ...args], { stdio: 'inherit', env })
  : fs.existsSync(py)
    ? spawnSync('uv', ['run', py, ...args], { stdio: 'inherit', env })
    : (console.error(`a skill não tem o script ${name}`), { status: 1 });
process.exit(run.status ?? 1);
