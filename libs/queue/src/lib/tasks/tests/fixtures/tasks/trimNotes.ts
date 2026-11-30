// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/trimNotes.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const trimNotes = defineTask(import.meta.url, {
  description: 'Trim the spaces at the ends of the lines of the notes on a topic, in place',
  parser: plainParser({
    positionals: [{ name: 'topic', description: 'What the notes are on' }],
    options: { dir: { valueType: 'string', isRequired: true, description: 'The folder to work in' } },
  }),
  run: async (topic, options) => (await import('../functions/trimNotes')).trimNotes(topic, options),
  // It edits the files it reads: they are listed in both
  inputFiles: ['in/*.txt'],
  outputFiles: ['in/*.txt'],
})
