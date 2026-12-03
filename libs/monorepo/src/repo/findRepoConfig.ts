import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { RepoConfig } from './defineRepoConfig'
import { RepoRootFile } from './RepoRootFile'
import fs from 'node:fs'
import { getRepoConfigFilepath } from './getRepoConfigFilepath'
import { parseRepoConfig } from './parseRepoConfig'
import { pathToFileURL } from 'node:url'

/**
 * Loads the repo.config.ts in the root of a repo (`defineRepoConfig`), when there is one, and checks it
 * (`parseRepoConfig`): what devkit can take of it, and a problem for each thing it cannot (`ConfigProblem`), which the
 * caller prints. It never throws for what the file says: a file that cannot be loaded at all is one problem, and none
 * of it is taken. It is imported as it is: under tsx or a bundler as any module, and by node alone by stripping its
 * types, which it can, since the file and what it imports at run time need nothing more. Where the repo has to have
 * one: `loadRepoConfig`.
 *
 * @param root - The repo root, absolute.
 * @returns Undefined when the root has no repo.config.ts.
 */
export async function findRepoConfig(
  root: string
): Promise<{ config: RepoConfig; problems: ConfigProblem[] } | undefined> {
  const filepath = getRepoConfigFilepath(root)
  if (!fs.existsSync(filepath)) {
    return undefined
  }
  let module: { default?: unknown }
  try {
    // The file of the repo this runs in: its path is known only when it runs
    // eslint-disable-next-line no-restricted-syntax
    module = (await import(/* @vite-ignore */ pathToFileURL(filepath).href)) as { default?: unknown }
  } catch (error) {
    const file = RepoRootFile.repoConfig
    const reason = (error instanceof Error ? error.message : String(error)).split('\n')[0]
    return {
      config: parseRepoConfig({}).config,
      problems: [
        { file, key: 'default', message: `${file}: it cannot be loaded, so devkit takes none of it: ${reason}` },
      ],
    }
  }
  return parseRepoConfig(module.default)
}
