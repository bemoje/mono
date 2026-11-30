#!/usr/bin/env bash

set -euo pipefail

yarn ts scripts/changeset.ts status || exit 1
yarn ts scripts/changeset.ts version || exit 1
yarn ci || exit 1
git add .; git commit -m "chore: auto-fixes"; git push 2>/dev/null || true
yarn build:libs || exit 1
yarn build:apps || exit 1
yarn npmPublish:libs || exit 1
yarn npmPublish:apps || exit 1
