#!/usr/bin/env python3
"""Tira das fixtures de CI o que é da conta que as gravou (change provider-ci, 1.1).

    python3 -I scrub-ci.py <prefixo> <dono/repo> [pasta] [host]

Nas fixtures `<prefixo>-ci-*.json` (e `.txt`):
- a pasta pessoal vira `/srv/runner`, o nome desta máquina `runner-host`, e o host (se dado) `forge.example.test`;
- o dono vira `pessoa` e o nome do repositório vira `teste`;
- o nome e o e-mail do git desta máquina, e qualquer e-mail, viram os de teste;
- avatares e `node_id` viram valores neutros; campos de token viram `redigido`;
- todo número de 6 ou mais dígitos solto (ids de run, job, workflow,
  artefato, cache, pessoa) vira um número pequeno, o mesmo em todas as
  fixtures do prefixo, inclusive no argv, para os ids continuarem batendo.
"""
import pathlib
import re
import socket
import subprocess
import sys

prefix, repo = sys.argv[1], sys.argv[2]
d = pathlib.Path(sys.argv[3] if len(sys.argv) > 3 else pathlib.Path(__file__).resolve().parent)
owner, name = repo.split('/', 1)[0], repo.rsplit('/', 1)[-1]
# The person's git config, not one a recorder's environment points elsewhere (XDG_CONFIG_HOME of env.sh).
real = {k: v for k, v in __import__('os').environ.items() if k != 'XDG_CONFIG_HOME'}
git = lambda key: subprocess.run(['git', 'config', key], capture_output=True, text=True, env=real).stdout.strip()
person, mail = git('user.name'), git('user.email')
files = sorted([*d.glob(f'{prefix}-ci-*.json'), *d.glob(f'{prefix}-ci-*.txt')])
ids: dict[str, str] = {}
ID = re.compile(r'(?<![0-9A-Za-z.\-_])(\d{6,})(?![0-9A-Za-z.\-_])')


def small(hit: re.Match) -> str:
    return ids.setdefault(hit.group(1), str(100 + len(ids)))


home = str(pathlib.Path.home())
host = sys.argv[4] if len(sys.argv) > 4 else ''

for f in files:
    t = f.read_text()
    t = t.replace(home, '/srv/runner')
    machine = socket.gethostname()
    if len(machine) > 2:
        t = re.sub(rf'(?<![\w-]){re.escape(machine)}(?![\w-])', 'runner-host', t)
    if host:
        t = re.sub(re.escape(host.split(':')[0]) + r'(:\d+)?', 'forge.example.test', t)
    if person:
        t = t.replace(person, 'Pessoa de Teste')
    if mail:
        t = t.replace(mail, 'pessoa@example.test')
    t = re.sub(r'[A-Za-z0-9._%+-]+@(?!example\.test)[A-Za-z0-9.-]+\.[A-Za-z]{2,}', 'pessoa@example.test', t)
    t = re.sub(rf'(?<![\w-]){re.escape(owner)}(?![\w-])', 'pessoa', t)
    if name != owner:
        t = re.sub(rf'(?<![\w-]){re.escape(name)}(?![\w-])', 'teste', t)
    t = re.sub(r'https://(?:avatars\.githubusercontent\.com|secure\.gravatar\.com)/[^"\\\s]*', 'https://avatar.example.test/a', t)
    t = re.sub(r'(\\?"node_id\\?":\s*\\?")[^"\\]+', r'\1X', t)
    t = re.sub(r'(\\?"[a-z_]*token[a-z_]*\\?":\s*\\?")([^"\\]+)', r'\1redigido', t)
    t = ID.sub(small, t)
    f.write_text(t)
print(f'scrub-ci: {len(files)} fixtures de {prefix}, {len(ids)} ids trocados')
