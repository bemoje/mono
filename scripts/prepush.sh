# Before a push: precommit with the install, the examples, the check of the READMEs, knip, the dead files, the platform check and the unwritten tests.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

before=$(yarn work gate-tree)
# No step of dk run, which cannot start where it lacks a package that a merge added
yarn work gate-install
yarn dk run $debug \
  cleanup \
  missing-dependencies \
  constraints \
  'run-examples --since-push' \
  eslint \
  prettier
# The checks are of this tree: every step that rewrites is above, every step that only checks below
tree=$(yarn work gate-tree)
yarn work gate-rewrote "$before" "$tree"
yarn dk run $debug \
  'changeset check' \
  typecheck \
  'readme --check' \
  knip \
  dead-files \
  platform-check \
  todo-tests \
  'vitest prepush'
yarn work gate-passed prepush "$tree"
