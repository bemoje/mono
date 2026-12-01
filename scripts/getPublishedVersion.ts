import cp from 'node:child_process'

/**
 * The version of a package that npm has as its latest. Nothing when npm has no package of that name: it was never
 * published, and its first version is built like any other.
 *
 * @throws {Error} If npm cannot be asked (no network, npm down): that leaves the question open, and nothing is built
 * on a guess.
 */
export function getPublishedVersion(packageName: string): string | undefined {
  try {
    // --workspaces=false: this runs in a workspace's folder, where npm takes the command to be about that workspace
    // and then warns "Ignoring workspaces for specified package(s)", because a package named on the command line
    // is looked up on the registry either way.
    return cp
      .execSync(`npm view ${packageName} version --workspaces=false`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      .trim()
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? '')
    if (stderr.includes('E404')) {
      return undefined
    }
    throw new Error(`Could not ask npm which version of ${packageName} is published.\n${stderr}`, { cause: error })
  }
}
