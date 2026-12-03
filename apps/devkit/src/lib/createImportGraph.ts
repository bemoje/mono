import type { ImportGraph } from '@bemoje/tasks/ImportGraph'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import fs from 'node:fs'
import { getWorkspaceSrcDirpaths } from '@bemoje/monorepo/getWorkspaceSrcDirpaths'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { repoGlobsOf } from './repoGlobs'
import upath from 'upath'

/** A file of code, which the graph can follow the imports of: TypeScript and JavaScript, of any module kind. */
const CODE = /\.[cm]?[jt]sx?$/

/**
 * What each file of the repo imports of the repo, for the tasks that follow imports (`'related'`), and for the config
 * files of code of every task: a map from a file to the files it imports directly, in its own workspace and in others,
 * imports of types too (ESLint reads the types), as paths from the root with forward slashes. Made with
 * `createDependencyGraph`, the tests and the config files included, from the `src` folder of every workspace and from
 * each config file of code that repo.config.ts declares (eslint.config.ts, repo.config.ts, a tsup.config.mjs): the
 * runner fingerprints such a config file by all it reaches, so that a change in a file it imports runs its tasks again.
 * A package, a built-in or an import that does not resolve is left out.
 *
 * A test that reads files while it runs without importing them is given an edge to each of them too, as `testReads`
 * declares them (their `// @reads` lines, read when the run started), so that a change in one of them runs that test.
 *
 * @param root - The repo root.
 * @param testReads - The tests that read files without importing them, and globs of those files. Default: what the
 * tests declare, read when the run started (`repoGlobsOf(root).testReads`).
 * @param configFiles - The config files of the repo, as paths from the root; those of code that are there are followed.
 * Default: every config file that repo.config.ts declares (`repoGlobsOf(root).configFiles`).
 * @param workspaces - Default: the workspaces of the root (`getWorkspaces`).
 */
export async function createImportGraph(
  root: string,
  testReads: Readonly<Record<string, readonly string[]>> = repoGlobsOf(root).testReads,
  configFiles: readonly string[] = Object.values(repoGlobsOf(root).configFiles).flat(),
  workspaces: Workspace[] = getWorkspaces(root)
): Promise<ImportGraph> {
  const configsOfCode = [...new Set(configFiles)].filter(
    (file) => CODE.test(file) && fs.existsSync(upath.join(root, file))
  )
  const graph = await createDependencyGraph({
    root,
    workspaces,
    entries: [...getWorkspaceSrcDirpaths(workspaces), ...configsOfCode],
    includeTests: true,
    includeConfigs: true,
  })
  const importGraph = new Map(
    [...graph.modules].map(([file, { dependencies }]) => [
      file,
      dependencies.filter(({ kind }) => kind === 'local' || kind === 'workspace').map(({ resolved }) => resolved),
    ])
  )
  for (const [testFile, globs] of Object.entries(testReads)) {
    const imported = importGraph.get(testFile) ?? []
    const read = (await expandGlobs(globs, { root })).filter((file) => file !== testFile)
    importGraph.set(testFile, [...new Set([...imported, ...read])])
  }
  return importGraph
}
