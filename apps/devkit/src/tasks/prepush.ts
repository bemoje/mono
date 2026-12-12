import { coverage } from './coverage'
import { defineTask } from '@bemoje/tasks/defineTask'
import { knip } from './knip'
import { missingTsdocFiles } from './missingTsdocFiles'
import { platformCheck } from './platformCheck'
import { precommit } from './precommit'
import { readme } from './readme'
import { test } from './test'

/** Those of the gate before a commit but the tests that a change affects, the checks, and all the tests with coverage. */
const tasksOfPrepush = [
  ...precommit.dependsOn.filter((task) => {
    return task !== test
  }),
  missingTsdocFiles,
  knip,
  platformCheck,
  coverage,
  readme,
]

/**
 * The gate before a push: the install, the fixers, the checks, all the tests with coverage and its check, and the READMEs. With fix
 * (`yarn prepush`, and `yarn prepublish`, which also runs every task in full), the fixers repair and the READMEs are written;
 * without it, each only checks.
 */
export const prepush = defineTask({
  name: 'prepush',
  alias: 'prep',
  summary: 'The gate before a push.',
  description: `Runs ${tasksOfPrepush
    .map(({ name }) => {
      return name
    })
    .join(', ')}.`,
  dependsOn: tasksOfPrepush,
})
