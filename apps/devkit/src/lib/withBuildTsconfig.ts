import { WorkspaceBuildFile } from '@bemoje/monorepo/WorkspaceBuildFile'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Runs a build with a tsconfig of its own: a file in the workspace's folder that extends the workspace's tsconfig.json
 * with the given compiler options, and is removed when the build is done, also when it failed. It is a .temp. file,
 * which git ignores, and in the workspace's folder: there the types of node are found as from any tsconfig.
 *
 * @param build - Given the path of the tsconfig.
 */
export async function withBuildTsconfig<T>(
  wsDirpath: string,
  compilerOptions: Record<string, unknown>,
  build: (tsconfig: string) => Promise<T>
): Promise<T> {
  const tsconfig = upath.join(wsDirpath, 'tsconfig.build.temp.json')
  fs.outputJsonSync(tsconfig, { extends: `./${WorkspaceBuildFile.tsconfig}`, compilerOptions })
  try {
    return await build(tsconfig)
  } finally {
    fs.removeSync(tsconfig)
  }
}
