import cp from 'node:child_process'

/**
 * Asks npm which version of a package it has: its latest, or, given a version, that version when npm has it. Nothing
 * when npm has no such package or version.
 *
 * @throws {Error} If npm cannot be asked (no network, npm down): that leaves the question open.
 */
export function getPublishedVersion(packageName: string, version?: string): string | undefined {
  const spec = version ? `${packageName}@${version}` : packageName
  try {
    // --workspaces=false: run in a workspace's folder, npm takes the command to be about that workspace and warns
    // "Ignoring workspaces for specified package(s)", because a package named on the command line is looked up on the
    // registry either way.
    const output = cp
      .execSync(`npm view ${spec} version --workspaces=false`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      .trim()
    // A version that npm does not have, of a package that it has, prints nothing
    return output || undefined
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? '')
    if (stderr.includes('E404')) {
      return undefined
    }
    throw new Error(`Could not ask npm which version of ${spec} is published.\n${stderr}`, { cause: error })
  }
}
