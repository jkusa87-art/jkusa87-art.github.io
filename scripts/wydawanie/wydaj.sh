#!/bin/bash
# wydaj.sh <folder repo> <wersja> [opis]: commit, gałąź test-X, po zielonych testach main i wydaj-vX, czeka na wydanie.
# Gałąź wydano-<Repo>-vX na stronie wypychać dopiero po wydaniu, bo czekający robot zajmuje kolejkę.
cd "$1" || exit 1; r=$(basename "$PWD"); v=$2; L=${TMPDIR:-/tmp}/wydania; mkdir -p $L
T=${GALAZ:-test-$v}  # GALAZ=test-inna bash wydaj.sh …, gdy gałąź o tym numerze już jest i ma inną historię
export GIT_AUTHOR_NAME=PakerSoft.com GIT_AUTHOR_EMAIL=PakerSoft@gmail.com GIT_COMMITTER_NAME=PakerSoft.com GIT_COMMITTER_EMAIL=PakerSoft@gmail.com
exec >$L/$r.log 2>&1
[ -n "$(git status --porcelain)" ] && { git add -A; git commit -qm "$v: ${3:-nowe wydanie}"; }
s=$(git rev-parse HEAD); git push -q origin HEAD:refs/heads/$T || { echo "WYNIK $r $v PUSH-BLAD"; exit 1; }
sleep 40
for i in $(seq 1 400); do
 j=$(gh api "repos/jkusa87-art/$r/actions/runs?head_sha=$s&branch=$T" --jq '[.workflow_runs[]|{s:.status,c:.conclusion,n:.name,i:.id}]')
 n=$(jq length <<<"$j"); w=$(jq '[.[]|select(.s!="completed")]|length' <<<"$j")
 if [ "$n" -gt 0 ] && [ "$w" = 0 ]; then b=$(jq -r '[.[]|select(.c!="success" and .c!="skipped")|"\(.n) \(.i) \(.c)"]|join("; ")' <<<"$j"); [ -n "$b" ] && { echo "WYNIK $r $v TEST-CZERWONY $b"; exit 1; }; ok=1; break; fi
 sleep 30
done
[ "$ok" = 1 ] || { echo "WYNIK $r $v BRAK-TESTOW n=$n"; exit 1; }
git push -q origin HEAD:refs/heads/main || { echo "WYNIK $r $v MAIN-ODRZUCONY"; exit 1; }
git push -q origin HEAD:refs/heads/wydaj-v$v
for i in $(seq 1 400); do t=$(gh api repos/jkusa87-art/$r/releases/latest --jq .tag_name 2>/dev/null); [ "$t" = "v$v" ] && { echo "WYNIK $r $v WYDANE"; exit 0; }
 b=$(gh api "repos/jkusa87-art/$r/actions/runs?head_sha=$s&branch=wydaj-v$v" --jq '[.workflow_runs[]|select(.conclusion=="failure")|.id]|join(" ")'); [ -n "$b" ] && { echo "WYNIK $r $v WYDANIE-CZERWONE $b"; exit 1; }; sleep 30; done
echo "WYNIK $r $v BRAK-WYDANIA"
