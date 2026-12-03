import { defineTask } from '@bemoje/tasks/defineTask'
import { fixIndexTs } from './fixIndexTs'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/** The source files of every workspace, as `getWorkspaceFiles` finds them (the playground too). */
const SOURCE_FILES = ['{libs,apps}/*/src/**/*.{ts,tsx,mts,cts}']

/**
 * Points each import of a workspace by its own package name at the file instead. Which file depends on the other files
 * of the workspace, so it runs on all of them.
 */
export const fixWorkspaceImports = defineTask({
  name: 'fix-workspace-imports',
  description: 'Replace the imports of a workspace by its own package name with relative imports.',
  dependsOn: [fixIndexTs],
  inputFiles: SOURCE_FILES,
  // The names of the workspaces
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).packageJsons),
  outputFiles: SOURCE_FILES,
  run: async ({ log }) => {
    const { fixWorkspaceImportsAction } = await import('../commands/fix_workspace_imports')
    await fixWorkspaceImportsAction({ yes: true }, { logger: taskLogger(log) })
  },
})
