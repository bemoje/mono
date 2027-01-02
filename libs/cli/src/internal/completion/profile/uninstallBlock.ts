import type { ProfileRequest } from './ProfileRequest'
import { findProfilePath } from './findProfilePath'
import { isAllowed } from './isAllowed'
import { profileBlockOf } from './profileBlockOf'
import { readProfile } from './readProfile'
import { sayWhatIsLeft } from './sayWhatIsLeft'
import { withoutBlock } from './withoutBlock'
import { writeProfile } from './writeProfile'

/**
 * Takes the lines that complete an app out of a profile, after showing them and asking the user. Nothing else in the
 * file changes.
 *
 * @throws When the profile is neither UTF-8 nor UTF-16 LE.
 */
export async function uninstallBlock(request: ProfileRequest): Promise<void> {
  const { app, shell, logger } = request
  const block = profileBlockOf(app, shell)
  const filepath = await findProfilePath(request)
  const current = readProfile(filepath)
  if (!current) {
    throw new Error(
      `${filepath} is not in UTF-8 or UTF-16 LE. Nothing is changed: take out by hand the lines from ` +
        `'${block.start}' to '${block.end}'.`
    )
  }
  const { text, taken, left } = withoutBlock(current.text, block, filepath)
  sayWhatIsLeft(logger, left)
  if (!taken) {
    logger.log(`${filepath} has no line of ${app.names[0]} to take out. Nothing is changed.`)
    return
  }
  logger.log(`This is taken out of ${filepath}:\n\n${taken.trimEnd()}\n`)
  if (!(await isAllowed('Take it out?', request))) {
    logger.log('Nothing is changed.')
    return
  }
  writeProfile(filepath, current, text)
  logger.log(`Taken out of ${filepath}. A terminal that is open keeps it until it is closed.`)
}
