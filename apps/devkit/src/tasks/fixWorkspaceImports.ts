import { defineTask } from '@bemoje/tasks/defineTask'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Fails on an import of a workspace by its own package name. With fix, it points each at the file instead. Which file
 * depends on the other files of the workspace, so it runs on all of them.
 */
export const fixWorkspaceImports = defineTask({
  name: 'fix-workspace-imports',
  description:
    'Fail on an import of a workspace by its own package name; with --fix, replace each with a relative import.',
  // The source files of every lib and app, as `Workspace.files` finds them (the playground too)
  inputFiles: ({ root }) => repoGlobsOf(root).sourceFiles,
  // The names of the workspaces
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).packageJsons),
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).sourceFiles,
    after: [install, fixEmptyFiles, fixDashChars, fixIndexTs],
  },
  run: async ({ log, isFix }) => {
    const { fixWorkspaceImportsAction } = await import('../commands/fix_workspace_imports')
    await fixWorkspaceImportsAction({ yes: true, isFix }, { logger: taskLogger(log) })
  },
})
