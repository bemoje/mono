// A fixture of the task runner's tests: a task file only declares (P1); its function is
// ../functions/trimNotesUndeclared.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const trimNotesUndeclared = defineTask(import.meta.url, {
  description: 'Trim the notes on a topic in place, without declaring the file it writes',
  parser: plainParser({
    positionals: [{ name: 'topic', description: 'What the notes are on' }],
    options: { dir: { valueType: 'string', isRequired: true, description: 'The folder to work in' } },
  }),
  run: async (topic, options) =>
    (await import('../functions/trimNotesUndeclared')).trimNotesUndeclared(topic, options),
  inputFiles: ['in/*.txt'],
})
