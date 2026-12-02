import { defineConfig } from 'tsup'

// @type {import('tsup').defineConfig}
export default defineConfig({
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
  dtsResolve: true,
  outDir: 'dist/lib',
  removeNodeProtocol: false,
})
