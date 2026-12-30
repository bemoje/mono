import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

// The entry of `yarn vitest`: vitest itself, loaded from the repo root as it is
// written on disk. Started from a path written in another case (`c:/` for
// `C:/`), vitest loads itself twice, and every test file fails at its first
// describe block (https://github.com/vitest-dev/vitest/issues/11872). Without
// the script, yarn starts vitest's bin directly.
//
// Node runs this file without tsx, whose `--import` the workers of vitest would
// inherit.
process.chdir(fs.realpathSync.native(process.cwd()))
// eslint-disable-next-line no-restricted-syntax -- a literal is resolved from this file, whose path keeps the case it was started with
await import(pathToFileURL('node_modules/vitest/vitest.mjs').href)
