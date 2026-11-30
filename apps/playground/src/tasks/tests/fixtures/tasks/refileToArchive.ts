// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/fileToArchive.ts
import { defineTask } from '../../../../../../tools/tasks'
import { noteArchive } from '../states/noteArchive'
import { plainParser } from '../../../../../../tools/tasks'

export const refileToArchive = defineTask(import.meta.url, {
  description:
    'File a note into the note archive, reading the archive as well: its own change does not run it again',
  parser: plainParser({ positionals: [{ name: 'noteName' }] }),
  run: async (noteName) => (await import('../functions/fileToArchive')).fileToArchive(noteName),
  readsState: [noteArchive],
  changesState: [noteArchive],
})
