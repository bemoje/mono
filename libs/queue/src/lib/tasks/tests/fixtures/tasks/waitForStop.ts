// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/waitForStop.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const waitForStop = defineTask(import.meta.url, {
  description: 'Wait, and stop when asked',
  parser: plainParser({ options: { ms: { valueType: 'number', isRequired: true } } }),
  run: async (options) => (await import('../functions/waitForStop')).waitForStop(options),
  listensToStopSignal: true,
  isSafeToKill: true,
})
