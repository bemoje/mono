// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/announceDone.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'
import { publishSummary } from './publishSummary'

export const announceDone = defineTask(import.meta.url, {
  description: 'Say it is done, after every summary has passed (a hook)',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/announceDone')).announceDone(options),
  runsAfter: [publishSummary],
})
