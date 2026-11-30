// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/clearOutput.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const clearOutput = defineTask(import.meta.url, {
  description: 'Delete out/ and everything in it',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/clearOutput')).clearOutput(options),
  isDestructive: true,
})
