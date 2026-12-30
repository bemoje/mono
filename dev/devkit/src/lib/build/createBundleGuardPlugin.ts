import type { BundledWorkspace } from './BundledWorkspace'
import type { Plugin } from 'esbuild'
import { findStrayImports } from './findStrayImports'

/**
 * The esbuild plugin that fails a build whose bundle holds a file it may not: one that a path or a link leads to
 * outside the workspace's directory. It reads what esbuild says it bundled, so no way to import a file gets past it.
 *
 * The root config of tsup imports this file by its path, and its bundler bundles it: it imports no package of the
 * repo, which node cannot load from TypeScript.
 */
export function createBundleGuardPlugin(workspaces: readonly BundledWorkspace[]): Plugin {
  return {
    name: 'bundle-guard',
    setup({ initialOptions, onEnd }) {
      initialOptions.metafile = true
      const cwd = initialOptions.absWorkingDir ?? process.cwd()
      onEnd(({ metafile }) => {
        // There is none when the build failed before this
        const strays = metafile ? findStrayImports(metafile.inputs, { cwd, workspaces }) : []
        return {
          errors: strays.map((text) => {
            return { text }
          }),
        }
      })
    },
  }
}
