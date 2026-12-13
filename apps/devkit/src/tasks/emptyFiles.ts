import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { WorkspaceFolder } from '@bemoje/monorepo/WorkspaceFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { getWorkspaceDirpaths } from '@bemoje/monorepo/getWorkspaceDirpaths'
import { install } from './install'
import { prettier } from './prettier'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/** The files of the workspaces, as `getEmptyWorkspaceFiles` looks at them: not node_modules, not dist. */
const workspaceFilesOf = (root: string) => {
  return [
    ...getWorkspaceDirpaths(root).map((dirpath) => {
      return `${dirpath}/**`
    }),
    `!**/${WorkspaceFolder.build}/**`,
  ]
}

/**
 * Fails on the empty files of the workspaces, each changed file on its own. With fix, it deletes them: the first of
 * the fixers, after the install.
 */
export const emptyFiles = defineTask({
  name: 'empty-files',
  alias: 'ef',
  summary: 'Fail on the empty files of the workspaces.',
  description: 'With --fix, delete them.',
  inputFiles: ({ root }) => {
    return workspaceFilesOf(root)
  },
  // The workspaces of the root package.json
  configFiles: withTaskCode(import.meta.url, [RepoRootFile.packageJson]),
  // Without fix it only reads
  isSafeToKill: true,
  fixable: {
    outputFiles: ({ root }) => {
      return workspaceFilesOf(root)
    },
    after: [install, prettier],
  },
  granularity: 'file',
  run: async ({ files, root, log, isFix }) => {
    const { removeEmptyFiles } = await import('../commands/fix_empty_files')
    await removeEmptyFiles(files, taskLogger(log), root, { isFix })
  },
})
