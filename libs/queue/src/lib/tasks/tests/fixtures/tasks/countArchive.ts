// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/countArchive.ts
import { defineTask } from '../../../../../../tools/tasks'
import { noteArchive } from '../states/noteArchive'
import { plainParser } from '../../../../../../tools/tasks'

export const countArchive = defineTask(import.meta.url, {
  description: 'Count the notes of the note archive',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/countArchive')).countArchive(options),
  readsState: [noteArchive],
  outputFiles: ['out/archive-count.txt'],
})
