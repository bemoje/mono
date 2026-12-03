import type { Logger } from '@bemoje/node/createLogger'
import { WorkspaceBuildFile } from '@bemoje/monorepo/WorkspaceBuildFile'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { createFileTemplates } from '../core/templates/lib/files'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTsconfigBasePathsJsonPath } from '../core/constants/paths'
import { getWorkspacePackageJsonPath } from '@bemoje/monorepo/getWorkspacePackageJsonPath'
import { getWorkspaceSrcDirpath } from '@bemoje/monorepo/getWorkspaceSrcDirpath'
import { loadDevkitConfig } from '../core/config/config'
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
  ctx: { logger: Logger }
) {
  ctx.logger.info(`Creating workspace: ${workspaceName}`)

  // The folder of the new lib, among the libs, and its files, by the names the build and the lib's index have
  const repoRootPath = getRepoRootDirpath()
  const relativePath = upath.join(WorkspaceKind.lib, workspaceName)
  const lib = { path: upath.join(repoRootPath, relativePath), relativePath }
  const rootPath = lib.path
  const tsupConfigMjsPath = upath.join(rootPath, WorkspaceBuildFile.tsupConfig)
  const packageJsonPath = getWorkspacePackageJsonPath(lib)
  const readmeMdPath = upath.join(rootPath, WorkspaceBuildFile.readme)
  const tsconfigJsonPath = upath.join(rootPath, WorkspaceBuildFile.tsconfig)
  const indexTsPath = upath.join(getWorkspaceSrcDirpath(lib), WorkspaceEntryFile.lib)

  // A new lib is named as it is published: in the scope of the libs that are there
  const scopedLibraryName = `${scopeOfLibs()}/${workspaceName}`

  // The built-in templates, with those the repo sets in the devkit part of its repo.config.ts in their place
  const files = createFileTemplates((await loadDevkitConfig(repoRootPath, ctx.logger.warn)).templates?.files)

  // The path of the lib in tsconfig.paths.json, and its files
  const tsconfigBasePathsJsonPath = getTsconfigBasePathsJsonPath()
  const tsconfigBasePathsJson = fs.readJsonSync(tsconfigBasePathsJsonPath)
  tsconfigBasePathsJson.compilerOptions.paths[scopedLibraryName] = [
    `./${upath.relative(repoRootPath, indexTsPath)}`,
  ]
  const outputs: [string, string][] = [
    [tsconfigBasePathsJsonPath, `${JSON.stringify(tsconfigBasePathsJson, null, 2)}\n`],
    [tsupConfigMjsPath, files.tsup.renderString()],
    [packageJsonPath, files.packageJson.renderString({ libraryName: scopedLibraryName })],
    [readmeMdPath, files.readmeMd.renderString({ libraryName: scopedLibraryName })],
    [tsconfigJsonPath, files.tsconfigJson.renderString()],
    [indexTsPath, files.indexTs.renderString()],
  ]

  // A dry run says what it would write into each file, and writes nothing
  for (const [filepath, content] of outputs) {
    if (options.dryRun) {
      if (!options.quiet && !options.silent) {
        ctx.logger.info(`dryRun. Not written: ${filepath}`)
        ctx.logger.log(content)
      }
    } else {
      fs.outputFileSync(filepath, content)
    }
  }
  // JSON.stringify does not lay out JSON the way prettier does (an array of one path on one line), and a template
  // may not either: what is written is laid out as prettier-check wants it.
  if (!options.dryRun) {
    await formatWithPrettier(
      outputs.map(([filepath]) => filepath),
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
  await runInstall({ cwd: repoRootPath, stdio, throwOnFailure: true })
}

/**
 * Formats the files with prettier, in place, as prettier-check checks them: run in the repo root, whose ignore files
 * prettier reads from there. prettier is started as the repo declares it (`runRepoProgram`).
 *
 * @throws {Error} If prettier fails.
 */
async function formatWithPrettier(filepaths: string[], repoRootPath: string) {
  const { exitCode, output } = await runRepoProgram(
    'prettier',
    ['--write', '--ignore-unknown', '--log-level', 'warn', ...filepaths],
    { cwd: repoRootPath }
  )
  if (exitCode) {
    throw new Error(`prettier could not format the files of the new lib:\n${output}`)
  }
}

/**
 * The npm scope that the libs of the repo are published under, e.g. '@bemoje'.
 *
 * @throws {Error} If the libs do not all have one and the same scope.
 */
function scopeOfLibs(): string {
  const scopes = new Set(
    getLibWorkspaces().map((workspace) => (workspace.name.startsWith('@') ? workspace.name.split('/')[0] : ''))
  )
  const [scope] = scopes
  if (scopes.size !== 1 || !scope) {
    throw new Error(`The libs do not share one npm scope, so a new lib cannot be named after it: ${[...scopes]}`)
  }
  return scope
}
