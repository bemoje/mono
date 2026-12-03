import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { Logger } from '@bemoje/node/createLogger'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { createLibIndexFiles } from '@bemoje/monorepo/createLibIndexFiles'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspacePackageJsonPath } from '@bemoje/monorepo/getWorkspacePackageJsonPath'
import { getWorkspaceSrcDirpath } from '@bemoje/monorepo/getWorkspaceSrcDirpath'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { runGitSync } from '@bemoje/node/runGitSync'
import { testFileOf } from '../lib/testFileOf'
import upath from 'upath'

export async function fixIndexTsAction(
  dirnames: string[],
  opts: { ignore?: string[]; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const repoRoot = getRepoRootDirpath()
  const libs = getLibWorkspaces(repoRoot)
    .filter((workspace) => !dirnames.length || dirnames.includes(upath.basename(workspace.path)))
    .filter((workspace) => !opts.ignore?.includes(upath.basename(workspace.path)))

  const changedFiles: string[] = []
  const sameNames: ConfigProblem[] = []
  for (const workspace of libs) {
    const { indexTs, indexTestTs, exports, problems } = createLibIndexFiles(workspace)
    sameNames.push(...problems)

    // Every file of the lib also gets an entry in the `exports` of its package.json, under its own name, so that it
    // can be imported by itself ('@bemoje/object/entriesOf'). The package.json is written only when the entries
    // differ: JSON.stringify does not lay the file out the way prettier does.
    const pkgPath = getWorkspacePackageJsonPath(workspace)
    const pkg = await fs.readJson(pkgPath)
    const srcDirpath = getWorkspaceSrcDirpath(workspace)
    const changed = [
      JSON.stringify(pkg.exports) === JSON.stringify(exports)
        ? undefined
        : await outputFileIfChanged(pkgPath, `${JSON.stringify({ ...pkg, exports }, null, 2)}\n`, logger),
      await outputFileIfChanged(upath.joinSafe(srcDirpath, WorkspaceEntryFile.lib), indexTs, logger),
      await outputFileIfChanged(
        upath.joinSafe(srcDirpath, testFileOf(WorkspaceEntryFile.lib)),
        indexTestTs,
        logger
      ),
    ]
    changedFiles.push(...changed.filter((fp) => fp !== undefined).map((fp) => upath.relative(repoRoot, fp)))
  }

  // Staged as paths of their own, each one an argument: nothing is staged when nothing changed
  if (opts.addToStaged && changedFiles.length) {
    runGitSync(['add', '--', ...changedFiles], { cwd: repoRoot, stdio: 'inherit' })
  }

  // Two files of a lib with the same name are one entry of its exports, which no writing fixes: a file has to be
  // renamed. Everything else is written first, so the rest of the repo is as it should be.
  if (sameNames.length) {
    sameNames.forEach((problem) => logger.error(problem.message))
    const entries = sameNames.map(({ file, key }) => `${file} ${key.replace(/^exports\[(.*)\]$/, '$1')}`)
    throw new Error(`Names that stand for more than one file of a lib: ${entries.join(', ')}`)
  }
}
