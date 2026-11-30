// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/checkTide.ts
import { defineTask } from '../../../../../../tools/tasks'
import { onlineTide } from '../states/onlineTide'
import { plainParser } from '../../../../../../tools/tasks'

export const checkTide = defineTask(import.meta.url, {
  description: 'Read the tide from the tide table online, which no hash sees',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/checkTide')).checkTide(options),
  readsState: [onlineTide],
  outputFiles: ['out/tide.txt'],
})
