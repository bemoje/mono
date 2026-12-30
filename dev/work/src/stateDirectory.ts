import { WORK_APP_DIRECTORIES } from '@bemoje/devkit/src/repo/config/WORK_APP_DIRECTORIES'

/** The directory of the database, the status file and every work's papers, in the main checkout. Ignored by git. */
export const STATE_DIRECTORY = WORK_APP_DIRECTORIES.state

/** The directory in it that the directory of a closed work or task moves to. */
export const DONE_DIRECTORY = WORK_APP_DIRECTORIES.done
