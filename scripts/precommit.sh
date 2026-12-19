# Before a commit: the checks that fix what they can, and the tests the changes affect.
set -euo pipefail

yarn dk run \
  cleanup \
  missing-dependencies \
  constraints \
  eslint \
  prettier \
  typecheck \
  'vitest precommit'
yarn work gate-passed precommit
