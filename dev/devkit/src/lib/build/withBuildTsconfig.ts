import repo from '../../../../../repo.config.ts'
import fs from 'fs-extra'
import { resolveRemovable } from '../../repo/files/resolveRemovable'

/**
 * Runs a build with a tsconfig of its own: a file in the workspace's directory that extends the workspace's own compiler
 * config with the given compiler options, and is removed when the build is done, also when it failed. It is a .temp.
 * file, which git ignores, and in the workspace's directory: there the types of node are found as from any tsconfig.
 */
export async function withBuildTsconfig<T>(
  wsDirpath: string,
  compilerOptions: Readonly<Record<string, unknown>>,
  /** Given the path of the tsconfig. */
  build: (tsconfig: string) => Promise<T>
): Promise<T> {
  const tsconfig = resolveRemovable(wsDirpath, 'tsconfig.build.temp.json')
  fs.outputJsonSync(tsconfig, { extends: `./${repo.workspace.tsconfig}`, compilerOptions })
  try {
    return await build(tsconfig)
  } finally {
    fs.removeSync(tsconfig)
  }
}
