// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/closeLogbook.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const closeLogbook = defineTask(import.meta.url, {
  description: 'Keep the logbook open, and close it properly when asked to stop',
  parser: plainParser({
    options: { dir: { valueType: 'string', isRequired: true }, ms: { valueType: 'number', isRequired: true } },
  }),
  run: async (options) => (await import('../functions/closeLogbook')).closeLogbook(options),
  // It looks at the stop signal, and must then finish writing: ended at once it would leave the logbook half written
  listensToStopSignal: true,
  isSafeToKill: false,
})
