# Before a push: precommit with the install, the examples, the READMEs, knip, the dead files, the platform check and the unwritten tests.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

before=$(yarn work gate-tree)
# A run of its own, so that the steps after it run what it installed
yarn dk run $debug \
  install
yarn dk run $debug \
  cleanup \
  missing-dependencies \
  constraints \
  'run-examples --since-push' \
  readme \
  eslint \
  prettier
# The checks are of this tree: every step that rewrites is above, every step that only checks below
tree=$(yarn work gate-tree)
yarn work gate-rewrote "$before" "$tree"
yarn dk run $debug \
  'changeset check' \
  typecheck \
  knip \
  dead-files \
  platform-check \
  todo-tests \
  'vitest prepush'
yarn work gate-passed prepush "$tree"
