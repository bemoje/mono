// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/spinOn.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const spinOn = defineTask(import.meta.url, {
  description: 'Keep busy, and be ended at once when the run stops',
  parser: plainParser({ options: { ms: { valueType: 'number', isRequired: true } } }),
  run: async (options) => (await import('../functions/spinOn')).spinOn(options),
  isSafeToKill: true,
})
