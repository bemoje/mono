# Tidies the git state of this repository in eight steps. Without --apply it only prints what it
# would do and changes nothing.
#
# Examples:
# bash scripts/gitCleanup.sh                 # dry run
# bash scripts/gitCleanup.sh --apply         # do it
# bash scripts/gitCleanup.sh --apply --now   # and drop unreachable objects now
#
# Steps:
# 1. Busy check: refuses to start while git is busy anywhere in the repository (an index.lock, a
#    rebase, merge, cherry-pick, revert or bisect, in the main checkout or any worktree).
# 2. Fetch: git fetch --prune removes tracking refs of branches the remote no longer has.
# 3. Worktrees: git worktree prune removes records of worktrees whose directory is gone. It skips
#    this if such a record still holds staged changes or a commit no ref has.
# 4. Local branches: deletes branches fully merged into dev, with git branch -d. Never main, dev,
#    the checked-out branch or a worktree's branch.
# 5. Remote branches: deletes branches on GitHub that are fully merged into origin/dev or
#    origin/main. Never main or dev, never the head or base of an open pull request, never
#    Dependabot's (it counts those and prints the command to close them). If gh is missing or
#    fails, it deletes none.
# 6. Ignored files: lists tracked files that an ignore rule covers, with the command to stop
#    tracking one. It changes nothing here.
# 7. gc: git gc, dropping unreachable objects older than two weeks; --now drops them at once. The
#    reflog is never expired.
# 8. Index: refreshes the index (git update-index --refresh); nothing staged is lost.

set -euo pipefail

usage='usage: bash scripts/gitCleanup.sh [--apply] [--now]
  --apply  do it; without it, only print what it would do
  --now    git gc drops unreachable objects now, not after two weeks'
apply=''
prune=2.weeks.ago
for argument in "$@"; do
  case $argument in
    --apply) apply=yes ;;
    --now) prune=now ;;
    --help) echo "$usage" && exit 0 ;;
    *) printf 'gitCleanup: unknown argument: %s\n%s\n' "$argument" "$usage" >&2 && exit 2 ;;
  esac
done

cd "$(dirname "$0")/.."

step='start'
trap '[ $? -eq 0 ] || echo "gitCleanup: stopped at step $step" >&2' EXIT
summary=()

refuse() {
  echo "gitCleanup: refusing: $1" >&2
  trap - EXIT
  exit 1
}

# verb deleted delete: "deleted", or without --apply "would delete"
verb() {
  if [ -n "$apply" ]; then echo "$1"; else echo "would $2"; fi
}

list() {
  local title=$1
  shift
  [ $# -eq 0 ] || { echo "$title:" && printf '  %s\n' "$@"; }
}




########################################################################
step='1: busy check'
common=$(git rev-parse --path-format=absolute --git-common-dir)
# The git directories themselves, so that a worktree whose directory is gone is looked at too
for directory in "$common" "$common"/worktrees/*/; do
  for marker in index.lock rebase-merge rebase-apply MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD sequencer BISECT_LOG; do
    [ ! -e "${directory%/}/$marker" ] || refuse "git is busy: ${directory%/}/$marker is there"
  done
done




########################################################################
step='2: fetch'
pruned=$(LC_ALL=C git remote prune origin --dry-run)
pruned=$(sed -n 's/^ \* \[would prune\] //p' <<<"$pruned")
stale=()
[ -z "$pruned" ] || mapfile -t stale <<<"$pruned"
# An automatic gc after the fetch would expire reflogs
[ -z "$apply" ] || git -c gc.auto=0 -c maintenance.auto=false fetch --quiet --prune --no-prune-tags origin
list "$(verb removed remove) tracking refs" "${stale[@]}"
summary+=("2 fetch: $(verb removed remove) ${#stale[@]} tracking refs of branches origin no longer has")

# Whether only the record of a gone worktree holds something: staged changes, or a detached HEAD no ref has
holds_work() {
  local record=$common/worktrees/$1 head
  [ -f "$record/HEAD" ] || return 1
  head=$(<"$record/HEAD")
  if [[ $head != 'ref: '* ]]; then
    [ -n "$(git for-each-ref --count=1 --contains "$head")" ] || return 0
  fi
  [ -f "$record/index" ] || return 1
  ! git --git-dir="$record" diff-index --cached --quiet HEAD -- 2>/dev/null
}




########################################################################
step='3: worktrees'
records=$(LC_ALL=C git worktree prune --dry-run --verbose 2>&1)
records=$(sed -n 's#^Removing worktrees/\([^:]*\):.*#\1#p' <<<"$records")
gone=()
held=()
[ -z "$records" ] || mapfile -t gone <<<"$records"
for record in "${gone[@]}"; do
  if holds_work "$record"; then held+=("$record"); fi
done
skip_prunable=''
if [ ${#held[@]} -gt 0 ]; then
  list 'records of gone worktrees with staged changes or commits no ref has' "${held[@]}"
  summary+=("3 worktrees: no record removed, records holding work: ${#held[@]} (git worktree remove <path> drops one)")
else
  skip_prunable=yes
  [ -z "$apply" ] || git worktree prune
  list "$(verb removed remove) worktree records" "${gone[@]}"
  summary+=("3 worktrees: $(verb removed remove) ${#gone[@]} records of gone directories")
fi




########################################################################
step='4: local branches'
symref=$(git ls-remote --symref origin HEAD)
default=$(sed -n 's#^ref: refs/heads/\(.*\)\tHEAD$#\1#p' <<<"$symref")

is_protected() {
  [[ $1 == main || $1 == dev || $1 == "$default" ]]
}

trees=$(git worktree list --porcelain)
used=$(awk -v RS= -v skip="$skip_prunable" '!(skip && /\nprunable/) && match($0, /\nbranch refs\/heads\/[^\n]+/) {
  print substr($0, RSTART + 19, RLENGTH - 19)
}' <<<"$trees")
# git branch -d asks whether the upstream, else the HEAD it runs in, has the branch: that HEAD is to be dev
dev_tree=$(awk -v RS= '/\nbranch refs\/heads\/dev(\n|$)/ && !/\nprunable/ {
  sub(/\n.*/, "")
  sub(/^worktree /, "")
  print
}' <<<"$trees")
dev_tree=${dev_tree:-.}
head=$(git -C "$dev_tree" rev-parse HEAD)
merged=$(git for-each-ref --merged=refs/heads/dev --format='%(refname:strip=2) %(upstream)' refs/heads)
deleted=()
kept=()
while read -r branch upstream; do
  [ -n "$branch" ] || continue
  if is_protected "$branch" || grep -qxF -- "$branch" <<<"$used"; then continue; fi
  base=$head
  # An upstream that the fetch removes no longer counts
  if [ -n "$upstream" ] && [[ " ${stale[*]} " != *" ${upstream#refs/remotes/} "* ]] &&
    git rev-parse --quiet --verify "$upstream" >/dev/null; then
    base=$upstream
  fi
  if git merge-base --is-ancestor "refs/heads/$branch" "$base"; then deleted+=("$branch"); else kept+=("$branch"); fi
done <<<"$merged"
for branch in "${deleted[@]}"; do
  [ -z "$apply" ] || git -C "$dev_tree" branch --quiet -d -- "$branch"
done
list "$(verb deleted delete) local branches" "${deleted[@]}"
list 'kept, in dev but not in their upstream or HEAD, so git branch -d refuses' "${kept[@]}"
summary+=("4 local branches: $(verb deleted delete) ${#deleted[@]} merged into dev, kept ${#kept[@]} that -d refuses")

is_merged() {
  local base
  git cat-file -e "$1^{commit}" 2>/dev/null || return 1
  for base in refs/remotes/origin/dev refs/remotes/origin/main; do
    git rev-parse --quiet --verify "$base" >/dev/null || continue
    if git merge-base --is-ancestor "$1" "$base"; then return 0; fi
  done
  return 1
}

open_pull_requests() {
  gh pr list --repo "$url" --state open --json number --jq length "$1"
}



########################################################################
step='5: remote branches'

# What origin holds now, also without a fetch
heads=$(git ls-remote --heads origin)
url=$(git remote get-url origin)
candidates=()
dependabot=0
while read -r sha ref; do
  branch=${ref#refs/heads/}
  if [ -z "$branch" ] || is_protected "$branch"; then continue; fi
  if [[ $branch == dependabot/* ]]; then
    dependabot=$((dependabot + 1))
  elif is_merged "$sha"; then
    candidates+=("$sha $branch")
  fi
done <<<"$heads"
closed=()
open=0
gh_failed=''
for candidate in "${candidates[@]}"; do
  branch=${candidate#* }
  # A base of an open pull request counts too: deleting it closes that one
  if as_head=$(open_pull_requests "--head=$branch") && as_base=$(open_pull_requests "--base=$branch") &&
    [[ $as_head =~ ^[0-9]+$ && $as_base =~ ^[0-9]+$ ]]; then
    if [[ $as_head == 0 && $as_base == 0 ]]; then closed+=("$candidate"); else open=$((open + 1)); fi
  else
    gh_failed=yes
    closed=()
    break
  fi
done
deleted=()
for candidate in "${closed[@]}"; do
  sha=${candidate%% *}
  branch=${candidate#* }
  if [ -n "$apply" ]; then
    now=$(git ls-remote origin "refs/heads/$branch")
    if [[ ${now%%$'\t'*} != "$sha" ]]; then
      echo "kept on origin, it moved since it was checked: $branch"
      continue
    fi
    git push --quiet --no-follow-tags origin ":refs/heads/$branch"
  fi
  deleted+=("$branch")
done
list "$(verb deleted delete) on origin" "${deleted[@]}"
if [ -n "$gh_failed" ]; then
  outcome="none of ${#candidates[@]} merged deleted: gh is missing or failed, so open pull requests are not known"
else
  outcome="$(verb deleted delete) ${#deleted[@]} merged, kept $open with an open pull request"
fi
if [ "$dependabot" -gt 0 ]; then
  outcome+="; left $dependabot of Dependabot, close them: gh pr list --author app/dependabot --json number --jq '.[].number' | xargs -rn1 gh pr close"
fi
summary+=("5 remote branches: $outcome")




########################################################################
step='6: ignored files'
files=$(git ls-files -i -c --exclude-standard)
ignored=()
[ -z "$files" ] || mapfile -t ignored <<<"$files"
list 'tracked files that an ignore rule covers' "${ignored[@]}"
summary+=("6 ignored files: ${#ignored[@]} tracked, left as they are (git rm --cached -- <file> stops tracking one)")




########################################################################
step='7: gc'
# gc would also expire reflogs, forget recorded conflict resolutions and remove worktree records
keep=()
for setting in gc.reflogExpire gc.reflogExpireUnreachable gc.rerereResolved gc.rerereUnresolved gc.worktreePruneExpire; do
  keep+=(-c "$setting=never")
done
patterns=$(git config --name-only --get-regexp '^gc\..+\.reflogexpire(unreachable)?$' || true)
while read -r setting; do
  [ -z "$setting" ] || keep+=(-c "$setting=never")
done <<<"$patterns"
[ -z "$apply" ] || git "${keep[@]}" gc --quiet --prune="$prune"
summary+=("7 gc: $(verb ran run) git gc --prune=$prune, the reflog never expired")




########################################################################
step='8: index'
[ -z "$apply" ] || git update-index -q --unmerged --refresh
summary+=("8 index: $(verb refreshed refresh) it")

printf '%s\n' "${summary[@]}"
