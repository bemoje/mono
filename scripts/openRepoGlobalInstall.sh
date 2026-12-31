# Builds open-repo and installs that build globally, in place of the one from npm: bash scripts/openRepoGlobalInstall.sh
set -euo pipefail
cd "$(dirname "$0")/.."

yarn dk build open-repo
packed=$(mktemp -d)
trap 'rm -rf "$packed"' EXIT
tarball=$(npm pack ./.dist/apps/open-repo --pack-destination "$packed" | tail -1)
npm install -g "$packed/$tarball"
