import { runNpm } from '@bemoje/run/runNpm'

/**
 * Asks npm for every version of a package. Empty when npm has no such package: a package published for the first time
 * has no page on npm until the registry has caught up.
 *
 * @throws If npm cannot be asked (no network, npm down).
 */
export async function getNpmPackageVersions(packageName: string): Promise<string[]> {
  const fail = (detail: string, cause?: unknown) => {
    return new Error(`Could not ask npm which versions of ${packageName} are published.\n${detail}`, { cause })
  }
  let result
  try {
    // --workspaces=false: run in the directory of a workspace, npm would
    // take the command to be about that workspace, and warn
    result = await runNpm(['view', packageName, 'versions', '--json', '--workspaces=false'], { reject: false })
  } catch (error) {
    throw fail(String(error), error)
  }
  if (result.failed) {
    if (result.stderr.includes('E404')) {
      return []
    }
    throw fail(result.stderr)
  }
  return JSON.parse(result.stdout.trim()) as string[]
}
