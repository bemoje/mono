import repo from '../../../../../repo.config.ts'
import type { DependencyHold } from '../../repo/config/DependencyHold'
import type { DependencyRange } from './DependencyRange'
import semver from 'semver'

/**
 * One warning for each workspace that declares a held package (`holds` of repo.config.ts) with a range that starts at
 * or past the bound of its hold, naming the hold and its reason. Advice: it is the person's to raise or to take back.
 * A range that is no semver range (`workspace:`, a URL) is left out.
 *
 * @param ranges - What the workspaces declare (`getDependencyRanges`).
 * @param holds - The holds. Defaults to those of repo.config.ts.
 */
export function getHeldRangeWarnings(
  ranges: readonly DependencyRange[],
  holds: Readonly<Record<string, DependencyHold>> = repo.holds
): string[] {
  return ranges.flatMap(({ workspace, name, range }) => {
    const hold = Object.hasOwn(holds, name) ? holds[name] : undefined
    const lowest = hold && semver.validRange(range) ? semver.minVersion(range) : null
    return hold && lowest && semver.gte(lowest, semver.coerce(hold.below) ?? hold.below)
      ? [`${workspace}: ${name} ${range} is at or past the hold below ${hold.below}: ${hold.why}`]
      : []
  })
}
