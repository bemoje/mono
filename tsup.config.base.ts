import type { Options } from 'tsup'
import path from 'node:path'
import repo from './repo.config.ts'

const ENTRY = `${repo.workspace.src}/${repo.workspace.entry.lib}`

/**
 * What every lib is built with. A lib's tsup.config.ts spreads this and adds only what it builds differently:
 * `defineConfig({ ...base, platform: 'neutral' })`. The paths are from the lib's folder, where build-lib runs tsup.
 */
const base: Options = {
  entry: [ENTRY],
  splitting: false,
  bundle: true,
  skipNodeModulesBundle: true,
  platform: 'node',
  treeshake: 'recommended',
  tsconfig: repo.workspace.tsconfig,
  target: 'esnext',
  format: ['esm'],
  dts: ENTRY,
  outDir: path.posix.join(repo.workspace.build, path.posix.dirname(repo.libBuild.code)),
  removeNodeProtocol: false,
}

export default base
