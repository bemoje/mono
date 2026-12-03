import { defineTask } from '@bemoje/tasks/defineTask'
import { eslint } from './eslint'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixMissingDependencies } from './fixMissingDependencies'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { prettier } from './prettier'
import { test } from './test'
import { typecheck } from './typecheck'

/**
 * The gate before a commit: the install, the fixers, the typecheck and the tests that the changes affect. With fix
 * (`yarn precommit`), the fixers rewrite files, each after the one before; without it, they only check.
 */
export const precommit = defineTask({
  name: 'precommit',
  description: 'The gate before a commit: install, the fixers, typecheck and tests.',
  dependsOn: [
    install,
    fixEmptyFiles,
    fixDashChars,
    fixIndexTs,
    fixWorkspaceImports,
    fixMissingDependencies,
    eslint,
    prettier,
    typecheck,
    test,
  ],
})
