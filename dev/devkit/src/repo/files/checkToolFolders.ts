import repo from '../../../../../repo.config.ts'
import { resolveWritable } from './resolveWritable'

const { caches, nodeModules } = repo.paths

// Where the tools write by themselves: the caches, and what jiti (for ESLint
// and knip), vite and vitest keep among the installed packages
const TOOL_FOLDERS = [
  ...Object.values(caches),
  ...['.cache', '.vite-temp', '.vitest-cache'].map((folder) => {
    return `${nodeModules}/${folder}`
  }),
]

/**
 * Checks the folders of the repo that the tools write in by themselves, before one is started.
 *
 * @throws If one is a link, or behind one, that leads out of the repo or to nothing.
 */
export function checkToolFolders(root: string): void {
  for (const folder of TOOL_FOLDERS) {
    resolveWritable(root, folder)
  }
}
