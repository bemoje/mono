import type { Options } from 'tsup'
import { createBundleGuardPlugin } from './dev/devkit/src/lib/build/createBundleGuardPlugin.ts'
import { createLibEntryPlugin } from './dev/devkit/src/repo/exports/createLibEntryPlugin.ts'
import path from 'node:path'
import repo from './repo.config.ts'

// What every lib is built with. A lib's own config spreads this and adds only
// what it builds differently, as another platform. The paths are from the lib's
// directory, where `dk build` runs tsup. The entries are not here: the build
// names them, one for each export of the lib, and builds a file and a
// declaration file of each.
const base: Options = {
  // What entries share is a file they import: code in two files would run
  // twice, and keep its state twice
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
  // `dk build` runs tsup in the lib's directory, the only one it bundles from
  esbuildPlugins: [createLibEntryPlugin(), createBundleGuardPlugin([{ dirpath: process.cwd() }])],
}

export default base
