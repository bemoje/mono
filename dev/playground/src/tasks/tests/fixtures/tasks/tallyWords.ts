// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/tallyWords.ts
import { defineTask } from '../../../../../../tools/tasks'
import { gatherNotes } from './gatherNotes'
import { plainParser } from '../../../../../../tools/tasks'

export const tallyWords = defineTask(import.meta.url, {
  description: 'Count the words of the gathered notes',
  parser: plainParser({
    positionals: [{ name: 'topic' }],
    options: { dir: { valueType: 'string', isRequired: true, description: 'The folder to work in' } },
  }),
  run: async (topic, options) => (await import('../functions/tallyWords')).tallyWords(topic, options),
  dependsOn: (dependency) => [
    dependency(gatherNotes, { taskArguments: (topic, options) => [topic, { dir: options.dir }] }),
  ],
  inputFiles: ['out/notes-*.txt'],
  outputFiles: ['out/count-*.txt'],
  metadata: { needsDatabase: true },
})
