#!/usr/bin/env sh
workdir=$(pwd)
(
  cd dist;
  npx dotenv run -- npm publish --access public
) || exit 1
cd "$workdir" || exit 1
