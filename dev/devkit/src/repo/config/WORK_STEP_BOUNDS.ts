import repo from '../../../../../repo.config.ts'

/** How long a step of a sub agent runs before its dot, for the work app to import: only devkit reads the repo config. */
export const WORK_STEP_BOUNDS = repo.workSteps
