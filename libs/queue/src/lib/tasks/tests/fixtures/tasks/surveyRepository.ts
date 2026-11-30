// A fixture of the task runner's tests: a task file only declares (P1); its function is
// ../functions/surveyRepository.ts
import { defineTask } from '../../../../../../tools/tasks'
import { plainParser } from '../../../../../../tools/tasks'

export const surveyRepository = defineTask(import.meta.url, {
  description: 'Count the files of the repository, as a check over everything does',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/surveyRepository')).surveyRepository(options),
  readsWholeRepository: true,
})
