// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/fileToArchive.ts
import { defineTask, plainParser } from '../../../../../../tools/tasks'
import { noteArchive } from '../states/noteArchive'

export const fileToArchive = defineTask(import.meta.url, {
  description: 'File a note into the note archive, a folder outside the files of the tasks',
  parser: plainParser({ positionals: [{ name: 'noteName' }] }),
  run: async (noteName) => (await import('../functions/fileToArchive')).fileToArchive(noteName),
  changesState: [noteArchive],
})
