import repo from '../../../../../repo.config.ts'
import { resolveWritable } from './resolveWritable'

// Where the tools write by themselves
const TOOL_DIRECTORIES = [...Object.values(repo.root.caches), ...repo.root.installedCaches] as const

/**
 * Checks the directories of the repo that the tools write in by themselves, before one is started.
 *
 * @throws If one is a link, or behind one, that leads out of the repo or to nothing.
 */
export function checkToolDirectories(root: string): void {
  for (const directory of TOOL_DIRECTORIES) {
    resolveWritable(root, directory)
  }
}
