import { defineTask } from '@bemoje/tasks/defineTask'
import { eslintCheck } from './eslintCheck'
import { install } from './install'
import { knipCheck } from './knipCheck'
import { platformCheck } from './platformCheck'
import { prettierCheck } from './prettierCheck'
import { test } from './test'
import { typecheck } from './typecheck'

/** The gate before a push: the install, the checks and the tests that the changes affect. It rewrites nothing. */
export const prepush = defineTask({
  name: 'prepush',
  description:
    'The gate before a push: install, the checks (eslint, prettier, typecheck, knip, platforms) and tests.',
  dependsOn: [install, eslintCheck, prettierCheck, typecheck, knipCheck, platformCheck, test],
})
