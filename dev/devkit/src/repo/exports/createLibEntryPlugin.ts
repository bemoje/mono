import type { Options } from 'tsup'
import upath from 'upath'

type EsbuildPlugin = NonNullable<Options['esbuildPlugins']>[number]

// A path from the file that imports it
const RELATIVE = /^\.\.?\//

/**
 * The esbuild plugin of the build of a lib: an import of an entry stays an import, of the file the
 * entry is built into, and is not bundled. So the code of an entry is in its own file only, and loads once whichever
 * way it is imported. An internal file is bundled into the entry that uses it, or into a file that the entries which
 * use it share (code splitting). Every file with code is directly in the output directory: the entries in a directory of it
 * are types, which nothing imports when it runs.
 *
 * The root config of tsup imports this file by its path, and its bundler bundles it: it imports no package of the
 * repo, which node cannot load from TypeScript.
 */
export function createLibEntryPlugin(): EsbuildPlugin {
  return {
    name: 'lib-entries',
    setup(build) {
      // tsup hands over the entries as the build names them: the source of each
      // by its path in the output directory
      const entryPoints = Object.entries(build.initialOptions.entryPoints as Record<string, string>)
      const builtBySource = new Map(
        entryPoints.map(([name, source]) => {
          return [withoutExtname(upath.resolve(source)), `./${name}.js`]
        })
      )
      build.onResolve({ filter: RELATIVE }, ({ kind, path, resolveDir }) => {
        const built =
          kind === 'entry-point' ? undefined : builtBySource.get(withoutExtname(upath.resolve(resolveDir, path)))
        return built === undefined ? undefined : { path: built, external: true }
      })
    },
  }
}

function withoutExtname(path: string): string {
  return path.replace(/\.ts$/, '')
}
