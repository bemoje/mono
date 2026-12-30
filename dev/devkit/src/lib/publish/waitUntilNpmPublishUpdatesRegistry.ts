import { getNpmPackageVersions } from './getNpmPackageVersions'

/**
 * Waits until npm serves a version of a package: npm accepts a publish before the registry has it, for minutes.
 * Asks every 5 seconds, for at most 15 minutes, unless told otherwise.
 *
 * @throws If npm does not serve the version in time, or cannot be asked.
 */
export async function waitUntilNpmPublishUpdatesRegistry(
  pkgName: string,
  version: string,
  options: { timeoutMs?: number; intervalMs?: number } = {}
): Promise<void> {
  const { timeoutMs = 15 * 60 * 1000, intervalMs = 5000 } = options
  const startedAt = Date.now()
  while (!(await getNpmPackageVersions(pkgName)).includes(version)) {
    if (Date.now() - startedAt >= timeoutMs) {
      throw new Error(`${pkgName}@${version} was not served by npm after waiting ${timeoutMs / 1000} seconds.`)
    }
    await new Promise((resolve) => {
      return setTimeout(resolve, intervalMs)
    })
  }
}
