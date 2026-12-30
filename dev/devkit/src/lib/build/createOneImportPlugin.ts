import type { Plugin } from 'esbuild'
import upath from 'upath'

const NAMESPACE = 'one-import'

/**
 * The esbuild plugin that measures imports: makes of each entry, the index of an import, a module with that import, and
 * leaves every package out.
 */
export function createOneImportPlugin(imports: readonly { name: string; file: string }[]): Plugin {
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
