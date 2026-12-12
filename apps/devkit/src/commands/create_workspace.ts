import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { WorkspaceBuildFile } from '@bemoje/monorepo/WorkspaceBuildFile'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTsconfigBasePathsJsonPath } from '../core/constants/paths'
import { renderIndexTsOfNewLib } from '../lib/newLibFiles'
import { renderPackageJsonOfNewLib } from '../lib/newLibFiles'
import { renderReadmeOfNewLib } from '../lib/newLibFiles'
import { renderTsconfigJsonOfNewLib } from '../lib/newLibFiles'
import { renderTsupConfigOfNewLib } from '../lib/newLibFiles'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'

export interface CreateWorkspaceOptions {
  yes?: boolean
  dryRun?: boolean
  quiet?: boolean
  silent?: boolean
  debug?: boolean
}

/**
 * Create a new library in the libs folder.
 *
 * @param workspaceName - The name of the library to create.
 */
export async function createLibsWorkspaceAction(
  workspaceName: string,
  options: CreateWorkspaceOptions = {},
  ctx: { logger: ConsoleLike }
) {
  ctx.logger.info(`Creating workspace: ${workspaceName}`)

  // The folder of the new lib, among the libs, and its files, by the names the build and the lib's index have
  const repoRootPath = getRepoRootDirpath()
  const path = upath.join(WorkspaceKind.lib, workspaceName)
  // A new lib is named as it is published: in the scope of the libs that are there
  const scopedLibraryName = `${scopeOfLibs()}/${workspaceName}`
  const lib = new Workspace({ path, root: repoRootPath, packageJson: { name: scopedLibraryName } })
  const tsupConfigPath = upath.join(lib.path, WorkspaceBuildFile.tsupConfig)
  const packageJsonPath = lib.packageJsonPath
  const readmeMdPath = upath.join(lib.path, WorkspaceBuildFile.readme)
  const tsconfigJsonPath = upath.join(lib.path, WorkspaceBuildFile.tsconfig)
  const indexTsPath = upath.join(lib.srcDir, WorkspaceEntryFile.lib)

  const { packageManager } = fs.readJsonSync(upath.join(repoRootPath, RepoRootFile.packageJson))

  // The path of the lib in tsconfig.paths.json, and its files
  const tsconfigBasePathsJsonPath = getTsconfigBasePathsJsonPath()
  const tsconfigBasePathsJson = fs.readJsonSync(tsconfigBasePathsJsonPath)
  tsconfigBasePathsJson.compilerOptions.paths[scopedLibraryName] = [`./${indexTsPath}`]
  const outputs: [string, string][] = [
    [
      upath.relative(repoRootPath, tsconfigBasePathsJsonPath),
      `${JSON.stringify(tsconfigBasePathsJson, null, 2)}\n`,
    ],
    [tsupConfigPath, renderTsupConfigOfNewLib()],
    [packageJsonPath, renderPackageJsonOfNewLib(scopedLibraryName, packageManager)],
    [readmeMdPath, renderReadmeOfNewLib(scopedLibraryName)],
    [tsconfigJsonPath, renderTsconfigJsonOfNewLib()],
    [indexTsPath, renderIndexTsOfNewLib()],
  ]

  // A dry run says what it would write into each file, and writes nothing
  for (const [filepath, content] of outputs) {
    if (options.dryRun) {
      if (!options.quiet && !options.silent) {
        ctx.logger.info(`dryRun. Not written: ${filepath}`)
        ctx.logger.log(content)
      }
    } else {
      fs.outputFileSync(lib.absolute(filepath), content)
    }
  }
  // JSON.stringify does not lay out JSON the way prettier does (an array of one path on one line): what is written is
  // laid out as prettier-check wants it.
  if (!options.dryRun) {
    await formatWithPrettier(
      outputs.map(([filepath]) => {
        return filepath
      }),
      repoRootPath
    )
  }
  ctx.logger.info(
    `${scopedLibraryName} is private: it is not built and not published. To publish it, take "private" out of its package.json.`
  )

  // The new lib is a workspace of the repo once it is installed: one install of the repo, in its root
  if (options.dryRun) {
    if (options.debug || (!options.quiet && !options.silent)) {
      ctx.logger.info(`dryRun. Not run: ${getPackageManager(repoRootPath).install().typed}`)
    }
    return
  }
  const stdio = options.debug ? 'inherit' : options.silent ? 'ignore' : options.quiet ? 'pipe' : 'inherit'
  await runInstall({ cwd: repoRootPath, stdio })
}

/**
 * Formats the files with prettier, in place, as prettier-check checks them: run in the repo root, whose ignore files
 * prettier reads from there. prettier is started as the repo declares it (`runRepoProgram`).
 *
 * @throws {Error} If prettier fails.
 */
async function formatWithPrettier(filepaths: string[], repoRootPath: string) {
  const { failed, all } = await runRepoProgram(
    'prettier',
    ['--write', '--ignore-unknown', '--log-level', 'warn', ...filepaths],
    { cwd: repoRootPath, reject: false, all: true }
  )
  if (failed) {
    throw new Error(`prettier could not format the files of the new lib:\n${all}`)
  }
}

/**
 * The npm scope that the libs of the repo are published under, e.g. '@bemoje'.
 *
 * @throws {Error} If the libs do not all have one and the same scope.
 */
function scopeOfLibs(): string {
  const scopes = new Set(
    getLibWorkspaces().map((workspace) => {
      return workspace.name.startsWith('@') ? workspace.name.split('/')[0] : ''
    })
  )
  const [scope] = scopes
  if (scopes.size !== 1 || !scope) {
    throw new Error(`The libs do not share one npm scope, so a new lib cannot be named after it: ${[...scopes]}`)
  }
  return scope
}
