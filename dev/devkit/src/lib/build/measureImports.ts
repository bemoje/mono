import type { Plugin } from 'esbuild'
import { build } from 'esbuild'
import upath from 'upath'

const NAMESPACE = 'one-import'

/**
 * How many bytes of code a program gets that imports one name from a file and uses nothing else of it: what esbuild
 * takes of the file and of what it imports by a path, minified, the packages left out. In the order of the imports.
 */
export async function measureImports(imports: readonly { name: string; file: string }[]): Promise<number[]> {
  const entryNames = imports.map((_, index) => {
    return String(index)
  })
  const { metafile } = await build({
    entryPoints: entryNames.map((name) => {
      return { in: name, out: name }
    }),
    plugins: [oneImportPlugin(imports)],
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'node',
    target: 'esnext',
    outdir: '.',
    write: false,
    metafile: true,
    logLevel: 'silent',
  })
  return entryNames.map((name) => {
    return metafile.outputs[`${name}.js`]!.bytes
  })
}

/** Makes of each entry, the index of an import, a module with that import; and leaves every package out. */
function oneImportPlugin(imports: readonly { name: string; file: string }[]): Plugin {
  return {
    name: NAMESPACE,
    setup({ onResolve, onLoad }) {
      onResolve({ filter: /.*/ }, ({ kind, path }) => {
        if (kind === 'entry-point') {
          return { path, namespace: NAMESPACE }
        }
        const isPath = path.startsWith('.') || upath.isAbsolute(path)
        return isPath ? undefined : { path, external: true }
      })
      onLoad({ filter: /.*/, namespace: NAMESPACE }, ({ path }) => {
        const { name, file } = imports[Number(path)]!
        return { contents: `export { ${name} } from ${JSON.stringify(file)}`, resolveDir: upath.dirname(file) }
      })
    },
  }
}
