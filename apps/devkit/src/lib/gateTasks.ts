import type { Task } from '@bemoje/tasks/Task'
import { coverage } from '../tasks/coverage'
import { dashChars } from '../tasks/dashChars'
import { emptyFiles } from '../tasks/emptyFiles'
import { eslint } from '../tasks/eslint'
import { indexTs } from '../tasks/indexTs'
import { install } from '../tasks/install'
import { knip } from '../tasks/knip'
import { missingDependencies } from '../tasks/missingDependencies'
import { platformCheck } from '../tasks/platformCheck'
import { prettier } from '../tasks/prettier'
import { readme } from '../tasks/readme'
import { test } from '../tasks/test'
import { todoTests } from '../tasks/todoTests'
import { typecheck } from '../tasks/typecheck'

/**
 * Every task that `dk run` knows, one for each file of src/tasks: the install, the fixers in
 * their order (each checks, and repairs with fix), the checks (todo-tests among them, of the gates but precommit), the coverage run with its check, and the READMEs (checked, and
 * written with fix).
 */
export const GATE_TASKS: readonly Task[] = Object.freeze([
  install,
  prettier,
  emptyFiles,
  dashChars,
  indexTs,
  missingDependencies,
  eslint,
  typecheck,
  knip,
  platformCheck,
  todoTests,
  test,
  coverage,
  readme,
])
