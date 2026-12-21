import type { ChangesetStatus } from '@bemoje/monorepo/ChangesetStatus'
import type { RunContext } from '@bemoje/cli/RunContext'
import { describeChangesetStatus } from '@bemoje/monorepo/describeChangesetStatus'

/**
 * Prints the table of `changeset status` (`describeChangesetStatus`).
 *
 * @returns Whether `changeset version` may run.
 */
export function printChangesetStatus(logger: RunContext['logger'], status: ChangesetStatus): boolean {
  const { warnings, lines, isVersionAllowed } = describeChangesetStatus(status)
  for (const warning of warnings) {
    logger.warn(warning)
  }
  for (const line of lines) {
    logger.log(line)
  }
  return isVersionAllowed
}
