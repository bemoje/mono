import type { Task } from '@bemoje/tasks/Task'
import { buildReadme } from '../tasks/buildReadme'
import { eslintCheck } from '../tasks/eslintCheck'
import { eslintFix } from '../tasks/eslintFix'
import { fixDashChars } from '../tasks/fixDashChars'
import { fixEmptyFiles } from '../tasks/fixEmptyFiles'
import { fixIndexTs } from '../tasks/fixIndexTs'
import { fixMissingDependencies } from '../tasks/fixMissingDependencies'
import { fixWorkspaceImports } from '../tasks/fixWorkspaceImports'
import { install } from '../tasks/install'
import { installFrozen } from '../tasks/installFrozen'
import { knipCheck } from '../tasks/knipCheck'
import { missingCoverageFiles } from '../tasks/missingCoverageFiles'
import { missingTsdocFiles } from '../tasks/missingTsdocFiles'
import { platformCheck } from '../tasks/platformCheck'
import { precommit } from '../tasks/precommit'
import { prepublish } from '../tasks/prepublish'
import { prepush } from '../tasks/prepush'
import { prettierCheck } from '../tasks/prettierCheck'
import { prettierFix } from '../tasks/prettierFix'
import { test } from '../tasks/test'
import { testCoverage } from '../tasks/testCoverage'
import { typecheck } from '../tasks/typecheck'

/**
 * Every task that `dk run` knows, one for each file of src/tasks: the three gates, then the writers that install, the
 * fixers in their order, the checks, and the writers of the coverage report and the READMEs.
 */
export const GATE_TASKS: readonly Task[] = Object.freeze([
  precommit,
  prepush,
  prepublish,
  install,
  installFrozen,
  fixEmptyFiles,
  fixDashChars,
  fixIndexTs,
  fixWorkspaceImports,
  fixMissingDependencies,
  eslintFix,
  prettierFix,
  eslintCheck,
  prettierCheck,
  typecheck,
  knipCheck,
  platformCheck,
  missingTsdocFiles,
  test,
  testCoverage,
  missingCoverageFiles,
  buildReadme,
])
