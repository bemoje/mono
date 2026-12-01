import type { Logger } from '@bemoje/node'
import { cliExec } from '../lib/cliExec'
import { createFileTemplates } from '../core/templates/lib/files'
import fs from 'fs-extra'
import { getConfigFile } from '../core/config/config'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTsconfigBasePathsJsonPath } from '../core/constants/paths'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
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

  // lib dirpaths
  const repoRootPath = getRepoRootDirpath()
  const rootPath = upath.join(repoRootPath, 'libs', workspaceName)
  const srcPath = upath.join(rootPath, 'src')

  // lib filepaths
  const tsupConfigMjsPath = upath.join(rootPath, 'tsup.config.mjs')
  const packageJsonPath = upath.join(rootPath, 'package.json')
  const readmeMdPath = upath.join(rootPath, 'README.md')
  const tsconfigJsonPath = upath.join(rootPath, 'tsconfig.json')
  const indexTsPath = upath.join(srcPath, 'index.ts')

  // A new lib is named as it is published: in the scope of the libs that are there
  const scopedLibraryName = `${scopeOfLibs()}/${workspaceName}`

  // Add path to tsconfig.json
  const tsconfigBasePathsJsonPath = getTsconfigBasePathsJsonPath()
  const tsconfigBasePathsJson = fs.readJsonSync(tsconfigBasePathsJsonPath)
  tsconfigBasePathsJson.compilerOptions.paths[scopedLibraryName] = [`./libs/${workspaceName}/src/index.ts`]
  fs.outputJsonSync(tsconfigBasePathsJsonPath, tsconfigBasePathsJson, { spaces: 2 })

  // Create src folder
  fs.mkdirSync(srcPath, { recursive: true })

  // The templates as the config file (devkit.config.json) has them: what is changed there is what gets written
  const files = createFileTemplates(getConfigFile().load().templates.files)

  // Create tsup.config.mjs
  fs.outputFileSync(
    tsupConfigMjsPath, //
    files.tsup.renderString()
  )

  // Create package.json
  fs.outputFileSync(
    packageJsonPath, //
    files.packageJson.renderString({ libraryName: scopedLibraryName })
  )

  // Create README.md
  fs.outputFileSync(
    readmeMdPath, //
    files.readmeMd.renderString({ libraryName: scopedLibraryName })
  )

  // Create tsconfig.json
  fs.outputFileSync(
    tsconfigJsonPath, //
    files.tsconfigJson.renderString()
  )

  // Create index.ts
  fs.outputFileSync(
    indexTsPath, //
    files.indexTs.renderString()
  )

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
    getWorkspaces()
      .filter((workspace) => workspace.origin === 'libs')
      .map((workspace) => (workspace.name.startsWith('@') ? workspace.name.split('/')[0] : ''))
  )
  const [scope] = scopes
  if (scopes.size !== 1 || !scope) {
    throw new Error(`The libs do not share one npm scope, so a new lib cannot be named after it: ${[...scopes]}`)
  }
  return scope
}
