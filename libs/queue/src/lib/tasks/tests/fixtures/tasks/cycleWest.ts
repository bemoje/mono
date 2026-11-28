// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/cycleWest.ts
import { defineTask } from '../../../../../../tools/tasks'

export const cycleWest = defineTask(import.meta.url, {
  description: 'A dependency of cycleEast, which also says it runs before it',
  run: async () => (await import('../functions/cycleWest')).cycleWest(),
})
