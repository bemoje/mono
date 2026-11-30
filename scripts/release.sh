#!/usr/bin/env bash

set -euo pipefail

yarn tsx scripts/changeset.ts status || exit 1
yarn tsx scripts/changeset.ts version || exit 1
yarn ci || exit 1
git add . || exit 1
git commit -m "chore: auto-fixes" || exit 1
git push || exit 1
yarn build:libs || exit 1
yarn build:apps || exit 1
yarn npmPublish:libs || exit 1
yarn npmPublish:apps || exit 1
