import { buildReadme } from './buildReadme'
import { defineTask } from '@bemoje/tasks/defineTask'
import { knip } from './knip'
import { missingCoverageFiles } from './missingCoverageFiles'
import { missingTsdocFiles } from './missingTsdocFiles'
import { platformCheck } from './platformCheck'
import { precommit } from './precommit'
import { test } from './test'
import { testCoverage } from './testCoverage'

/**
 * The gate before a push: the install, the fixers, the checks, all the tests with coverage, and the READMEs. It
 * rewrites the READMEs, and with fix (`yarn prepush`) what the fixers fix.
 */
export const prepush = defineTask({
  name: 'prepush',
  description: [
    'The gate before a push: install, fixDashChars, fixEmptyFiles, fixIndexTs, fixMissingDependencies, fixWorkspaceImports, eslint, prettier, missingTsdocFiles, typecheck, knip, platformCheck, testCoverage, buildReadme, missingCoverageFiles',
  ].join('\n'),

  dependsOn: [
    //
    ...precommit.dependsOn.filter((t) => t !== test),
    missingTsdocFiles,
    knip,
    platformCheck,
    testCoverage,
    buildReadme,
    missingCoverageFiles,
  ],
})
