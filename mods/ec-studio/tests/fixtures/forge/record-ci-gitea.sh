#!/usr/bin/env bash
# Grava as saídas reais do `tea` para o CI (change provider-ci, tarefa 1.1)
# contra um Gitea ou um Forgejo de teste com runner e os workflows de teste
# (test falha, lint passa, build gera artefato, deploy com workflow_dispatch e
# inputs, nightly só manual). Tudo pela `tea api -i` (design D1): o Gitea tem
# a API de Actions no molde da do GitHub; o Forgejo só `actions/tasks` e o
# disparo. Cada fixture é `<provedor>-ci-<operação>.json`.
#
# Uso: record-ci-gitea.sh <login-do-tea> <provedor> <dono/repo> <pasta-do-clone>
#   record-ci-gitea.sh gitea-local gitea ecadmin/ec-teste ~/Projects/ec-teste/gitea-teste
#
# Roda de novo, cancela e dispara runs, liga e desliga o nightly, e baixa um
# artefato para .git/ec-ci do clone (apagada no fim). O `tea api` precisa
# rodar dentro do clone, mesmo com o caminho completo: fora dele, sai com 1.
set -u
login=$1; p=$2; R=$3; clone=$4; dir=$(cd "$(dirname "$0")" && pwd)
url=$(tea login list -o json | python3 -Ic "import json,sys;print(next(l['url'] for l in json.load(sys.stdin) if l['name']==sys.argv[1]))" "$login")
tmp=$(mktemp -d); sha=$(git -C "$clone" rev-parse origin/main)
A="repos/$R/actions"

rec() {
  local op=$1; shift
  (cd "$clone" && "$@") > "$tmp/out" 2> "$tmp/err" < /dev/null; local rc=$?
  python3 -I - "$dir/$p-ci-$op.json" "$rc" "$tmp/out" "$tmp/err" "$@" <<'PY'
import json, re, sys
path, rc, out, err, *argv = sys.argv[1:]
clean = lambda t: re.sub(r'(?mi)^(date|set-cookie|x-frame-options|x-content-type-options|cache-control): .*\r?\n', '', t)
json.dump({'argv': argv, 'exitCode': int(rc), 'stdout': clean(open(out, errors='replace').read()), 'stderr': clean(open(err, errors='replace').read())},
          open(path, 'w'), ensure_ascii=False, indent=1)
PY
}
t() { tea api -l "$login" "$@"; }
field() { python3 -Ic "import json,sys;d=json.load(open(sys.argv[1]));print(eval(sys.argv[2]))" "$dir/$p-ci-$1.json" "$2"; }
status_of() { (cd "$clone" && t "$A/runs/$1") | python3 -Ic "import json,sys;d=json.load(sys.stdin);print(d.get('status'))"; }
wait_done() { for _ in $(seq 1 60); do [ "$(status_of "$1")" = completed ] && return; sleep 5; done; }

rec version tea --version
rec runs-commit tea api -l "$login" -i "$A/runs?head_sha=$sha&limit=50"
rec tasks tea api -l "$login" -i "$A/tasks?limit=50"
rec workflow-list tea api -l "$login" -i "$A/workflows"

if [ "$p" = forgejo ]; then
  rec dispatch tea api -l "$login" -i -X POST "$A/workflows/deploy.yml/dispatches" -d '{"ref":"main","inputs":{"ambiente":"prod","nota":"nota com espaço","confirmar":"true"},"return_run_info":true}'
  rec dispatch-bad-choice tea api -l "$login" -i -X POST "$A/workflows/deploy.yml/dispatches" -d '{"ref":"main","inputs":{"ambiente":"qa"}}'
  rec dispatch-no-trigger tea api -l "$login" -i -X POST "$A/workflows/test.yml/dispatches" -d '{"ref":"main"}'
  sleep 8
  rec tasks-running tea api -l "$login" -i "$A/tasks?limit=50"
  rec job-log tea api -l "$login" -i "$A/jobs/1/logs"
  rec cancel tea api -l "$login" -i -X POST "$A/runs/1/cancel"
  rec workflow-disable tea api -l "$login" -i -X PUT "$A/workflows/nightly.yml/disable"
else
  run_of() { python3 -Ic "import json,sys;d=json.load(open(sys.argv[1]));print(next(r['id'] for r in json.loads(d['stdout'])['workflow_runs'] if r['path'].startswith(sys.argv[2]+'.')))" "$dir/$p-ci-runs-commit.json" "$1"; }
  test_id=$(run_of test); build_id=$(run_of build)
  rec runs-commit-none tea api -l "$login" -i "$A/runs?head_sha=0000000000000000000000000000000000000000&limit=50"
  rec run-view tea api -l "$login" -i "$A/runs/$test_id"
  rec run-jobs tea api -l "$login" -i "$A/runs/$test_id/jobs"
  rec run-view-missing tea api -l "$login" -i "$A/runs/999999"
  e2e=$(field run-jobs "[j['id'] for j in json.loads(d['stdout'])['jobs'] if j['name']=='e2e'][0]")
  rec job-log-failed tea api -l "$login" -i "$A/jobs/$e2e/logs"
  rec artifacts tea api -l "$login" -i "$A/runs/$build_id/artifacts"
  rec artifacts-none tea api -l "$login" -i "$A/runs/$test_id/artifacts"
  art=$(field artifacts "json.loads(d['stdout'])['artifacts'][0]['id']")
  mkdir -p "$clone/.git/ec-ci/coverage.parcial"
  rec download tea api -l "$login" -i -o .git/ec-ci/coverage.parcial/coverage.zip "$A/artifacts/$art/zip"
  rec history tea api -l "$login" -i "$A/workflows/test.yml/runs?limit=20"
  rec rerun-failed tea api -l "$login" -i -X POST "$A/runs/$test_id/rerun-failed-jobs"
  sleep 3
  rec run-view-rerunning tea api -l "$login" -i "$A/runs/$test_id"
  rec runs-commit-running tea api -l "$login" -i "$A/runs?head_sha=$sha&limit=50"
  rec rerun-busy tea api -l "$login" -i -X POST "$A/runs/$test_id/rerun"
  wait_done "$test_id"
  rec run-view-attempt2 tea api -l "$login" -i "$A/runs/$test_id"
  rec rerun-all tea api -l "$login" -i -X POST "$A/runs/$test_id/rerun"
  wait_done "$test_id"
  rec dispatch tea api -l "$login" -i -X POST "$A/workflows/deploy.yml/dispatches" -d '{"ref":"main","inputs":{"ambiente":"prod","nota":"nota com espaço","confirmar":"true"},"return_run_details":true}'
  rec dispatch-bad-choice tea api -l "$login" -i -X POST "$A/workflows/deploy.yml/dispatches" -d '{"ref":"main","inputs":{"ambiente":"qa"}}'
  rec dispatch-no-trigger tea api -l "$login" -i -X POST "$A/workflows/test.yml/dispatches" -d '{"ref":"main"}'
  sleep 8
  deploy_id=$(cd "$clone" && t "$A/workflows/deploy.yml/runs?limit=1" | python3 -Ic "import json,sys;print(json.load(sys.stdin)['workflow_runs'][0]['id'])")
  rec run-view-running tea api -l "$login" -i "$A/runs/$deploy_id"
  rec run-jobs-running tea api -l "$login" -i "$A/runs/$deploy_id/jobs"
  job=$(field run-jobs-running "json.loads(d['stdout'])['jobs'][0]['id']")
  rec job-log-running tea api -l "$login" -i "$A/jobs/$job/logs"
  rec cancel tea api -l "$login" -i -X POST "$A/runs/$deploy_id/cancel"
  wait_done "$deploy_id"
  rec run-view-cancelled tea api -l "$login" -i "$A/runs/$deploy_id"
  rec cancel-done tea api -l "$login" -i -X POST "$A/runs/$deploy_id/cancel"
  rec workflow-disable tea api -l "$login" -i -X PUT "$A/workflows/nightly.yml/disable"
  rec workflow-list-disabled tea api -l "$login" -i "$A/workflows"
  rec workflow-enable tea api -l "$login" -i -X PUT "$A/workflows/nightly.yml/enable"
  rec caches tea api -l "$login" -i "$A/caches"
  ls -la "$clone/.git/ec-ci/coverage.parcial" >&2; rm -rf "$clone/.git/ec-ci"
fi
rec no-login tea api -l nao-existe -i "$A/runs?head_sha=$sha&limit=50"

python3 -I "$dir/scrub-ci.py" "$p" "$R" "$dir" "${url#*://}"
echo "gravado: $p ($R)"
python3 -I "$dir/bundle.py"
