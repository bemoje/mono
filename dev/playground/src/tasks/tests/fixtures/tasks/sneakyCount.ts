// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/sneakyCount.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const sneakyCount = defineTask(import.meta.url, {
  description: 'Write a count without declaring it: found only while running',
  parser: plainParser({
    positionals: [{ name: 'topic' }],
    options: { dir: { valueType: 'string', isRequired: true } },
  }),
  run: async (topic, options) => (await import('../functions/sneakyCount')).sneakyCount(topic, options),
  // Not what the example runner reads as metadata (fixtures/exampleRunner.ts): a run of it there is refused
  metadata: { needsDatabase: 'yes' },
})
