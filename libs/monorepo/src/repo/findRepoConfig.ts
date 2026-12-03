import type { RepoConfig } from './defineRepoConfig'
import fs from 'node:fs'
import { getRepoConfigFilepath } from './getRepoConfigFilepath'
import { pathToFileURL } from 'node:url'

/**
 * Loads the repo.config.ts in the root of a repo (`defineRepoConfig`), when there is one: for what works without it,
 * with defaults. It is imported as it is: under tsx or a bundler as any module, and by node alone by stripping its
 * types, which it can, since the file and what it imports at run time need nothing more. Where the repo has to have
 * one: `loadRepoConfig`.
 *
 * @param root - The repo root, absolute.
 * @returns Undefined when the root has no repo.config.ts.
 * @throws {TypeError} When it has no default export with `tools`.
 */
export async function findRepoConfig(root: string): Promise<RepoConfig | undefined> {
  const filepath = getRepoConfigFilepath(root)
  if (!fs.existsSync(filepath)) {
    return undefined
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
