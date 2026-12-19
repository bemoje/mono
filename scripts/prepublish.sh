# Before a release: prepush with the caches cleared and all the tests, with coverage.
set -euo pipefail
source "$(dirname "$0")/flags.sh" "$@"

held yarn install --check-cache
held yarn dk run \
  cleanup \
  missing-dependencies \
  constraints \
  readme \
  clear-caches \
  eslint \
  prettier \
  typecheck \
  knip \
  platform-check \
  todo-tests \
  'vitest prepublish'
yarn work gate-passed prepublish
