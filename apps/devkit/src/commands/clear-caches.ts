import fs from 'fs-extra'
import repo from '../../../../repo.config.ts'

/** Deletes the cache folder of the repo (`paths.cache` of repo.config.ts), which the next gate builds again. */
export async function clearCachesAction(): Promise<void> {
  await fs.remove(repo.paths.cache)
}
