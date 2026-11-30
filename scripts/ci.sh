#!/usr/bin/env bash

set -euo pipefail

yarn fix:fixEmptyFiles && \
yarn fix:fixDashChars && \
yarn fix:fixIndexTs && \
yarn fix:fixVitestImports && \
yarn fix:fixWorkspaceImports && \
yarn fix:fixMissingDependencies && \
yarn lint:fix && \
yarn format:write:all && \
yarn typecheck && \
yarn check:knip && \
yarn check:missingTsdocFiles && \
yarn test-coverage && \
yarn readme && \
yarn build:libs && \
yarn build:apps && \
yarn readme
