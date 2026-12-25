// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/copyCount.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'
import { tallyTopics } from './tallyTopics'

export const copyTallies = defineTask(import.meta.url, {
  description: 'Copy the count of the tides: it reads what tallyWords writes, after a group that depends on it',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/copyCount')).copyCount('tides', options),
  dependsOn: (dependency) => [dependency(tallyTopics, { taskArguments: (options) => [{ dir: options.dir }] })],
  inputFiles: ['out/count-*.txt'],
  outputFiles: ['out/copy-*.txt'],
})
