import type { Task } from '@bemoje/tasks/Task'
import { dashChars } from '../tasks/dashChars'
import { emptyFiles } from '../tasks/emptyFiles'
import { eslint } from '../tasks/eslint'
import { indexTs } from '../tasks/indexTs'
import { install } from '../tasks/install'
import { knip } from '../tasks/knip'
import { missingCoverageFiles } from '../tasks/missingCoverageFiles'
import { missingDependencies } from '../tasks/missingDependencies'
import { missingTsdocFiles } from '../tasks/missingTsdocFiles'
import { platformCheck } from '../tasks/platformCheck'
import { precommit } from '../tasks/precommit'
import { prepush } from '../tasks/prepush'
import { prettier } from '../tasks/prettier'
import { readme } from '../tasks/readme'
import { test } from '../tasks/test'
import { testCoverage } from '../tasks/testCoverage'
import { typecheck } from '../tasks/typecheck'
import { workspaceImports } from '../tasks/workspaceImports'

/**
 * Every task that `dk run` knows, one for each file of src/tasks: the two gates, then the install, the fixers in
 * their order (each checks, and repairs with fix), the checks, the coverage run, and the READMEs (checked, and
 * written with fix).
 */
export const GATE_TASKS: readonly Task[] = Object.freeze([
  precommit,
  prepush,
  install,
  emptyFiles,
  dashChars,
  indexTs,
  workspaceImports,
  missingDependencies,
  eslint,
  prettier,
  typecheck,
  knip,
  platformCheck,
  missingTsdocFiles,
  test,
  testCoverage,
  missingCoverageFiles,
  readme,
])
