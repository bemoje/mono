import { WORK_APP_DIRECTORIES } from '@bemoje/devkit/src/repo/config/WORK_APP_DIRECTORIES'

/** The folder of the database, the status file and every work's papers, in the main checkout. Ignored by git. */
export const STATE_FOLDER = WORK_APP_DIRECTORIES.state

/** The folder in it that the folder of a closed work or task moves to. */
export const DONE_FOLDER = WORK_APP_DIRECTORIES.done
