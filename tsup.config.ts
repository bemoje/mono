import type { Options } from 'tsup'
import { createSideEffectEntryPlugin } from './apps/devkit/src/repo/exports/createSideEffectEntryPlugin.ts'
import path from 'node:path'
import repo from './repo.config.ts'

/**
 * What every lib is built with. A lib's tsup.config.ts spreads this and adds only what it builds differently:
 * `defineConfig({ ...base, platform: 'neutral' })`. The paths are from the lib's folder, where dk build runs tsup. The
 * entries are not here: dk build names them, the index and the side-effect entries of the lib
 * (`getLibSideEffectEntries`), and builds a declaration file of each.
 */
const base: Options = {
  splitting: false,
  bundle: true,
  skipNodeModulesBundle: true,
  platform: 'node',
  treeshake: 'recommended',
  tsconfig: repo.workspace.tsconfig,
  target: 'esnext',
  format: ['esm'],
  outDir: path.posix.join(repo.workspace.build, path.posix.dirname(repo.libBuild.code)),
  removeNodeProtocol: false,
  esbuildPlugins: [createSideEffectEntryPlugin(path.resolve(repo.workspace.src))],
}

export default base
