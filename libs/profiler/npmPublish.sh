#!/usr/bin/env sh
cd dist || exit 1
npm publish --access public || { npm login && npm publish --access public; }
