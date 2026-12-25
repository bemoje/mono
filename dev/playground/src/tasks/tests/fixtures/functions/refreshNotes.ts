/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import { noteArchive } from '../states/noteArchive'
import { notesIndex } from '../states/notesIndex'
import path from 'node:path'
import { reportStateChange } from '../../../../../../tools/tasks'

/**
 * Adds `count` lines on `topic` to the notes index, `<dir>/notes-index.txt`, which no task lists as a file: only this
 * task changes it. It reports how many it added, unless `silent`; `strict` also reports a change of the note archive,
 * which its task does not declare (the run is ended for it); `breakOff` fails once the notes are added, before it
 * reports, as a task stopped half way does.
 */
export async function refreshNotes(
  topic: string,
  options: { dir: string; count: number; silent: boolean; strict: boolean; breakOff: boolean }
): Promise<void> {
  await fs.mkdir(options.dir, { recursive: true })
  await fs.appendFile(path.join(options.dir, 'notes-index.txt'), `fresh note on ${topic}\n`.repeat(options.count))
  if (options.breakOff) {
    throw new Error('it broke off once the notes were added')
  }
  if (!options.silent) {
    reportStateChange(notesIndex, { addedNoteCount: options.count })
  }
  if (options.strict) {
    reportStateChange(noteArchive, { filedNoteName: topic })
  }
}
