import { clearOutput } from './clearOutput'
// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/freshStart.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const freshStart = defineTask(import.meta.url, {
  description:
    'Start afresh: depends on out/ being cleared, which is destructive, so clearOutput.ts must be named too',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/freshStart')).freshStart(options),
  dependsOn: (dependency) => [dependency(clearOutput, { taskArguments: (options) => [{ dir: options.dir }] })],
})
