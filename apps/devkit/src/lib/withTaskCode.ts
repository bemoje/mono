import type { GlobScope } from '@bemoje/tasks/GlobScope'
import { TS_EXTENSIONS } from '@bemoje/monorepo/TS_EXTENSIONS'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { getLocalImportClosure } from '@bemoje/monorepo/getLocalImportClosure'
import upath from 'upath'

/** The code of each task, by its module and root: found once in a process, which is one run. */
const codeFiles = new Map<string, readonly string[]>()

/**
 * Makes the `configFiles` of a task: the globs you pass, plus the task's own code.
 *
 * Why: the runner skips a task when none of its files changed, and the code of a task is not one of its files. So
 * after an edit to that code the task would still be skipped. With its code among its config files, an edit to it
 * runs the task again on everything.
 *
 * "Its own code" is the file that `moduleUrl` names and every repo file which that file imports, directly or through
 * other files (an import of types only does not count). The built devkit has no source files: there the .cjs and
 * .mjs files of the bundle are its code.
 *
 * @example
 * // .yarnrc.yml, plus this file and every file it imports
 * configFiles: withTaskCode(import.meta.url, ['.yarnrc.yml'])
 *
 * @param moduleUrl - `import.meta.url`: it tells which file the task is in.
 * @param globs - The task's other config files: globs from the repo root, or a function of the root that returns
 * them.
 */
export function withTaskCode(
  moduleUrl: string | undefined,
  globs: readonly string[] | ((root: string) => readonly string[])
): (scope: GlobScope) => string[] {
  return ({ root }) => {
    const isSource = moduleUrl?.startsWith('file:') && TS_EXTENSIONS.includes(upath.extname(moduleUrl))
    const key = JSON.stringify([isSource ? moduleUrl : process.argv[1], root])
    let code = codeFiles.get(key)
    if (code === undefined) {
      code = isSource ? getLocalImportClosure([fileURLToPath(moduleUrl!)], root) : bundleFilesOf(process.argv[1])
      codeFiles.set(key, code)
    }
    return [...(typeof globs === 'function' ? globs(root) : globs), ...code]
  }
}

/** The code files of the bundle that node was started with: the .cjs and .mjs files of its folder, absolute. */
function bundleFilesOf(entry: string): string[] {
  const dir = upath.dirname(upath.resolve(entry))
  return fs
    .readdirSync(dir)
    .filter((file) => {
      return /\.[cm]js$/.test(file)
    })
    .sort()
    .map((file) => {
      return upath.join(dir, file)
    })
}
