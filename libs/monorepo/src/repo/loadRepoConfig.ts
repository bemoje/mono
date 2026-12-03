import type { RepoConfig } from './defineRepoConfig'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import upath from 'upath'

/**
 * Loads the repo.config.ts in the root of a repo (`defineRepoConfig`). It is imported as it is: under tsx or a bundler
 * as any module, and by node alone by stripping its types, which it can, since the file and what it imports at run
 * time need nothing more.
 *
 * @param root - The repo root, absolute.
 * @throws {Error} When the root has no repo.config.ts, or it has no default export with `tools`.
 */
export async function loadRepoConfig(root: string): Promise<RepoConfig> {
  const filepath = upath.join(root, 'repo.config.ts')
  if (!fs.existsSync(filepath)) {
    throw new Error(
      `There is no repo.config.ts in the root of the repo (${root}). It says for each tool the files it works on, the ignore files it honours and the files that decide its result (defineRepoConfig of @bemoje/monorepo).`
    )
  }
  // The file of the repo this runs in: its path is known only when it runs
  // eslint-disable-next-line no-restricted-syntax
  const module = (await import(/* @vite-ignore */ pathToFileURL(filepath).href)) as {
    default?: Partial<RepoConfig>
  }
  const config = module.default
  if (!config?.tools) {
    throw new TypeError(
      `${filepath} has no default export with the files of its tools (export default defineRepoConfig({ ... })).`
    )
  }
  return config as RepoConfig
}
