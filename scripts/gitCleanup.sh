# Tidies the git state of this repository in eight steps. Without --apply it only prints what it
# would do and changes nothing. A step that fails stops no other.
#
# Examples:
# bash scripts/gitCleanup.sh                 # dry run
# bash scripts/gitCleanup.sh --apply         # do it
# bash scripts/gitCleanup.sh --apply --now   # and drop unreachable objects now
#
# Steps:
# 1. Busy check: looks for git being busy anywhere in the repository (an index.lock, a rebase,
#    merge, cherry-pick, revert or bisect, in the main checkout or any worktree). It stops nothing
#    by itself: a step below is skipped for it only where it matters.
# 2. Fetch: git fetch --prune removes tracking refs of branches the remote no longer has.
# 3. Worktrees: git worktree prune removes records of worktrees whose directory is gone. It skips
#    this if such a record still holds staged changes or a commit no ref has.
# 4. Local branches: deletes branches fully merged into dev, with git branch -d. Never main, dev,
#    the checked-out branch or a worktree's branch. One being rebased or bisected in a worktree
#    is kept, and so is one that git branch -d refuses.
# 5. Remote branches: deletes branches on GitHub that are fully merged into origin/dev or
#    origin/main. Never main or dev, never the head or base of an open pull request, never
#    Dependabot's (it counts those and prints the command to close them). If the fetch failed, or
#    gh is missing or fails, it deletes none.
# 6. Ignored files: lists tracked files that an ignore rule covers, with the command to stop
#    tracking one. It changes nothing here.
# 7. gc: git gc, dropping unreachable objects older than two weeks; --now drops them at once. The
#    reflog is never expired. It is skipped while git is busy, while a gate runs, or when the work
#    app does not say whether one runs.
# 8. Index: refreshes the index (git update-index --refresh); nothing staged is lost. It is skipped
#    when this checkout's index is locked or an operation is in progress in this checkout.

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

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
failed=''

report() {
  echo "$1" >>"$scratch/summary"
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

# The first sign of a locked index or an operation in progress in a git directory, or nothing
marker_in() {
  local marker
  for marker in index.lock rebase-merge rebase-apply MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD sequencer BISECT_LOG; do
    [ ! -e "${1%/}/$marker" ] || { echo "${1%/}/$marker" && return; }
  done
}

# Runs a step in a shell of its own, which stops at its first failing command; the script goes on
run_step() {
  local status reason
  set +e
  (
    set -e
    "$2"
  ) 2>"$scratch/errors"
  status=$?
  set -e
  cat "$scratch/errors" >&2
  [ "$status" -ne 0 ] || return 0
  failed=yes
  # The last line git marks as the error: its advice may follow it
  reason=$(awk '/^(fatal|error):/ { marked = $0 } NF { last = $0 } END { print marked != "" ? marked : last }' "$scratch/errors")
  report "$1: failed: ${reason:-exit code $status}"
}




########################################################################
# What git is busy with is looked for once, before any step
common=$(git rev-parse --path-format=absolute --git-common-dir)
busy=''
rebasing=()
# The git directories themselves, so that a worktree whose directory is gone is looked at too
for directory in "$common" "$common"/worktrees/*/; do
  busy=${busy:-$(marker_in "$directory")}
  # A worktree that rebases or bisects a branch shows as detached, so git worktree list leaves it out
  for file in rebase-merge/head-name rebase-apply/head-name BISECT_START; do
    if [ -f "${directory%/}/$file" ]; then
      branch=$(<"${directory%/}/$file")
      rebasing+=("${branch#refs/heads/}")
    fi
  done
done
if [ -n "$busy" ]; then
  report "1 busy: git is busy: $busy is there"
else
  report '1 busy: nothing in progress'
fi




########################################################################
fetch_origin() {
  pruned=$(LC_ALL=C git remote prune origin --dry-run)
  pruned=$(sed -n 's/^ \* \[would prune\] //p' <<<"$pruned")
  stale=()
  [ -z "$pruned" ] || mapfile -t stale <<<"$pruned"
  # An automatic gc after the fetch would expire reflogs
  [ -z "$apply" ] || git -c gc.auto=0 -c maintenance.auto=false fetch --quiet --prune --no-prune-tags origin
  list "$(verb removed remove) tracking refs" "${stale[@]}"
  printf '%s\n' "${stale[@]}" >"$scratch/stale"
  report "2 fetch: $(verb removed remove) ${#stale[@]} tracking refs of branches origin no longer has"
}

run_step '2 fetch' fetch_origin




########################################################################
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

prune_records() {
  records=$(LC_ALL=C git worktree prune --dry-run --verbose 2>&1)
  records=$(sed -n 's#^Removing worktrees/\([^:]*\):.*#\1#p' <<<"$records")
  gone=()
  held=()
  [ -z "$records" ] || mapfile -t gone <<<"$records"
  for record in "${gone[@]}"; do
    if holds_work "$record"; then held+=("$record"); fi
  done
  if [ ${#held[@]} -gt 0 ]; then
    list 'records of gone worktrees with staged changes or commits no ref has' "${held[@]}"
    report "3 worktrees: no record removed, records holding work: ${#held[@]} (git worktree remove <path> drops one)"
  else
    [ -z "$apply" ] || git worktree prune
    list "$(verb removed remove) worktree records" "${gone[@]}"
    : >"$scratch/records_go"
    report "3 worktrees: $(verb removed remove) ${#gone[@]} records of gone directories"
  fi
}

run_step '3 worktrees' prune_records




########################################################################
is_protected() {
  [[ $1 == main || $1 == dev || $1 == "$default" ]]
}

# The default branch of origin: as origin says it, else as it was last known here
default_branch() {
  local symref known
  if symref=$(git ls-remote --symref origin HEAD 2>/dev/null); then
    sed -n 's#^ref: refs/heads/\(.*\)\tHEAD$#\1#p' <<<"$symref"
  elif known=$(git symbolic-ref --quiet refs/remotes/origin/HEAD); then
    echo "${known#refs/remotes/origin/}"
  fi
}

delete_local_branches() {
  default=$(default_branch)
  skip_prunable=''
  [ ! -e "$scratch/records_go" ] || skip_prunable=yes
  stale=()
  [ ! -s "$scratch/stale" ] || mapfile -t stale <"$scratch/stale"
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
  merging=()
  kept=()
  held_back=()
  while read -r branch upstream; do
    [ -n "$branch" ] || continue
    if is_protected "$branch" || grep -qxF -- "$branch" <<<"$used"; then continue; fi
    if [[ " ${rebasing[*]} " == *" $branch "* ]]; then
      held_back+=("$branch")
      continue
    fi
    base=$head
    # An upstream that the fetch removes no longer counts
    if [ -n "$upstream" ] && [[ " ${stale[*]} " != *" ${upstream#refs/remotes/} "* ]] &&
      git rev-parse --quiet --verify "$upstream" >/dev/null; then
      base=$upstream
    fi
    if git merge-base --is-ancestor "refs/heads/$branch" "$base"; then merging+=("$branch"); else kept+=("$branch"); fi
  done <<<"$merged"
  deleted=()
  refused=()
  for branch in "${merging[@]}"; do
    if [ -z "$apply" ] || reason=$(git -C "$dev_tree" branch --quiet -d -- "$branch" 2>&1); then
      deleted+=("$branch")
    else
      refused+=("$branch: ${reason%%$'\n'*}")
    fi
  done
  list "$(verb deleted delete) local branches" "${deleted[@]}"
  list 'kept, being rebased or bisected in a worktree' "${held_back[@]}"
  list 'kept, in dev but not in their upstream or HEAD, so git branch -d refuses' "${kept[@]}"
  list 'kept, git branch -d refused' "${refused[@]}"
  outcome="$(verb deleted delete) ${#deleted[@]} merged into dev, kept $((${#kept[@]} + ${#refused[@]})) that -d refuses"
  [ ${#held_back[@]} -eq 0 ] || outcome+=", ${#held_back[@]} being rebased or bisected"
  report "4 local branches: $outcome"
}

run_step '4 local branches' delete_local_branches



########################################################################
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

delete_remote_branches() {
  # What is merged is read from the tracking refs, which only a fetch brings up to date
  if [ ! -e "$scratch/stale" ]; then
    report '5 remote branches: skipped, none deleted: the fetch failed, so what is merged is not known'
    return
  fi
  default=$(default_branch)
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
  report "5 remote branches: $outcome"
}

run_step '5 remote branches' delete_remote_branches




########################################################################
list_ignored_files() {
  files=$(git ls-files -i -c --exclude-standard)
  ignored=()
  [ -z "$files" ] || mapfile -t ignored <<<"$files"
  list 'tracked files that an ignore rule covers' "${ignored[@]}"
  report "6 ignored files: ${#ignored[@]} tracked, left as they are (git rm --cached -- <file> stops tracking one)"
}

run_step '6 ignored files' list_ignored_files




########################################################################
# Sets gate to why a gate keeps gc from running, or to nothing. gate-log follows a running gate to
# its end: only its first line is read, then the follower is ended, on Windows with the process tree
# under it, where there is setsid with its process group
ask_for_gate() {
  local alone=() line='' follower
  ! command -v setsid >/dev/null || alone=(setsid)
  exec 3< <(exec "${alone[@]}" yarn work gate-log 2>/dev/null </dev/null)
  follower=$!
  IFS= read -r -t 60 line <&3 || true
  if [ -r "/proc/$follower/winpid" ]; then
    taskkill -F -T -PID "$(<"/proc/$follower/winpid")" >/dev/null 2>&1 || true
  fi
  kill -- "-$follower" 2>/dev/null || kill "$follower" 2>/dev/null || true
  exec 3<&-
  case $line in
    'No gate runs now.') gate='' ;;
    '--- '*) gate="a gate runs: ${line#--- }" ;;
    *) gate='yarn work gate-log does not say whether a gate runs' ;;
  esac
}

collect_garbage() {
  if [ -n "$busy" ]; then
    report "7 gc: skipped, git is busy: $busy is there; run this again when it has ended"
    return
  fi
  # gc would also expire reflogs, forget recorded conflict resolutions and remove worktree records
  keep=()
  for setting in gc.reflogExpire gc.reflogExpireUnreachable gc.rerereResolved gc.rerereUnresolved gc.worktreePruneExpire; do
    keep+=(-c "$setting=never")
  done
  patterns=$(git config --name-only --get-regexp '^gc\..+\.reflogexpire(unreachable)?$' || true)
  while read -r setting; do
    [ -z "$setting" ] || keep+=(-c "$setting=never")
  done <<<"$patterns"
  ask_for_gate
  if [ -n "$gate" ]; then
    report "7 gc: skipped, $gate; run this again when the gate has ended"
    return
  fi
  [ -z "$apply" ] || git "${keep[@]}" gc --quiet --prune="$prune"
  report "7 gc: $(verb ran run) git gc --prune=$prune, the reflog never expired"
}

run_step '7 gc' collect_garbage




########################################################################
refresh_index() {
  local here marker
  here=$(git rev-parse --path-format=absolute --git-dir)
  marker=$(marker_in "$here")
  if [ -n "$marker" ]; then
    report "8 index: skipped, git is busy in this checkout: $marker is there; run this again when it has ended"
    return
  fi
  [ -z "$apply" ] || git update-index -q --unmerged --refresh
  report "8 index: $(verb refreshed refresh) it"
}

run_step '8 index' refresh_index

cat "$scratch/summary"
[ -z "$failed" ] || exit 1
