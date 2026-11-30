#!/usr/bin/env bash

set -euo pipefail

yarn install || exit 1
yarn fix:fixEmptyFiles || exit 1
yarn fix:fixDashChars || exit 1
yarn fix:fixIndexTs || exit 1
yarn fix:fixWorkspaceImports || exit 1
yarn fix:fixMissingDependencies || exit 1
yarn lint:fix:all || exit 1
yarn format:write:all || exit 1
yarn typecheck || exit 1
yarn check:knip || exit 1
yarn check:missingTsdocFiles || exit 1
yarn test-coverage || exit 1
yarn test-coverage-full || exit 1
yarn readme || exit 1
yarn build:libs || exit 1
yarn build:apps || exit 1
