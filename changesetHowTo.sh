#!/usr/bin/env bash
#
# How a change gets from a commit to a new version on npm in this repo, one step per command:
#
#   bash changesetHowTo.sh changed            1. which workspaces changed, and which have no changeset yet
#   bash changesetHowTo.sh dependents object  2. which workspaces bundle a lib, and so need a changeset with it
#   bash changesetHowTo.sh add                3. write a changeset (asks which packages, which bump, and a summary)
#   bash changesetHowTo.sh plan               4. the versions that the changesets add up to
#   bash changesetHowTo.sh version            5. apply them: bump versions, write CHANGELOG.md, delete the changesets
#   bash changesetHowTo.sh release            6. build everything and publish what is not on npm yet
#
# Steps 1 to 4 change nothing but the files in .changeset/. Step 5 rewrites package.json files. Step 6 publishes.
#
# A changeset is a markdown file in .changeset/: the packages it bumps and by how much, then the text that goes into
# their changelogs. It is committed together with the change it describes. Writing one by hand is fine:
#
#   ---
#   '@mono/string': patch
#   '@mono/cli': minor
#   ---
#
#   Fixed `strReplaceAll` for patterns with flags.
#
# patch = a fix, minor = something new that breaks nothing, major = a caller has to change their code.
# The names are the workspace names ('@mono/string', 'devkit'), not the names on npm ('@bemoje/string').
#
# Steps 5 and 6 also happen without this script: a push to main with changesets in it makes GitHub open a
# "Version Packages" pull request (step 5), and merging that one runs `yarn release` (step 6). See
# .github/workflows/release.yml. Do them here only when releasing from your own machine.

set -euo pipefail
cd "$(dirname "$0")"

# The commit to compare with in step 1: SINCE=v1.2.3 bash changesetHowTo.sh changed
since="${SINCE:-main}"

# The name in the package.json of a workspace folder.
workspace_name() {
  node -p "require('./$1/package.json').name"
}

# Whether a changeset names the package.
has_changeset() {
  grep -qsE "^['\"]?$1['\"]?: *(patch|minor|major)" .changeset/*.md
}

case "${1:-}" in
  changed)
    # Every workspace with a file that differs from $since: committed, uncommitted or new.
    {
      git diff --name-only "$since" -- libs apps
      git ls-files --others --exclude-standard -- libs apps
    } | cut -d/ -f1-2 | sort -u | while read -r dir; do
      [ -f "$dir/package.json" ] || continue
      name=$(workspace_name "$dir")
      if has_changeset "$name"; then mark='has a changeset'; else mark='NO CHANGESET'; fi
      printf '%-24s %-22s %s\n' "$name" "$dir" "$mark"
    done
    ;;

  dependents)
    # A lib is bundled into every workspace that has it in its devDependencies, so a change to @mono/object is also
    # a change to what those workspaces publish. Changesets does not see that: it bumps only the packages a changeset
    # names. Name the ones listed here next to the lib itself, as a patch at least.
    lib="@mono/${2:?Usage: bash changesetHowTo.sh dependents <lib dirname, e.g. object>}"
    for dir in libs/* apps/*; do
      [ -f "$dir/package.json" ] || continue
      if node -e "process.exit(require('./$dir/package.json').devDependencies?.['$lib'] ? 0 : 1)"; then
        name=$(workspace_name "$dir")
        if has_changeset "$name"; then mark='has a changeset'; else mark='NO CHANGESET'; fi
        printf '%-24s %-22s %s\n' "$name" "$dir" "$mark"
      fi
    done
    ;;

  add)
    # Lists the changed packages first. Space selects, enter confirms. Writes .changeset/<random-name>.md: commit it.
    yarn changeset
    ;;

  plan)
    yarn changeset status --verbose
    ;;

  version)
    # Adds each bump to the version that is in package.json now, so a version that was already bumped by hand is
    # bumped once more.
    yarn changeset version
    yarn install
    git status --short
    echo
    echo 'Look the changes over and commit them. Nothing is published yet.'
    ;;

  release)
    # Publishes every workspace whose version in package.json is not the one on npm (scripts/publish-all.mjs).
    yarn release
    ;;

  *)
    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
