// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/copyCount.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const copyCount = defineTask(import.meta.url, {
  description: 'Copy a count: it reads what tallyWords writes, and declares no dependency on it',
  parser: plainParser({
    positionals: [{ name: 'topic' }],
    options: { dir: { valueType: 'string', isRequired: true } },
  }),
  run: async (topic, options) => (await import('../functions/copyCount')).copyCount(topic, options),
  inputFiles: ['out/count-*.txt'],
  outputFiles: ['out/copy-*.txt'],
})
