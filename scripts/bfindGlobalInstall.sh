# Builds bfind and installs that build globally, in place of the one from npm: bash scripts/bfindGlobalInstall.sh
set -euo pipefail
cd "$(dirname "$0")/.."

yarn dk build bfind
packed=$(mktemp -d)
trap 'rm -rf "$packed"' EXIT
tarball=$(npm pack ./.dist/apps/bfind --pack-destination "$packed" | tail -1)
npm install -g "$packed/$tarball"
