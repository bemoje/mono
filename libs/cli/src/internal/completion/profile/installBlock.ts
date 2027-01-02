import { COMPLETION_SETUPS } from '../COMPLETION_SETUPS'
import type { ProfileRequest } from './ProfileRequest'
import { findProfilePath } from './findProfilePath'
import { isAllowed } from './isAllowed'
import { profileBlockOf } from './profileBlockOf'
import { readProfile } from './readProfile'
import { sayWhatIsLeft } from './sayWhatIsLeft'
import { withBlock } from './withBlock'
import { writeProfile } from './writeProfile'

/**
 * Adds the lines that complete an app to a profile, after showing them and asking the user. Nothing else in the file
 * changes.
 *
 * @throws When the profile is neither UTF-8 nor UTF-16 LE.
 */
export async function installBlock(request: ProfileRequest): Promise<void> {
  const { app, shell, profile, logger } = request
  const block = profileBlockOf(app, shell)
  const shown = [block.start, block.line, block.end].join('\n')
  const filepath = await findProfilePath(request)
  const current = readProfile(filepath)
  if (!current) {
    throw new Error(
      `${filepath} is not in UTF-8 or UTF-16 LE. Nothing is changed: add these lines by hand:\n\n${shown}`
    )
  }
  const { text, taken, left } = withBlock(current.text, block, filepath)
  sayWhatIsLeft(logger, left)
  if (text === current.text) {
    logger.log(`${filepath} already has this completion. Nothing is changed.`)
    return
  }
  logger.log(`This is written to ${filepath}:\n\n${shown}\n`)
  if (taken) {
    logger.log(`In place of:\n\n${taken.trimEnd()}\n`)
  }
  if (!(await isAllowed('Write it?', request))) {
    logger.log('Nothing is changed.')
    return
  }
  writeProfile(filepath, current, text)
  const load = COMPLETION_SETUPS[shell].loadCommand(profile === undefined ? undefined : filepath)
  logger.log(`Written to ${filepath}. It works in a new terminal. In an open one, run: ${load}`)
}
