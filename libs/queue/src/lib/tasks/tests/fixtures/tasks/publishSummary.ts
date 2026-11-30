// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/publishSummary.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'
import { tallyWords } from './tallyWords'

export const publishSummary = defineTask(import.meta.url, {
  description: 'Write the summary of a topic',
  parser: plainParser({
    positionals: [
      { name: 'topic' },
      { name: 'extra', isVariadic: true, description: 'Words to add to the summary' },
    ],
    options: {
      dir: { valueType: 'string', isRequired: true, description: 'The folder to work in' },
      loud: { valueType: 'boolean', description: 'In capitals' },
    },
  }),
  run: async (topic, extra, options) =>
    (await import('../functions/publishSummary')).publishSummary(topic, extra, options),
  dependsOn: (dependency) => [
    dependency(tallyWords, { taskArguments: (topic, _extra, options) => [topic, { dir: options.dir }] }),
  ],
  inputFiles: ['out/count-*.txt', 'in/refuse-summary'],
  outputFiles: ['out/summary-*.txt'],
})
