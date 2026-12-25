/** A fixture of the task runner's tests: a state that cannot be checked, the tide table a web service publishes. */
import { defineState } from '../../../../../../tools/tasks'

/** The tide table online: anything may change it, and nothing can tell. */
export const onlineTide = defineState('tide.online')
