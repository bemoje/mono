// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/exitEarly.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const exitEarly = defineTask(import.meta.url, {
  description: 'End its process (its worker) before it gives a result',
  parser: plainParser({ options: { code: { valueType: 'number', isRequired: true } } }),
  run: async (options) => (await import('../functions/exitEarly')).exitEarly(options),
})
