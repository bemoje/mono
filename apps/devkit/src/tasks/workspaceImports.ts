import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { indexTs } from './indexTs'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Fails on an import of a workspace by its own package name. With fix, it points each at the file instead. Which file
 * depends on the other files of the workspace, so it runs on all of them.
 */
export const workspaceImports = defineTask({
  name: 'workspace-imports',
  description:
    'Fail on an import of a workspace by its own package name; with --fix, replace each with a relative import.',
  // The source files of every lib and app, as `Workspace.files` finds them (the playground too)
  inputFiles: ({ root }) => repoGlobsOf(root).sourceFiles,
  // The names of the workspaces
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).packageJsons),
  // Without fix it only reads
  isSafeToKill: true,
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).sourceFiles,
    after: [install, emptyFiles, dashChars, indexTs],
  },
  run: async ({ log, isFix }) => {
    const { fixWorkspaceImportsAction } = await import('../commands/fix_workspace_imports')
    await fixWorkspaceImportsAction({ yes: true, isFix }, { logger: taskLogger(log) })
  },
})
