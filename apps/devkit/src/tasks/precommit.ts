import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { eslint } from './eslint'
import { indexTs } from './indexTs'
import { install } from './install'
import { missingDependencies } from './missingDependencies'
import { prettier } from './prettier'
import { test } from './test'
import { typecheck } from './typecheck'
import { workspaceImports } from './workspaceImports'

const tasksOfPrecommit = [
  install,
  prettier,
  emptyFiles,
  dashChars,
  indexTs,
  workspaceImports,
  missingDependencies,
  eslint,
  typecheck,
  test,
]

/**
 * The gate before a commit: the install, the fixers, the typecheck and the tests that the changes affect. With fix
 * (`yarn precommit`), the fixers rewrite files, each after the one before; without it, they only check.
 */
export const precommit = defineTask({
  name: 'precommit',
  alias: 'prec',
  summary: 'The gate before a commit: install, the fixers, typecheck and tests.',
  description: [
    `Runs ${tasksOfPrecommit
      .map(({ name }) => {
        return name
      })
      .join(', ')}.`,
    'yarn precommit is this with --fix: the fixers rewrite files, so run it before the commit. No git hook runs it.',
  ],
  dependsOn: tasksOfPrecommit,
})
