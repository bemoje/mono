/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import { noteArchive } from '../states/noteArchive'
import { noteArchiveFolder } from '../states/noteArchive'
import path from 'node:path'
import { reportStateChange } from '../../../../../../tools/tasks'

/** Writes the note `<noteName>.txt` into the note archive, and reports which note it filed. */
export async function fileToArchive(noteName: string): Promise<void> {
  await fs.mkdir(noteArchiveFolder(), { recursive: true })
  await fs.writeFile(path.join(noteArchiveFolder(), `${noteName}.txt`), `the note ${noteName}\n`)
  reportStateChange(noteArchive, { filedNoteName: noteName })
}
