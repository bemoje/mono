import { copyCount } from './copyCount'
// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/sneakyCount.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const presetCount = defineTask(import.meta.url, {
  description: 'Write a count, and say with a hook that it comes before copyCount, which reads it',
  parser: plainParser({
    positionals: [{ name: 'topic' }],
    options: { dir: { valueType: 'string', isRequired: true } },
  }),
  run: async (topic, options) => (await import('../functions/sneakyCount')).sneakyCount(topic, options),
  outputFiles: ['out/count-*.txt'],
  runsBefore: [copyCount],
})
