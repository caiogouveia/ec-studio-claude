#!/usr/bin/env bash
# Grava as saídas reais do `gh` para o CI (change provider-ci, tarefa 1.1)
# contra um repositório de teste com os workflows de teste (test falha, lint
# passa, build gera artefato e cache, deploy com workflow_dispatch e inputs,
# nightly só manual). Cada fixture é `github-ci-<operação>.json` =
# { argv, exitCode, stdout, stderr }, o formato de `$.process.run`.
#
# Uso: record-ci-github.sh <dono>/<repo> <pasta-do-clone>
#
# Roda de novo, cancela e dispara runs no repositório, apaga o cache e baixa
# um artefato para uma pasta temporária. O dono, o repositório e os ids viram
# `pessoa`, `teste` e números pequenos (scrub-ci.py).
set -u
R=$1; clone=$2; dir=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d); mkdir -p "$tmp/vazio"
sha=$(git -C "$clone" rev-parse HEAD)

rec() {
  local op=$1; shift
  (cd "$tmp" && "$@") > "$tmp/out" 2> "$tmp/err" < /dev/null; local rc=$?
  python3 -I - "$dir/github-ci-$op.json" "$rc" "$tmp/out" "$tmp/err" "$@" <<'PY'
import json, sys
path, rc, out, err, *argv = sys.argv[1:]
json.dump({'argv': argv, 'exitCode': int(rc), 'stdout': open(out, errors='replace').read(), 'stderr': open(err, errors='replace').read()},
          open(path, 'w'), ensure_ascii=False, indent=1)
PY
}
field() { python3 -Ic "import json,sys;d=json.load(open(sys.argv[1]));print(eval(sys.argv[2]))" "$dir/github-ci-$1.json" "$2"; }
wait_done() { for _ in $(seq 1 60); do [ "$(gh run view "$1" -R "$R" --json status -q .status)" = completed ] && return; sleep 5; done; }
run_of() { gh api "repos/$R/actions/runs?head_sha=$sha&per_page=100" -q ".workflow_runs[] | select(.name == \"$1\") | .id" | head -1; }

RUNS="repos/$R/actions/runs?head_sha=$sha&per_page=100"
VIEW=(--json attempt,conclusion,createdAt,databaseId,event,headBranch,headSha,jobs,name,startedAt,status,updatedAt,url,workflowName)
test_id=$(run_of test); build_id=$(run_of build)

rec version gh --version
rec runs-commit gh api "$RUNS"
rec runs-commit-none gh api "repos/$R/actions/runs?head_sha=0000000000000000000000000000000000000000&per_page=100"
rec run-view-failed gh run view "$test_id" -R "$R" "${VIEW[@]}"
rec run-view-build gh run view "$build_id" -R "$R" "${VIEW[@]}"
e2e=$(field run-view-failed "[j['databaseId'] for j in json.loads(d['stdout'])['jobs'] if j['name']=='e2e'][0]")
unit=$(field run-view-failed "[j['databaseId'] for j in json.loads(d['stdout'])['jobs'] if j['name']=='unit'][0]")
rec job-log-failed gh run view --job "$e2e" -R "$R" --log
rec job-log-passed gh run view --job "$unit" -R "$R" --log
rec run-view-missing gh run view 1 -R "$R" "${VIEW[@]}"
rec workflow-list gh workflow list -R "$R" --all --json id,name,path,state
rec workflow-list-none gh workflow list -R "${NOCI:-$R-nao-existe}" --all --json id,name,path,state
rec repo-missing gh workflow list -R "$R-nao-existe" --all --json id,name,path,state
rec artifacts gh api "repos/$R/actions/runs/$build_id/artifacts?per_page=100"
rec artifacts-none gh api "repos/$R/actions/runs/$test_id/artifacts?per_page=100"
rec download gh run download "$build_id" -R "$R" -n coverage -D baixado/coverage.parcial
rec download-missing gh run download "$build_id" -R "$R" -n nao-existe -D baixado/nada.parcial
rec cache-list gh cache list -R "$R" --json id,key,sizeInBytes,lastAccessedAt,ref --limit 100
key=$(field cache-list "json.loads(d['stdout'])[0]['id']")
rec cache-delete gh cache delete "$key" -R "$R"
rec cache-list-empty gh cache list -R "$R" --json id,key,sizeInBytes,lastAccessedAt,ref --limit 100
rec cache-delete-all-empty gh cache delete --all -R "$R"
rec history gh run list -R "$R" -w test -L 20 --json attempt,conclusion,createdAt,databaseId,event,headBranch,headSha,name,startedAt,status,updatedAt,url,workflowName

rec rerun-failed gh run rerun "$test_id" -R "$R" --failed
sleep 3
rec run-view-rerunning gh run view "$test_id" -R "$R" "${VIEW[@]}"
rec runs-commit-running gh api "$RUNS"
rec rerun-busy gh run rerun "$test_id" -R "$R"
wait_done "$test_id"
rec run-view-attempt2 gh run view "$test_id" -R "$R" "${VIEW[@]}"
rec rerun-all gh run rerun "$test_id" -R "$R"
wait_done "$test_id"

rec dispatch gh workflow run deploy.yml -R "$R" --ref main -f ambiente=prod -f nota='nota com espaço' -f confirmar=true
rec dispatch-bad-choice gh workflow run deploy.yml -R "$R" --ref main -f ambiente=qa
rec dispatch-no-trigger gh workflow run test.yml -R "$R" --ref main -f x=1
sleep 8
deploy_id=$(gh run list -R "$R" -w deploy -L 1 --json databaseId -q '.[0].databaseId')
rec dispatched-list gh run list -R "$R" -w deploy -L 5 --json databaseId,status,event,createdAt,headBranch
rec run-view-running gh run view "$deploy_id" -R "$R" "${VIEW[@]}"
rec job-log-running gh run view --job "$(gh run view "$deploy_id" -R "$R" --json jobs -q '.jobs[0].databaseId')" -R "$R" --log
rec cancel gh run cancel "$deploy_id" -R "$R"
wait_done "$deploy_id"
rec run-view-cancelled gh run view "$deploy_id" -R "$R" "${VIEW[@]}"
rec cancel-done gh run cancel "$deploy_id" -R "$R"

rec workflow-disable gh workflow disable nightly.yml -R "$R"
rec workflow-list-disabled gh workflow list -R "$R" --all --json id,name,path,state
rec workflow-enable gh workflow enable nightly.yml -R "$R"

GH_CONFIG_DIR="$tmp/vazio" GH_TOKEN='' GITHUB_TOKEN='' rec no-login env GH_CONFIG_DIR="$tmp/vazio" GH_TOKEN= GITHUB_TOKEN= gh api "$RUNS"
python3 -I - "$dir/github-ci-no-login.json" <<'PY'
import json, sys
p = sys.argv[1]; d = json.load(open(p)); d['argv'] = [a for a in d['argv'] if '=' not in a or a.startswith('repos/')][1:]
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
PY

ls "$tmp/baixado/coverage.parcial" > /dev/null 2>&1 || echo "aviso: o download não deixou arquivos" >&2
python3 -I "$dir/scrub-ci.py" github "$R" "$dir"
echo "gravado: github ($R)"
python3 -I "$dir/bundle.py"
