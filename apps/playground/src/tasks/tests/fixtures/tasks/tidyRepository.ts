// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/trimNotes.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const tidyRepository = defineTask(import.meta.url, {
  description: 'Trim the notes on the tides in place, as a formatter that reads the whole repository does',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/trimNotes')).trimNotes('tides', options),
  // It reads every file, as a formatter does, and writes the notes it trims
  readsWholeRepository: true,
  outputFiles: ['in/*.txt'],
})
