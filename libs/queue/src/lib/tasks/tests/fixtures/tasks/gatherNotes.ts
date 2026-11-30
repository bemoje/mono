// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/gatherNotes.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const gatherNotes = defineTask(import.meta.url, {
  description: 'Gather the notes on a topic into out/',
  parser: plainParser({
    positionals: [{ name: 'topic', description: 'What the notes are on' }],
    options: { dir: { valueType: 'string', isRequired: true, description: 'The folder to work in' } },
  }),
  run: async (topic, options) => (await import('../functions/gatherNotes')).gatherNotes(topic, options),
  // Only the notes on its own topic: a note on another topic does not run it
  inputFiles: (topic) => [`in/${topic}.txt`],
  outputFiles: (topic) => [`out/notes-${topic}.txt`],
})
