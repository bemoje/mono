// A fixture of the task runner's tests: a group, which only depends on others and has no function of its own
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'
import { tallyWords } from './tallyWords'

export const tallyTopics = defineTask(import.meta.url, {
  description: 'Count the words of the notes on the tides',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: () => {},
  dependsOn: (dependency) => [
    dependency(tallyWords, { taskArguments: (options) => ['tides', { dir: options.dir }] }),
  ],
})
