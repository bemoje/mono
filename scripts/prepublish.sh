# Before a release: prepush with the caches cleared and all the examples and tests, with coverage.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

before=$(yarn work gate-tree)
# No step of dk run, which cannot start where it lacks a package that a merge added
yarn work gate-install --check-cache
yarn dk run $debug \
  clear-caches \
  cleanup \
  missing-dependencies \
  constraints \
  run-examples \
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
  'vitest prepublish'
yarn work gate-passed prepublish "$tree"
