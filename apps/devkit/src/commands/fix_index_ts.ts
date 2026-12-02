import type { Logger } from '@bemoje/node/createLogger'
import cp from 'child_process'
import { createLibIndexFiles } from '@bemoje/monorepo/createLibIndexFiles'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import pathe from 'pathe'

export async function fixIndexTsAction(
  dirnames: string[],
  opts: { ignore?: string[]; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const repoRoot = getRepoRootDirpath()
  const libs = getLibWorkspaces(repoRoot)
    .filter((workspace) => !dirnames.length || dirnames.includes(pathe.basename(workspace.path)))
    .filter((workspace) => !opts.ignore?.includes(pathe.basename(workspace.path)))

  const changedFiles: string[] = []
  for (const workspace of libs) {
    const { indexTs, indexTestTs, exports } = createLibIndexFiles(workspace)

    // Every file of the lib also gets an entry in the `exports` of its package.json, under its own name, so that it
    // can be imported by itself ('@bemoje/object/entriesOf'). The package.json is written only when the entries
    // differ: JSON.stringify does not lay the file out the way prettier does.
    const pkgPath = pathe.join(workspace.path, 'package.json')
    const pkg = await fs.readJson(pkgPath)
    const changed = [
      JSON.stringify(pkg.exports) === JSON.stringify(exports)
        ? undefined
        : await outputFileIfChanged(pkgPath, `${JSON.stringify({ ...pkg, exports }, null, 2)}\n`, logger),
      await outputFileIfChanged(pathe.join(workspace.path, 'src/index.ts'), indexTs, logger),
      await outputFileIfChanged(pathe.join(workspace.path, 'src/index.test.ts'), indexTestTs, logger),
    ]
    changedFiles.push(...changed.filter((fp) => fp !== undefined).map((fp) => pathe.relative(repoRoot, fp)))
  }

  // Staged as paths of their own, each one an argument: nothing is staged when nothing changed
  if (opts.addToStaged && changedFiles.length) {
    cp.execFileSync('git', ['add', '--', ...changedFiles], { cwd: repoRoot, stdio: 'inherit' })
  }
}
