import { WORK_APP_PATHS } from '@bemoje/devkit/src/repo/config/WORK_APP_PATHS'

/** The directory of the database, the status file and every work's papers, in the main checkout. Ignored by git. */
export const STATE_DIRECTORY = WORK_APP_PATHS.state

/** The directory in it that the directory of a closed work or task moves to. */
export const DONE_DIRECTORY = WORK_APP_PATHS.done

/** The status file, from the root of the main checkout: short enough to print at a session's start. */
export const STATUS_FILE = `${STATE_DIRECTORY}/status.md`
