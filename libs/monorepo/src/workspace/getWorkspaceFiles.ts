import type { Workspace } from './Workspace'
import { globSync } from 'glob'
import pathe from 'pathe'

/**
 * Lists the absolute paths of all TypeScript files in the 'src' directory of a workspace, sorted.
 * This includes test files and other files with a semantic extname prefix. Filter with `isSourceFile` or
 * `isTestFile`, or use `getWorkspaceSourceFiles` or `getWorkspaceTestFiles`.
 */
export function getWorkspaceFiles(workspace: Workspace): string[] {
  return globSync('src/**/*.{ts,tsx,mts,cts}', { cwd: workspace.path, ignore: '**/node_modules/**', posix: true })
    .map((filepath) => pathe.join(workspace.path, filepath))
    .sort()
}
