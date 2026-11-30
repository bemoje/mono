import { defineState } from '../../../../../../tools/tasks'
/**
 * A fixture of the task runner's tests: a state with a fingerprint. The note archive is a folder outside the tasks'
 * files (named by the environment, as a local database is by its address); anything may change it, and the runner
 * looks at it through its fingerprint: the names and sizes of the files in it.
 */
import fs from 'node:fs'
import path from 'node:path'

/** The environment variable that names the archive's folder. */
export const NOTE_ARCHIVE_FOLDER_VARIABLE = 'NOTE_ARCHIVE_FOLDER'

/** The archive's folder, from the environment; the folder `archive` here when the environment names none. */
export function noteArchiveFolder(): string {
  return process.env[NOTE_ARCHIVE_FOLDER_VARIABLE] ?? path.resolve('archive')
}

/** Each file of the archive as `name:size`, sorted, one per line; empty when the archive has none. */
function listArchive(): string {
  const folder = noteArchiveFolder()
  if (!fs.existsSync(folder)) {
    return ''
  }
  return fs
    .readdirSync(folder)
    .sort()
    .map((name) => `${name}:${fs.statSync(path.join(folder, name)).size}`)
    .join('\n')
}

/** The note archive. A change of it is reported with the name of the note filed. */
export const noteArchive = defineState<{ filedNoteName: string }>('notes.archive', {
  fingerprint: () => listArchive(),
})
