import { defineTask } from '@bemoje/tasks/defineTask'
import { install } from './install'
import { prettierFix } from './prettierFix'
import { test } from './test'
import { typecheck } from './typecheck'

/**
 * The gate before a commit: the install, the fixers (prettier-fix brings the others, each after the one before), the
 * typecheck and the tests that the changes affect. It rewrites files.
 */
export const precommit = defineTask({
  name: 'precommit',
  description: 'The gate before a commit: install, the fixers (which rewrite files), typecheck and tests.',
  dependsOn: [install, prettierFix, typecheck, test],
})
