import type { ConfigProblem } from './types/ConfigProblem'
import type { LibPlatform } from './types/LibPlatform'
import type { Workspace } from './types/Workspace'
import { getDevkitSettings } from './getDevkitSettings'

/**
 * Reads the platform a lib declares in the `devkit` field of its package.json: `"devkit": { "platform": "neutral" }`.
 * Undefined when it declares none, and when what it declares is not a platform: it never throws. The problems are
 * those of the field and of its `platform` (`getDevkitSettings`), each naming the workspace and the value. The field is
 * not published: `getPackageJsonPublishedFields` leaves it out.
 */
export function getLibPlatform(workspace: Workspace): {
  platform: LibPlatform | undefined
  problems: ConfigProblem[]
} {
  const { settings, problems } = getDevkitSettings(workspace)
  return {
    platform: settings.platform,
    problems: problems.filter(({ key }) => key === 'devkit' || key === 'devkit.platform'),
  }
}
