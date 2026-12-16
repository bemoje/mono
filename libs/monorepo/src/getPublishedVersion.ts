import { runProgram } from '@bemoje/run/runProgram'

/**
 * Asks npm which version of a package it has: its latest, or, given a version, that version when npm has it. Nothing
 * when npm has no such package or version. This process does not wait for npm, so several can be asked at once.
 *
 * @throws {Error} If npm cannot be asked (no network, npm down): that leaves the question open.
 */
export async function getPublishedVersion(packageName: string, version?: string): Promise<string | undefined> {
  const spec = version ? `${packageName}@${version}` : packageName
  const fail = (detail: string, cause?: unknown) => {
    return new Error(`Could not ask npm which version of ${spec} is published.\n${detail}`, { cause })
  }
  // --workspaces=false: run in a workspace's folder, npm takes the command to be about that workspace and warns
  // "Ignoring workspaces for specified package(s)", because a package named on the command line is looked up on the
  // registry either way.
  let result
  try {
    result = await runProgram('npm', ['view', spec, 'version', '--workspaces=false'], { reject: false })
  } catch (error) {
    throw fail(String(error), error)
  }
  if (result.failed) {
    if (result.stderr.includes('E404')) {
      return undefined
    }
    throw fail(result.stderr)
  }
  // A version that npm does not have, of a package that it has, prints nothing
  return result.stdout.trim() || undefined
}
