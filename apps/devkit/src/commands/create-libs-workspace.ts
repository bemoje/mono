import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { formatFilesOfNewLib } from '@bemoje/monorepo/formatFilesOfNewLib'
import fs from 'fs-extra'
import { getLibsScope } from '@bemoje/monorepo/getLibsScope'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { renderIndexTsOfNewLib } from '@bemoje/monorepo/renderIndexTsOfNewLib'
import { renderPackageJsonOfNewLib } from '@bemoje/monorepo/renderPackageJsonOfNewLib'
import { renderReadmeOfNewLib } from '@bemoje/monorepo/renderReadmeOfNewLib'
import { renderTsconfigJsonOfNewLib } from '@bemoje/monorepo/renderTsconfigJsonOfNewLib'
import { renderTsupConfigOfNewLib } from '@bemoje/monorepo/renderTsupConfigOfNewLib'
import { runInstall } from '@bemoje/monorepo/runInstall'
import upath from 'upath'

/** `dk create-libs-workspace <workspace>`: creates a new library in the libs folder, named by the argument. */
export async function createLibsWorkspaceAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['create-libs-workspace']>): Promise<void> {
  const [workspaceName] = args
  const { dryRun, quiet, silent, debug } = opts
  logger.info(`Creating workspace: ${workspaceName}`)

  // The folder of the new lib, among the libs, and its files, by the names the build and the lib's index have
  const path = upath.join(repo.kinds.lib, workspaceName)
  // A new lib is named as it is published: in the scope of the libs that are there
  const scopedLibraryName = `${getLibsScope()}/${workspaceName}`
  const lib = new Workspace({ path, root: getRepoRootDirpath(), packageJson: { name: scopedLibraryName } })
  const tsupConfigPath = upath.join(lib.path, repo.workspace.tsupConfig)
  const packageJsonPath = lib.packageJsonPath
  const readmeMdPath = upath.join(lib.path, repo.workspace.readme)
  const tsconfigJsonPath = upath.join(lib.path, repo.workspace.tsconfig)
  const indexTsPath = upath.join(lib.srcDir, repo.workspace.entry.lib)

  const rootPackageJson = fs.readJsonSync(repo.paths.packageJson)

  // The path of the lib in tsconfig.paths.json, and its files
  const tsconfigPaths = repo.paths.tsconfigPaths
  const tsconfigBasePathsJson = fs.readJsonSync(tsconfigPaths)
  tsconfigBasePathsJson.compilerOptions.paths[scopedLibraryName] = [`./${indexTsPath}`]
  const outputs: [string, string][] = [
    [tsconfigPaths, `${JSON.stringify(tsconfigBasePathsJson, null, 2)}\n`],
    [tsupConfigPath, renderTsupConfigOfNewLib()],
    [packageJsonPath, renderPackageJsonOfNewLib(scopedLibraryName, rootPackageJson)],
    [readmeMdPath, renderReadmeOfNewLib(scopedLibraryName)],
    [tsconfigJsonPath, renderTsconfigJsonOfNewLib()],
    [indexTsPath, renderIndexTsOfNewLib()],
  ]

  // A dry run says what it would write into each file, and writes nothing
  for (const [filepath, content] of outputs) {
    if (dryRun) {
      if (!quiet && !silent) {
        logger.info(`dryRun. Not written: ${filepath}`)
        logger.log(content)
      }
    } else {
      fs.outputFileSync(lib.absolute(filepath), content)
    }
  }
  // JSON.stringify does not lay out JSON the way prettier does (an array of one path on one line): what is written is
  // laid out as prettier-check wants it.
  if (!dryRun) {
    await formatFilesOfNewLib(
      outputs.map(([filepath]) => {
        return filepath
      })
    )
  }
  logger.info(
    `${scopedLibraryName} is private: it is not built and not published. To publish it, take "private" out of its package.json.`
  )

  // The new lib is a workspace of the repo once it is installed: one install of the repo, in its root
  if (dryRun) {
    if (debug || (!quiet && !silent)) {
      logger.info(`dryRun. Not run: ${getPackageManager().install().typed}`)
    }
    return
  }
  const stdio = debug ? 'inherit' : silent ? 'ignore' : quiet ? 'pipe' : 'inherit'
  await runInstall({ stdio })
}
