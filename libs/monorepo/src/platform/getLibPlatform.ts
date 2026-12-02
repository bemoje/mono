import type { LibPlatform } from './LibPlatform'
import type { Workspace } from '../workspace/Workspace'

const PLATFORMS: LibPlatform[] = ['node', 'neutral']

/**
 * Reads the platform a lib declares in the `devkit` field of its package.json: `"devkit": { "platform": "neutral" }`.
 * Undefined when it declares none. The field is not published: `getPackageJsonPublishedFields` leaves it out.
 *
 * @throws {Error} If the value is not one of the platforms: the message names the workspace and the value.
 */
export function getLibPlatform(workspace: Workspace): LibPlatform | undefined {
  const platform = (workspace.packageJson.devkit as { platform?: unknown } | undefined)?.platform
  if (platform === undefined || PLATFORMS.includes(platform as LibPlatform)) {
    return platform as LibPlatform | undefined
  }
  throw new Error(
    `${workspace.relativePath}/package.json (${workspace.name}): devkit.platform is ${JSON.stringify(platform)}, which is not a platform. It knows: ${PLATFORMS.join(', ')}.`
  )
}
