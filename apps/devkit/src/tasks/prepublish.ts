import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { buildReadme } from './buildReadme'
import { defineTask } from '@bemoje/tasks/defineTask'
import { eslintCheck } from './eslintCheck'
import { installFrozen } from './installFrozen'
import { knipCheck } from './knipCheck'
import { missingCoverageFiles } from './missingCoverageFiles'
import { missingTsdocFiles } from './missingTsdocFiles'
import { platformCheck } from './platformCheck'
import { prettierCheck } from './prettierCheck'
import { typecheck } from './typecheck'

/**
 * The full gate before a release: the install from yarn.lock as it is, every check, all the tests with coverage, the
 * READMEs, and the check that every file is covered in full. It empties the caches (the record of the tasks with them)
 * and the coverage report first, so everything runs in full.
 */
export const prepublish = defineTask({
  name: 'prepublish',
  description:
    'The full gate before a release: everything from nothing, all tests with coverage, and the READMEs.',
  dependsOn: [
    installFrozen,
    missingTsdocFiles,
    eslintCheck,
    prettierCheck,
    typecheck,
    platformCheck,
    knipCheck,
    buildReadme,
    missingCoverageFiles,
  ],
  emptyBeforeRun: [RepoFolder.cache, `${RepoFolder.dist}/coverage`],
})
