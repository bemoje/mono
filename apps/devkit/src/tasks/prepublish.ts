import { coverage } from './coverage'
import { defineTask } from '@bemoje/tasks/defineTask'
import { eslint } from './eslint'
import { install } from './install'
import { knip } from './knip'
import { platformCheck } from './platformCheck'
import { prettier } from './prettier'
import { typecheck } from './typecheck'

/** Those of the gate before a commit but the tests that a change affects, the checks, and all the tests with coverage. */
const tasksOfPrepublish = [
  install, //
  eslint,
  prettier,
  typecheck,
  knip,
  platformCheck,
  coverage,
]

/**
 * The gate before a push: the install, the fixers, the checks, all the tests with coverage and its check, and the READMEs. With fix
 * (`yarn prepush`, and `yarn prepublish`, which also runs every task in full), the fixers repair and the READMEs are written;
 * without it, each only checks.
 */
export const prepublish = defineTask({
  name: 'prepublish',
  alias: 'prepub',
  summary: 'The gate before a release.',
  description: [
    `Runs ${tasksOfPrepublish
      .map(({ name }) => {
        return name
      })
      .join(', ')}.`,
    'It is prepush with more checks, all the tests with coverage',
  ],
  dependsOn: tasksOfPrepublish,
  emptyBeforeRun: ['.cache'],
})
