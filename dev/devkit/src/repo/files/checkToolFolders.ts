import repo from '../../../../../repo.config.ts'
import { resolveWritable } from './resolveWritable'

// Where the tools write by themselves
const TOOL_FOLDERS = [...Object.values(repo.root.caches), ...repo.root.installedCaches]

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
