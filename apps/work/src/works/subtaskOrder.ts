/**
 * Whether a sub agent may start a subtask of its work: the role of its brief's line `Work: <handle>.<role>` names the
 * subtask (`subtask-N`), and it must be the work's stage now, on the model its definition gives it. A build waits for
 * the plan of a work of more than one build; the role `plan` writes it, and is never refused. Any other role is no
 * subtask, and is not judged here.
 */
import type { WorkDefinition } from './workDefinition'
import type { WorkStage } from './workStage'
import { oldRoleSubtask } from './oldForms'
import { owedNext } from './workStage'

/** What a role names: a subtask, the plan, or several subtasks, which no sub agent does. */
type RoleSubtask =
  { readonly kind: 'subtask'; readonly n: number } | { readonly kind: 'several' } | { readonly kind: 'plan' }

/** The role of the sub agent that writes a work's plan. */
const PLAN_ROLE = 'plan'

const SUBTASK_ROLE_PATTERN = /^subtask-(\d+)$/

/** What a role names; none for a role that is no subtask (a reader, a designer). An old role is read by ./oldForms.ts. */
export function subtaskOfRole(role: string, definition: WorkDefinition | undefined): RoleSubtask | undefined {
  if (role === PLAN_ROLE) {
    return { kind: 'plan' }
  }
  const named = SUBTASK_ROLE_PATTERN.exec(role)?.[1] ?? oldRoleSubtask(role, definition)
  if (named === undefined) {
    return undefined
  }
  return named === 'several' ? { kind: 'several' } : { kind: 'subtask', n: Number(named) }
}

/**
 * Why a sub agent may not start what `subtask` names of the open work `work`, in one line that says what to do
 * instead; none when it may.
 *
 * @param asked.model - The model the agent is started on; none when the call names none.
 */
export function subtaskRefusal(
  subtask: RoleSubtask,
  asked: { readonly model?: string },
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
