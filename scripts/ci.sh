#!/usr/bin/env bash

set -euo pipefail

yarn install || exit 1
yarn fix || exit 1
yarn lint:fix:all || exit 1
yarn format:write:all || exit 1
yarn check || exit 1
yarn test-coverage || exit 1
# yarn test-coverage-full || exit 1
yarn readme || exit 1
yarn build:libs || exit 1
yarn build:apps || exit 1
