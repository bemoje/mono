import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { WorkspaceFolder } from '@bemoje/monorepo/WorkspaceFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { getWorkspaceDirpaths } from '@bemoje/monorepo/getWorkspaceDirpaths'
import { install } from './install'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/** The files of the workspaces, as `getEmptyWorkspaceFiles` looks at them: not node_modules, not dist. */
const workspaceFilesOf = (root: string) => [
  ...getWorkspaceDirpaths(root).map((dirpath) => `${dirpath}/**`),
  `!**/${WorkspaceFolder.build}/**`,
]

/**
 * Deletes the empty files of the workspaces, each changed file on its own. The first of the fixers, after the install,
 * which the fixers that come after it need.
 */
export const fixEmptyFiles = defineTask({
  name: 'fix-empty-files',
  description: 'Delete the empty files of the workspaces.',
  dependsOn: [install],
  inputFiles: ({ root }) => workspaceFilesOf(root),
  // The workspaces of the root package.json
  configFiles: withTaskCode(import.meta.url, [RepoRootFile.packageJson]),
  outputFiles: ({ root }) => workspaceFilesOf(root),
  granularity: 'file',
  run: async ({ files, root, log }) => {
    const { removeEmptyFiles } = await import('../commands/fix_empty_files')
    await removeEmptyFiles(files, taskLogger(log), root)
  },
})
