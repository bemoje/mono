#!/usr/bin/env bash

set -euo pipefail

yarn install
yarn fix
yarn check
yarn readme
