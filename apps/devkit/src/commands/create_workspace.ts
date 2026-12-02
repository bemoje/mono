import type { Logger } from '@bemoje/node/createLogger'
import { cliExec } from '../lib/cliExec'
import { createFileTemplates } from '../core/templates/lib/files'
import fs from 'fs-extra'
import { getConfigFile } from '../core/config/config'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTsconfigBasePathsJsonPath } from '../core/constants/paths'
import pathe from 'pathe'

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

  // lib dirpaths
  const repoRootPath = getRepoRootDirpath()
  const rootPath = pathe.join(repoRootPath, 'libs', workspaceName)
  const srcPath = pathe.join(rootPath, 'src')

  // lib filepaths
  const tsupConfigMjsPath = pathe.join(rootPath, 'tsup.config.mjs')
  const packageJsonPath = pathe.join(rootPath, 'package.json')
  const readmeMdPath = pathe.join(rootPath, 'README.md')
  const tsconfigJsonPath = pathe.join(rootPath, 'tsconfig.json')
  const indexTsPath = pathe.join(srcPath, 'index.ts')

  // A new lib is named as it is published: in the scope of the libs that are there
  const scopedLibraryName = `${scopeOfLibs()}/${workspaceName}`

  // The templates as the config file (devkit.config.json) has them: what is changed there is what gets written
  const files = createFileTemplates(getConfigFile().load().templates.files)

  // The path of the lib in tsconfig.paths.json, and its files
  const tsconfigBasePathsJsonPath = getTsconfigBasePathsJsonPath()
  const tsconfigBasePathsJson = fs.readJsonSync(tsconfigBasePathsJsonPath)
  tsconfigBasePathsJson.compilerOptions.paths[scopedLibraryName] = [`./libs/${workspaceName}/src/index.ts`]
  const outputs: [string, string][] = [
    [tsconfigBasePathsJsonPath, `${JSON.stringify(tsconfigBasePathsJson, null, 2)}\n`],
    [tsupConfigMjsPath, files.tsup.renderString()],
    [packageJsonPath, files.packageJson.renderString({ libraryName: scopedLibraryName })],
    [readmeMdPath, files.readmeMd.renderString({ libraryName: scopedLibraryName })],
    [tsconfigJsonPath, files.tsconfigJson.renderString()],
    [indexTsPath, files.indexTs.renderString()],
  ]

  // A dry run says what it would write, and writes nothing
  for (const [filepath, content] of outputs) {
    if (options.dryRun) {
      if (!options.quiet && !options.silent) {
        ctx.logger.info(`dryRun. Not written: ${filepath}`)
      }
    } else {
      fs.outputFileSync(filepath, content)
    }
  }
  ctx.logger.info(
    `${scopedLibraryName} is private: it is not built and not published. To publish it, take "private" out of its package.json.`
  )

  await cliExec(`yarn install`, { ...options, cwd: rootPath })
  await cliExec(`yarn install`, { ...options, cwd: repoRootPath })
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
