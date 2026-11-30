#!/usr/bin/env bash

set -euo pipefail

yarn install || exit 1
yarn fix || exit 1
yarn check || exit 1
yarn readme || exit 1
