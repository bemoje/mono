import type { LintGraph } from './LintGraph'
import type { LintImports } from './LintImports'
import type { TagIndex } from '@bemoje/tags/TagIndex'
import { fileURLToPath } from 'node:url'
import { filesTagged } from '@bemoje/tags/filesTagged'
import fs from 'node:fs'
import { getLintImports } from './getLintImports'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getRepoTags } from '../../repo/config/getRepoTags'
import { hasExtnamePrefix } from '../../repo/files/hasExtnamePrefix'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '../../repo/files/listRepoFiles'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'

// What yarn writes of what it installed: it changes with node_modules, also
// where the lockfile does not
const INSTALL_STATE = `${repo.paths.nodeModules}/.yarn-state.yml`

// A declaration that TypeScript gives every file: of the global scope, or of a
// module that others import
const AMBIENT_DECLARATION = /^\s*(?:export\s+)?declare\s+(?:global|module)\b/m

// An import or an export: without one, a TypeScript file is a script, and its
// declarations are global
const MODULE_SYNTAX = /^\s*(?:import|export)\b/m

/**
 * What decides the lint result of each file ESLint lints, as the repo config names them, read from the repo: their
 * imports, and the global files: ESLint's config, the tsconfig files, the lockfile and what yarn installed, the
 * .gitignore that the config reads, the declarations that TypeScript gives every file, and the program that runs
 * ESLint, which says which rules run twice.
 */
export async function getLintGraph(
  /** The hash of the content of a file. */
  hashOf: (file: string) => string,
  /** The imports of the last run. */
  cached: LintImports | undefined
): Promise<LintGraph> {
  const repoFiles = listRepoFiles()
  const index = indexTags(getRepoTags(repo).tags, repoFiles)
  const files = filesTagged(index, ...repo.tools.eslint.files)
  const tsconfigs = filesTagged(index, 'tsconfig')
  const resolving = [...filesTagged(index, 'packageJson'), ...tsconfigs, INSTALL_STATE]
  return {
    files,
    ...(await getLintImports({ files, repoFiles, resolving }, hashOf, cached)),
    global: [
      repo.paths.eslintConfig,
      ...tsconfigs,
      repo.paths.lockfile,
      repo.paths.gitignore,
      INSTALL_STATE,
      upath.relative(getRepoRootDirpath(), fileURLToPath(new URL('./eslintWorker.ts', import.meta.url))),
      ...ambientFiles(index),
    ],
    repoFiles,
  }
}

// The declaration files, and the TypeScript files that declare what is global
// or a module, or that are scripts
function ambientFiles(index: TagIndex): string[] {
  const root = getRepoRootDirpath()
  return filesTagged(index, ...repo.tools.eslint.files, 'ts').filter((file) => {
    if (hasExtnamePrefix(file, repo.extnamePrefixes.declaration)) {
      return true
    }
    const content = fs.readFileSync(upath.join(root, file), 'utf8')
    return AMBIENT_DECLARATION.test(content) || !MODULE_SYNTAX.test(content)
  })
}
