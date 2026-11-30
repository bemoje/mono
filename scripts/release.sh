#!/usr/bin/env bash

set -euo pipefail

bash scripts/changesetHowTo.sh version || exit 1
yarn ci || exit 1
# yarn build:libs || exit 1
# yarn build:apps || exit 1
yarn release || exit 1
# yarn wsp 'libs/*' run npmPublish || exit 1
# yarn wsp 'apps/{pkg-runner,devkit}' run npmPublish || exit 1
