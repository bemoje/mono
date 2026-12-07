import { defineTask } from '@bemoje/tasks/defineTask'
import { knip } from './knip'
import { missingCoverageFiles } from './missingCoverageFiles'
import { missingTsdocFiles } from './missingTsdocFiles'
import { platformCheck } from './platformCheck'
import { precommit } from './precommit'
import { readme } from './readme'
import { test } from './test'
import { testCoverage } from './testCoverage'

/** Those of the gate before a commit but the tests that a change affects, the checks, and all the tests with coverage. */
const tasksOfPrepush = [
  ...precommit.dependsOn.filter((task) => task !== test),
  missingTsdocFiles,
  knip,
  platformCheck,
  testCoverage,
  readme,
  missingCoverageFiles,
]

/**
 * The gate before a push: the install, the fixers, the checks, all the tests with coverage, and the READMEs. With fix
 * (`yarn prepush`), the fixers repair and the READMEs are written; without it (`yarn prepublish`), each only checks.
 */
export const prepush = defineTask({
  name: 'prepush',
  alias: 'prep',
  summary: 'The gate before a push.',
  description: `Runs ${tasksOfPrepush.map(({ name }) => name).join(', ')}.`,
  dependsOn: tasksOfPrepush,
})
