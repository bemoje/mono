import { NODE_MODULES } from '../internal/NODE_MODULES'
import type { Workspace } from './Workspace'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'
import { globSync } from 'glob'
import upath from 'upath'

/**
 * Lists the absolute paths of all TypeScript files in the 'src' directory of a workspace (`getWorkspaceSrcDirpath`),
 * sorted. This includes test files and other files with a semantic extname prefix. Filter with `isSourceFile` or
 * `isTestFile`, or use `getWorkspaceSourceFiles` or `getWorkspaceTestFiles`.
 */
export function getWorkspaceFiles(workspace: Workspace): string[] {
  const srcDirpath = getWorkspaceSrcDirpath(workspace)
  return globSync('**/*.{ts,tsx,mts,cts}', { cwd: srcDirpath, ignore: `**/${NODE_MODULES}**`, posix: true })
    .map((filepath) => upath.join(srcDirpath, filepath))
    .sort()
}
