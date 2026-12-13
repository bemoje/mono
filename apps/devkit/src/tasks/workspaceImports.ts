import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { indexTs } from './indexTs'
import { install } from './install'
import { prettier } from './prettier'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Fails on an import of a workspace by its own package name. With fix, it points each at the file instead. Which file
 * depends on the other files of the workspace, so it runs on all of them.
 */
export const workspaceImports = defineTask({
  name: 'workspace-imports',
  alias: 'wsi',
  summary: 'Fail on an import of a workspace by its own package name.',
  description: 'With --fix, replace each with a relative import.',
  // The source files of every lib and app, as `Workspace.files` finds them (the playground too)
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).sourceFiles
  },
  // The names of the workspaces
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).packageJsons
  }),
  // Without fix it only reads
  isSafeToKill: true,
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).sourceFiles
    },
    after: [install, prettier, emptyFiles, dashChars, indexTs],
  },
  run: async ({ log, isFix }) => {
    const { fixWorkspaceImports } = await import('../commands/fix_workspace_imports')
    await fixWorkspaceImports({ isFix }, { logger: taskLogger(log) })
  },
})
