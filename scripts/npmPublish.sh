#!/usr/bin/env sh
# Publishes ./dist of the current workspace to npm, authenticating with NPM_TOKEN.
#
# NPM_TOKEN is taken from the environment (CI), or else from the .env file in the repo root.
# For npm not to ask for a one-time password, it must be a granular access token with "Bypass 2FA" enabled.
#
# Extra args are passed on to npm, e.g. `yarn workspace @mono/eslint npmPublish --dry-run`.

root=$(cd "$(dirname "$0")/.." && pwd) || exit 1

if [ -z "$NPM_TOKEN" ] && [ -f "$root/.env" ]; then
  # Read only this key instead of sourcing the file, so CRLF line endings and quoted values are fine.
  NPM_TOKEN=$(sed -n 's/^NPM_TOKEN=//p' "$root/.env" | tail -n 1 | tr -d '\r"'"'")
fi

if [ -z "$NPM_TOKEN" ]; then
  echo "NPM_TOKEN is not set and was not found in $root/.env" >&2
  exit 1
fi

export NPM_TOKEN

cd dist || exit 1
npm publish --access public --userconfig "$root/scripts/publish.npmrc" "$@"
