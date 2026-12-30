import type { WorkDefinition } from './workDefinition'
import type { WorkStage } from './workStage'
import { owedNext } from './workStage'

// No sub agent does several subtasks
type RoleSubtask =
  { readonly kind: 'subtask'; readonly n: number } | { readonly kind: 'several' } | { readonly kind: 'plan' }

const PLAN_ROLE = 'plan'

const SUBTASK_ROLE_PATTERN = /^subtask-(\d+)$/
const SEVERAL_SUBTASKS_ROLE_PATTERN = /^subtasks(-\d+){2,}$/

/**
 * What a role of a brief's line `Work: <handle>.<role>` names; none for a role that is no subtask (a reader, a
 * designer), which is not judged. A subtask is named `subtask-N`, several `subtasks-N-M`.
 */
export function subtaskOfRole(role: string): RoleSubtask | undefined {
  if (role === PLAN_ROLE) {
    return { kind: 'plan' }
  }
  if (SEVERAL_SUBTASKS_ROLE_PATTERN.test(role)) {
    return { kind: 'several' }
  }
  const n = SUBTASK_ROLE_PATTERN.exec(role)?.[1]
  return n === undefined ? undefined : { kind: 'subtask', n: Number(n) }
}

/**
 * Why a sub agent may not start what `subtask` names of the open work `work`, in one line that says what to do instead;
 * none when it may. The subtask must be the work's stage now, on the model its definition gives it: a build waits for
 * the plan of a work of more than one build, and the agent that writes the plan is never refused. A role of several
 * subtasks is refused.
 */
export function subtaskRefusal(
  subtask: RoleSubtask,
  asked: {
    /** The model the agent is started on; none when the call names none. */
    readonly model?: string
  },
  work: { readonly handle: string; readonly stage: WorkStage; readonly definition?: WorkDefinition }
): string | undefined {
  const { handle, stage, definition } = work
  if (subtask.kind === 'plan') {
    return undefined
  }
  if (subtask.kind === 'several') {
    return `a sub agent does one subtask: its brief begins Work: ${handle}.subtask-N`
  }
  if (stage.kind === 'no-definition') {
    return `${handle} has no definition (${stage.problems.join('; ')}): its spec gives it`
  }
  const defined = definition?.subtasks.find((one) => {
    return one.n === subtask.n
  })
  if (!defined) {
    return `${handle} has no subtask ${subtask.n}: it owes ${owedNext(stage, handle)}`
  }
  if (defined.kind === 'owner-review' || defined.kind === 'gate') {
    return `subtask ${subtask.n} of ${handle} is done by no sub agent: it owes ${owedNext(stage, handle)}`
  }
  if (stage.kind !== 'subtask' || stage.subtask.n !== subtask.n) {
    return `${handle} is not at subtask ${subtask.n} now: it owes ${owedNext(stage, handle)}`
  }
  if (defined.model !== undefined && asked.model !== defined.model) {
    return `subtask ${subtask.n} of ${handle} runs on ${defined.model}, as its definition says, not ${asked.model ?? 'the default'}: pass model "${defined.model}"`
  }
  return undefined
}
