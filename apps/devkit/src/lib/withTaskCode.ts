import type { GlobScope } from '@bemoje/tasks/GlobScope'
import { TS_EXTENSIONS } from '@bemoje/monorepo/TS_EXTENSIONS'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { getLocalImportClosure } from '@bemoje/monorepo/getLocalImportClosure'
import upath from 'upath'

/** The code of each task, by its module and root: found once in a process, which is one run. */
const codeFiles = new Map<string, readonly string[]>()

/**
 * The config files of a task, its own code among them: a change in the code of a task means that everything it works
 * on is worked on again.
 *
 * Run from source (the module of the task is a .ts file), its code is the file of the task and every file of the repo
 * that it imports, however deep, types apart (`getLocalImportClosure`): the helpers, the devkit command it calls and
 * the libs that command uses. Run as the built bundle, there is no such file: its code is the bundle, the .cjs and
 * .mjs files beside the file that node was started with (absolute paths when it is outside the repo).
 *
 * The code is found once for a module and a root, the first time it is asked for.
 *
 * @param moduleUrl - `import.meta.url` of the task's module. The bundle has none.
 * @param globs - The other config files of the task, from the root, or a function of the root that gives them (one
 * that reads the globs the run made when it started, `repoGlobsOf`).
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
    .filter((file) => /\.[cm]js$/.test(file))
    .sort()
    .map((file) => upath.join(dir, file))
}
