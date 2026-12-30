# Before a release: prepush with the caches cleared and all the examples and tests, with coverage.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

held yarn install --check-cache
held yarn dk run $debug \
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
held yarn dk run $debug \
  'changeset check' \
  typecheck \
  knip \
  dead-files \
  platform-check \
  todo-tests \
  'vitest prepublish'
yarn work gate-passed prepublish "$tree"
