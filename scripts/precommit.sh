# Before a commit: the checks that fix what they can, the changesets, and the tests the changes affect.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

before=$(yarn work gate-tree)
yarn dk run $debug \
  cleanup \
  missing-dependencies \
  constraints \
  eslint \
  prettier
# The checks are of this tree: every step that rewrites is above, every step that only checks below
tree=$(yarn work gate-tree)
yarn work gate-rewrote "$before" "$tree"
yarn dk run $debug \
  'changeset check' \
  typecheck \
  'vitest precommit'
yarn work gate-passed precommit "$tree"
