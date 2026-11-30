// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/announceDone.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'
import { surveyRepository } from './surveyRepository'

export const announceSurvey = defineTask(import.meta.url, {
  description:
    'Say the survey is done: it writes a file, and needs the survey of the whole repository to have passed',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/announceDone')).announceDone(options),
  dependsOn: (dependency) => [
    dependency(surveyRepository, { taskArguments: (options) => [{ dir: options.dir }] }),
  ],
  outputFiles: ['out/announced.txt'],
})
