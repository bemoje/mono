import { buildReadme } from './buildReadme'
import { defineTask } from '@bemoje/tasks/defineTask'
import { eslint } from './eslint'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixMissingDependencies } from './fixMissingDependencies'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { knipCheck } from './knipCheck'
import { missingCoverageFiles } from './missingCoverageFiles'
import { missingTsdocFiles } from './missingTsdocFiles'
import { platformCheck } from './platformCheck'
import { prettier } from './prettier'
import { testCoverage } from './testCoverage'
import { typecheck } from './typecheck'

/**
 * The gate before a push: the install, the fixers, the checks, all the tests with coverage, and the READMEs. It
 * rewrites the READMEs, and with fix (`yarn prepush`) what the fixers fix.
 */
export const prepush = defineTask({
  name: 'prepush',
  description: [
    'The gate before a push: install, fixDashChars, fixEmptyFiles, fixIndexTs, fixMissingDependencies, fixWorkspaceImports, eslint, prettier, missingTsdocFiles, typecheck, knipCheck, platformCheck, testCoverage, buildReadme, missingCoverageFiles',
  ].join('\n'),

  dependsOn: [
    install,
    fixDashChars,
    fixEmptyFiles,
    fixIndexTs,
    fixMissingDependencies,
    fixWorkspaceImports,
    eslint,
    prettier,
    missingTsdocFiles,
    typecheck,
    knipCheck,
    platformCheck,
    testCoverage,
    buildReadme,
    missingCoverageFiles,
  ],
})
