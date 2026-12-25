import type { Options } from 'tsup'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'

type EsbuildPlugin = NonNullable<Options['esbuildPlugins']>[number]

// A path from the file that imports it
const RELATIVE = /^\.\.?\//

/**
 * The esbuild plugin of the build of a lib: a side-effect entry (`getLibSideEffectEntries`, an entry of the build
 * beside the index) imports what it imports of the lib from the built index, `./index.js`, and does not bundle it,
 * so that the lib's code and state load once, also where the index is imported too. Such an entry imports nothing of
 * the lib but its exports, the files of src/ and src/types/: any other file of src/ is an error.
 *
 * The root tsup.config.ts imports this file by its path, and its bundler bundles it: it imports no package of the
 * repo, which node cannot load from TypeScript.
 *
 * @param srcDir - The src folder of the lib, absolute.
 */
export function createSideEffectEntryPlugin(srcDir: string): EsbuildPlugin {
  const src = upath.resolve(srcDir)
  const index = upath.join(src, repo.workspace.entry.lib)
  const exportFolders = new Set([src, upath.join(src, repo.workspace.types)])
  return {
    name: 'side-effect-entries',
    setup(build) {
      const entries = new Set(
        Object.values(build.initialOptions.entryPoints ?? {})
          .map((entry: string | { in: string }) => {
            return upath.resolve(typeof entry === 'string' ? entry : entry.in)
          })
          .filter((entry) => {
            return entry !== index
          })
      )
      build.onResolve({ filter: RELATIVE }, ({ path, importer, resolveDir }) => {
        const target = upath.resolve(resolveDir, path)
        if (!entries.has(upath.normalize(importer)) || !target.startsWith(`${src}/`)) {
          return
        }
        if (exportFolders.has(upath.dirname(target))) {
          return { path: `./${upath.basename(repo.libBuild.code)}`, external: true }
        }
        return {
          errors: [
            {
              text: `${upath.relative(src, importer)} is a side-effect entry: it imports only the exports of the lib (src/ and src/types/), which it takes from the built index, and not ${path}.`,
            },
          ],
        }
      })
    },
  }
}
