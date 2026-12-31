# Before a release: prepush with the caches cleared and all the examples and tests, with coverage.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

before=$(yarn work gate-tree)
# A run of its own, so that the steps after it run what it installed
yarn dk run $debug \
  'install --check-cache'
yarn dk run $debug \
  clear-caches \
  cleanup \
  missing-dependencies \
  constraints \
  run-examples \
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
  'vitest prepublish'
yarn work gate-passed prepublish "$tree"
