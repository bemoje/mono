import type { Task } from '@bemoje/tasks/Task'
import { buildReadme } from '../tasks/buildReadme'
import { eslint } from '../tasks/eslint'
import { fixDashChars } from '../tasks/fixDashChars'
import { fixEmptyFiles } from '../tasks/fixEmptyFiles'
import { fixIndexTs } from '../tasks/fixIndexTs'
import { fixMissingDependencies } from '../tasks/fixMissingDependencies'
import { fixWorkspaceImports } from '../tasks/fixWorkspaceImports'
import { install } from '../tasks/install'
import { knipCheck } from '../tasks/knipCheck'
import { missingCoverageFiles } from '../tasks/missingCoverageFiles'
import { missingTsdocFiles } from '../tasks/missingTsdocFiles'
import { platformCheck } from '../tasks/platformCheck'
import { precommit } from '../tasks/precommit'
import { prepublish } from '../tasks/prepublish'
import { prepush } from '../tasks/prepush'
import { prettier } from '../tasks/prettier'
import { test } from '../tasks/test'
import { testCoverage } from '../tasks/testCoverage'
import { typecheck } from '../tasks/typecheck'

/**
 * Every task that `dk run` knows, one for each file of src/tasks: the three gates, then the install, the fixers in
 * their order (each checks, and repairs with fix), the checks, and the writers of the coverage report and the READMEs.
 */
export const GATE_TASKS: readonly Task[] = Object.freeze([
  precommit,
  prepush,
  prepublish,
  install,
  fixEmptyFiles,
  fixDashChars,
  fixIndexTs,
  fixWorkspaceImports,
  fixMissingDependencies,
  eslint,
  prettier,
  typecheck,
  knipCheck,
  platformCheck,
  missingTsdocFiles,
  test,
  testCoverage,
  missingCoverageFiles,
  buildReadme,
])
