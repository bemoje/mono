#!/usr/bin/env bash

set -euo pipefail

bash scripts/changesetHowTo.sh status || exit 1
bash scripts/changesetHowTo.sh version || exit 1
yarn ci || exit 1
git add . || exit 1
git commit -m "chore: auto-fixes" || exit 1
git push || exit 1
yarn build:libs || exit 1
yarn build:apps || exit 1
yarn npmPublish:libs || exit 1
yarn npmPublish:apps || exit 1
