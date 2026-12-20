#!/usr/bin/env python3
"""Junta as fixtures desta pasta num módulo TypeScript (change git-providers).

Os testes do painel não importam JSON: este script escreve `fixtures.ts`, com
cada `<provedor>-<operação>.json` (a saída real de um CLI, gravada pelos
record-*.sh) e o `hosts.tsv`. Rode depois de gravar de novo; o
scripts/test-scripts.sh confere que o `fixtures.ts` está em dia.

    python3 bundle.py            # reescreve fixtures.ts
    python3 bundle.py --check    # sai com 1 se fixtures.ts estiver desatualizado
"""
import json
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
runs = {f.stem: json.loads(f.read_text()) for f in sorted(here.glob('*.json'))}
hosts = (here / 'hosts.tsv').read_text()
text = (
    '// Gerado por bundle.py a partir dos *.json e do hosts.tsv desta pasta: não edite à mão.\n'
    '// Saídas reais do gh, glab e tea (change git-providers, tarefa 1.1).\n'
    'export type Run = { argv: string[]; exitCode: number; stdout: string; stderr: string }\n\n'
    f'export const FIXTURES: Record<string, Run> = {json.dumps(runs, ensure_ascii=False, indent=1)}\n\n'
    f'export const HOSTS_TSV: string = {json.dumps(hosts, ensure_ascii=False)}\n'
)
out = here / 'fixtures.ts'
if '--check' in sys.argv:
    sys.exit(0 if out.exists() and out.read_text() == text else 1)
out.write_text(text)
print(f'fixtures.ts: {len(runs)} execuções')
