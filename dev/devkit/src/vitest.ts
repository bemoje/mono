import { findLinks } from '../../../yarn.plugin.ts'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import repo from '../../../repo.config.ts'

// What starts vitest in this repo: vitest itself, loaded from the repo root as
// it is written on disk. Started from a path written in another case (`c:/` for
// `C:/`), vitest loads itself twice, and every test file fails at its first
// describe block (https://github.com/vitest-dev/vitest/issues/11872). Without
// the script, yarn starts vitest's bin directly.
//
// Node runs this file without tsx, whose `--import` the workers of vitest would
// inherit.
process.chdir(fs.realpathSync.native(process.cwd()))
// Vite writes the config of vitest in one of them to load it, before a plugin
// runs
const [link] = findLinks(process.cwd(), repo.root.installedCaches)
if (link) {
  console.error(`${link} is a link, and vitest writes nothing through one: remove the link, and run this again.`)
  process.exitCode = 1
} else {
  // eslint-disable-next-line no-restricted-syntax -- a literal is resolved from this file, whose path keeps the case it was started with
  await import(pathToFileURL(`${repo.root.nodeModules}/vitest/vitest.mjs`).href)
}
