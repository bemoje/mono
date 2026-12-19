# Before a push: precommit with the install, the READMEs, knip, the platform check and the unwritten tests.
set -euo pipefail

yarn install
yarn dk run \
  cleanup \
  missing-dependencies \
  constraints \
  readme \
  eslint \
  prettier \
  typecheck \
  knip \
  platform-check \
  todo-tests \
  'vitest prepush'
yarn work gate-passed prepush
