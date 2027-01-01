import type { ProfileRequest } from './ProfileRequest'
import { findOwnLines } from './findOwnLines'
import { findProfilePath } from './findProfilePath'
import { isAllowed } from './isAllowed'
import { linesOf } from './linesOf'
import { profileBlockOf } from './profileBlockOf'
import { readProfile } from './readProfile'
import { writeProfile } from './writeProfile'

/** Takes what the profile has of the app out of it, after showing it and asking. Nothing else in the file changes. */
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
  const lines = linesOf(current.text)
  const { own } = findOwnLines(lines, block, filepath)
  if (!own.size) {
    logger.log(`${filepath} has no line of ${app.names[0]}. Nothing is changed.`)
    return
  }
  const taken = lines.filter((_, index) => {
    return own.has(index)
  })
  logger.log(`This is taken out of ${filepath}:\n\n${taken.join('').trimEnd()}\n`)
  if (!(await isAllowed('Take it out?', request))) {
    logger.log('Nothing is changed.')
    return
  }
  const kept = lines.filter((_, index) => {
    return !own.has(index)
  })
  writeProfile(filepath, current, kept.join(''))
  logger.log('Taken out. A terminal that is open keeps it until it is closed.')
}
