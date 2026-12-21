#!/usr/bin/env bash
# Grava as saídas reais do `glab` para o CI (change provider-ci, tarefa 1.1)
# contra um projeto de teste do gitlab.com com o .gitlab-ci.yml de teste
# (unit passa, e2e falha, lint passa, build gera artefato e cache, deploy
# manual). Cada fixture é `gitlab-ci-<operação>.json` = { argv, exitCode,
# stdout, stderr }, o formato de `$.process.run`.
#
# Uso: record-ci-gitlab.sh <dono>/<projeto> <pasta-do-clone>
#
# Cria pipelines (rodar de novo, pipeline nova, disparo com variáveis),
# cancela uma, roda o job manual, limpa o cache de runners e baixa um
# artefato para uma pasta temporária. O dono, o projeto, a máquina e os ids
# viram `pessoa`, `teste`, `runner-host` e números pequenos (scrub-ci.py).
set -u
R=$1; clone=$2; dir=$(cd "$(dirname "$0")" && pwd)
P=${R//\//%2F}
tmp=$(mktemp -d); mkdir -p "$tmp/vazio"
sha=$(git -C "$clone" rev-parse HEAD)
first=$(git -C "$clone" rev-list --max-parents=0 HEAD)
branch=$(git -C "$clone" symbolic-ref --short HEAD)

rec() {
  local op=$1; shift
  (cd "$clone" && "$@") > "$tmp/out" 2> "$tmp/err" < /dev/null; local rc=$?
  python3 -I - "$dir/gitlab-ci-$op.json" "$rc" "$tmp/out" "$tmp/err" "$@" <<'PY'
import json, sys
path, rc, out, err, *argv = sys.argv[1:]
json.dump({'argv': argv, 'exitCode': int(rc), 'stdout': open(out, errors='replace').read(), 'stderr': open(err, errors='replace').read()},
          open(path, 'w'), ensure_ascii=False, indent=1)
PY
}
field() { python3 -Ic "import json,sys;d=json.load(open(sys.argv[1]));print(eval(sys.argv[2]))" "$dir/gitlab-ci-$1.json" "$2"; }
status_of() { glab ci get -R "$R" -p "$1" -F json | python3 -Ic "import json,sys;print(json.load(sys.stdin)['status'])"; }
wait_done() { [ -n "$1" ] || return; for _ in $(seq 1 60); do case "$(status_of "$1")" in success|failed|canceled|skipped|manual) return;; esac; sleep 5; done; }
created() { grep -oE 'id: [0-9]+|\\"id\\":[0-9]+' "$dir/gitlab-ci-$1.json" | head -1 | grep -oE '[0-9]+'; }

# A pipeline of HEAD made here, finished (unit, e2e, lint, build, deploy manual).
glab ci run -R "$R" -b "$branch" > "$tmp/p1"
p1=$(grep -oE 'id: [0-9]+' "$tmp/p1" | grep -oE '[0-9]+')
wait_done "$p1"

rec version glab --version
rec runs-commit glab ci list -R "$R" --sha "$sha" -F json -P 100
rec runs-commit-none glab ci list -R "$R" --sha "$first" -F json -P 100
rec pipeline-view glab ci get -R "$R" -p "$p1" -F json
rec pipeline-view-missing glab ci get -R "$R" -p 1 -F json
job() { field pipeline-view "[j['id'] for j in json.loads(d['stdout'])['jobs'] if j['name']=='$1'][0]"; }
e2e=$(job e2e); unit=$(job unit); build=$(job build)
rec job-log-failed glab api "projects/$P/jobs/$e2e/trace"
rec job-log-passed glab api "projects/$P/jobs/$unit/trace"
rec project glab api "projects/$P"
rec ci-config glab api "projects/$P/repository/files/.gitlab-ci.yml?ref=$branch"
rec ci-config-missing glab api "projects/$P/repository/files/nao-existe.yml?ref=$branch"
rec branch-head glab api "projects/$P/repository/branches/$branch"
rec history glab ci list -R "$R" -F json -P 20
mkdir -p "$clone/.git/ec-ci/coverage.parcial"
rec download sh -c 'glab api "$1" > "$2"' sh "projects/$P/jobs/$build/artifacts" .git/ec-ci/coverage.parcial/coverage.zip
unzip -l "$clone/.git/ec-ci/coverage.parcial/coverage.zip" > /dev/null || echo "aviso: o artefato baixado não é um zip" >&2
rec download-missing sh -c 'glab api "$1" > "$2"' sh "projects/$P/jobs/$unit/artifacts" .git/ec-ci/unit.parcial.zip
rm -rf "$clone/.git/ec-ci"
rec cache-clear glab api graphql -f query="mutation { runnerCacheClear(input: {projectId: \"gid://gitlab/Project/$(field project "json.loads(d['stdout'])['id']")\"}) { errors } }"
rec cancel-done glab ci cancel pipeline "$p1" -R "$R"

# s: the failed jobs of the same pipeline, again; and again while they run.
rec retry-failed glab api -X POST "projects/$P/pipelines/$p1/retry"
rec retry-busy glab api -X POST "projects/$P/pipelines/$p1/retry"
rec pipeline-view-retried glab ci get -R "$R" -p "$p1" -F json
wait_done "$p1"

# a: a new pipeline on the branch; the deploy job played to have one running.
rec run-new glab ci run -R "$R" -b "$branch"
p2=$(created run-new); wait_done "$p2"
deploy=$(glab ci get -R "$R" -p "$p2" -F json | python3 -Ic "import json,sys;print([j['id'] for j in json.load(sys.stdin)['jobs'] if j['name']=='deploy'][0])")
glab api -X POST "projects/$P/jobs/$deploy/play" > /dev/null
sleep 15
rec runs-commit-running glab ci list -R "$R" --sha "$sha" -F json -P 100
rec pipeline-view-running glab ci get -R "$R" -p "$p2" -F json
rec job-log-running glab api "projects/$P/jobs/$deploy/trace"
rec cancel glab ci cancel pipeline "$p2" -R "$R"
sleep 5
rec pipeline-view-cancelled glab ci get -R "$R" -p "$p2" -F json

# d: a new pipeline with variables, each its own argument. A new project lets no one set
# variables (the refusal is recorded); then developers may, and the setting comes back.
VARS='variables=[{"key":"AMBIENTE","value":"prod"},{"key":"NOTA","value":"nota com espaço, e vírgula: e dois-pontos"}]'
rec dispatch-denied glab api -X POST "projects/$P/pipeline" -f ref="$branch" -F "$VARS"
role=$(glab api "projects/$P" | python3 -Ic "import json,sys;print(json.load(sys.stdin).get('ci_pipeline_variables_minimum_override_role') or '')")
glab api -X PUT "projects/$P" -f ci_pipeline_variables_minimum_override_role=developer > /dev/null
rec dispatch glab api -X POST "projects/$P/pipeline" -f ref="$branch" -F "$VARS"
[ -n "$role" ] && glab api -X PUT "projects/$P" -f ci_pipeline_variables_minimum_override_role="$role" > /dev/null
p3=$(created dispatch); [ -n "$p3" ] && wait_done "$p3"
[ -n "$p3" ] && rec pipeline-view-dispatched glab ci get -R "$R" -p "$p3" -F json --with-variables
rec dispatch-bad-ref glab api -X POST "projects/$P/pipeline" -f ref=nao-existe

rec no-login env GITLAB_TOKEN=glpat-token-invalido glab ci list -R "$R" --sha "$sha" -F json -P 100

python3 -I "$dir/scrub-ci.py" gitlab "$R" "$dir"
python3 -I "$dir/scrub-gitlab.py" "$dir"
echo "gravado: gitlab ($R)"
python3 -I "$dir/bundle.py"
