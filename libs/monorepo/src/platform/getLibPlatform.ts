import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { LibPlatform } from './LibPlatform'
import type { Workspace } from '../workspace/Workspace'
import { getDevkitSettings } from '../workspace/getDevkitSettings'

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
