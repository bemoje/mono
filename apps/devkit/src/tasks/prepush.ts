import { buildReadme } from './buildReadme'
import { defineTask } from '@bemoje/tasks/defineTask'
import { eslintFix } from './eslintFix'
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
import { prettierFix } from './prettierFix'
import { testCoverage } from './testCoverage'
import { typecheck } from './typecheck'

/**
 * The gate before a push: the install, the fixers, the checks, all the tests with coverage, and the READMEs. It
 * rewrites what the fixers fix, and the READMEs.
 */
export const prepush = defineTask({
  name: 'prepush',
  description: [
    'The gate before a push: install, fixDashChars, fixEmptyFiles, fixIndexTs, fixMissingDependencies, fixWorkspaceImports, eslintFix, prettierFix, missingTsdocFiles, typecheck, knipCheck, platformCheck, testCoverage, buildReadme, missingCoverageFiles',
  ].join('\n'),

  dependsOn: [
    install,
    fixDashChars,
    fixEmptyFiles,
    fixIndexTs,
    fixMissingDependencies,
    fixWorkspaceImports,
    eslintFix,
    prettierFix,
    missingTsdocFiles,
    typecheck,
    knipCheck,
    platformCheck,
    testCoverage,
    buildReadme,
    missingCoverageFiles,
  ],
})
