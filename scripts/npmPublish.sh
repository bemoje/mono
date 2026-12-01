#!/usr/bin/env sh
# Publishes ./dist of the current workspace to npm, authenticating with NPM_TOKEN.
# Does nothing, and succeeds, when the workspace is private, and when the version in ./dist/package.json is already
# on npm.
# Refuses to publish while the changesets CLI shows version bumps that are not applied yet.
#
# NPM_TOKEN is taken from the environment (CI), or else from the .env file in the repo root.
# For npm not to ask for a one-time password, it must be a granular access token with "Bypass 2FA" enabled.
#
# Extra args are passed on to npm, e.g. `yarn workspace @bemoje/eslint npmPublish --dry-run`.

root=$(cd "$(dirname "$0")/.." && pwd) || exit 1

# A workspace that is private is not published, and not built either (build-lib-bundle.ts): there is no dist.
if [ "$(node -p "require('./package.json').private === true")" = "true" ]; then
  echo "$(node -p "require('./package.json').name") is private: not published"
  exit 0
fi

cd dist || exit 1

# First: when npm already has this version there is nothing to publish. Say so and succeed, where `npm publish`
# would fail. Asked for by name and version, so it also holds when the version on npm is not the latest one.
name=$(node -p "require('./package.json').name") || exit 1
version=$(node -p "require('./package.json').version") || exit 1
if [ "$(npm view "$name@$version" version 2>/dev/null)" = "$version" ]; then
  echo "$name@$version already published"
  exit 0
fi

# Second: no version bump may be waiting in .changeset. `yarn changeset version` adds its bump to the version that is
# in package.json, so publishing before it runs gives a package two releases for one change.
status_file=".cache/changeset-status.$$.json"
# `yarn run -B changeset` is the changesets CLI. `yarn changeset` is scripts/changeset.ts, which writes no such file.
status_out=$(cd "$root" && mkdir -p .cache && yarn run -B changeset status --output="$status_file" 2>&1)
status_code=$?
if [ "$status_code" -ne 0 ]; then
  case "$status_out" in
    # It fails when packages differ from the base branch and there is no changeset at all: nothing is waiting then.
    *"no changesets were found"*) ;;
    *)
      echo "$status_out" >&2
      echo "Could not tell whether version bumps are pending: \`yarn run -B changeset status\` failed." >&2
      exit 1
      ;;
  esac
else
  pending=$(cd "$root" && node -p "
    JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'))
      .releases.filter((r) => r.type !== 'none')
      .map((r) => '  ' + r.name + ': ' + r.oldVersion + ' -> ' + r.newVersion + ' (' + r.type + ')')
      .join('\n')
  " "$status_file") || exit 1
  rm -f "$root/$status_file"
  if [ -n "$pending" ]; then
    echo "Not publishing $name@$version: version bumps are pending in .changeset." >&2
    echo "$pending" >&2
    echo "Run \`yarn changeset version\` first, then build and publish." >&2
    exit 1
  fi
fi

if [ -z "$NPM_TOKEN" ] && [ -f "$root/.env" ]; then
  # Read only this key instead of sourcing the file, so CRLF line endings and quoted values are fine.
  NPM_TOKEN=$(sed -n 's/^NPM_TOKEN=//p' "$root/.env" | tail -n 1 | tr -d '\r"'"'")
fi

if [ -z "$NPM_TOKEN" ]; then
  echo "NPM_TOKEN is not set and was not found in $root/.env" >&2
  exit 1
fi

export NPM_TOKEN

npm publish --access public --userconfig "$root/scripts/publish.npmrc" "$@"
