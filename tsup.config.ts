import type { Options } from 'tsup'
import { createLibEntryPlugin } from './dev/devkit/src/repo/exports/createLibEntryPlugin.ts'
import path from 'node:path'
import repo from './repo.config.ts'

/**
 * What every lib is built with. A lib's tsup.config.ts spreads this and adds only what it builds differently:
 * `defineConfig({ ...base, platform: 'neutral' })`. The paths are from the lib's folder, where dk build runs tsup. The
 * entries are not here: dk build names them, one for each export of the lib (`getLibEntries`), and builds a file and a
 * declaration file of each.
 */
const base: Options = {
  // What entries share is a file they import: code in two files would run twice, and keep its state twice
  splitting: true,
  bundle: true,
  skipNodeModulesBundle: true,
  platform: 'node',
  treeshake: 'recommended',
  tsconfig: repo.workspace.tsconfig,
  target: 'esnext',
  format: ['esm'],
  outDir: path.posix.join(repo.workspace.build, path.posix.dirname(repo.libBuild.code)),
  removeNodeProtocol: false,
  esbuildPlugins: [createLibEntryPlugin()],
}

export default base
