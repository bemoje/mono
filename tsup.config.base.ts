import type { Options } from 'tsup'

/**
 * What every lib is built with. A lib's tsup.config.ts spreads this and adds only what it builds differently:
 * `defineConfig({ ...base, platform: 'neutral' })`. The paths are from the lib's folder, where build-lib runs tsup.
 */
const base: Options = {
  entry: ['src/index.ts'],
  splitting: false,
  bundle: true,
  skipNodeModulesBundle: true,
  platform: 'node',
  treeshake: 'recommended',
  tsconfig: 'tsconfig.json',
  target: 'esnext',
  format: ['esm'],
  dts: 'src/index.ts',
  outDir: 'dist/lib',
  removeNodeProtocol: false,
}

export default base
