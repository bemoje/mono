import { cycleWest } from './cycleWest'
// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/cycleEast.ts
import { defineTask } from '../../../../../../tools/tasks'

export const cycleEast = defineTask(import.meta.url, {
  description: 'Depends on cycleWest, and says it runs before it: a cycle',
  run: async () => (await import('../functions/cycleEast')).cycleEast(),
  dependsOn: [cycleWest],
  runsBefore: [cycleWest],
})
