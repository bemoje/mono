/**
 * Whether a sub agent may start a subtask of its work: the role of its brief's line `Work: <handle>.<role>` names the
 * subtask (`task-N`, `review`, `tests`), and it must be the work's stage now, a numbered one on the model its plan gives it.
 * Any other role is no subtask, and is not judged here.
 */
import type { WorkDefinition } from './workDefinition'
import type { WorkStage } from './workStage'
import { owedNext } from './workStage'

/** A subtask of a work a role names; `subtasks` is a role of several, which no subtask is. */
type RoleSubtask =
  { readonly kind: 'subtask'; readonly n: number } | { readonly kind: 'subtasks' | 'review' | 'tests' }

const SUBTASK_ROLE_PATTERN = /^task-(\d+)$/
const SEVERAL_SUBTASKS_ROLE_PATTERN = /^tasks-\d+-\d+$/

/** The subtask a role names; none for a role that is no subtask (a reader, a designer). */
export function subtaskOfRole(role: string): RoleSubtask | undefined {
  const n = SUBTASK_ROLE_PATTERN.exec(role)?.[1]
  if (n !== undefined) {
    return { kind: 'subtask', n: Number(n) }
  }
  if (SEVERAL_SUBTASKS_ROLE_PATTERN.test(role)) {
    return { kind: 'subtasks' }
  }
  return role === 'review' || role === 'tests' ? { kind: role } : undefined
}

/**
 * Why a sub agent may not start `subtask` of the open work `work`, in one line that says what to do instead; none when
 * it may.
 *
 * @param asked.model - The model the agent is started on; none when the call names none.
 */
export function subtaskRefusal(
  subtask: RoleSubtask,
  asked: { readonly model?: string },
  work: { readonly handle: string; readonly stage: WorkStage; readonly definition?: WorkDefinition }
): string | undefined {
  const { handle, stage, definition } = work
  if (subtask.kind === 'subtasks') {
    return `a sub agent does one subtask: its brief begins Work: ${handle}.task-N`
  }
  if (stage.kind === 'no-definition') {
    return `${handle} has no definition (${stage.problems.join('; ')}): write the head of its plan first`
  }
  if (!isStageOf(subtask, stage)) {
    return `${undefinedSubtaskReason(subtask, definition) ?? `${handle} is not at ${roleOf(subtask)} now`}: it owes ${owedNext(stage, handle)}`
  }
  if (stage.kind === 'subtask' && asked.model !== stage.subtask.model) {
    return `subtask ${stage.subtask.n} of ${handle} runs on ${stage.subtask.model}, as its plan says, not ${asked.model ?? 'the default'}: pass model "${stage.subtask.model}"`
  }
  return undefined
}

function isStageOf(subtask: RoleSubtask, stage: WorkStage): boolean {
  return subtask.kind === 'subtask'
    ? stage.kind === 'subtask' && stage.subtask.n === subtask.n
    : stage.kind === subtask.kind
}

/** Why the definition has no such subtask at all, of the work's own; none when it has. */
function undefinedSubtaskReason(subtask: RoleSubtask, definition: WorkDefinition | undefined): string | undefined {
  if (subtask.kind === 'review' && definition?.claudeReview === false) {
    return 'its definition has no Claude review'
  }
  const isSubtaskOfPlan = definition?.subtasks.some((defined) => {
    return subtask.kind === 'subtask' && defined.n === subtask.n
  })
  return subtask.kind === 'subtask' && isSubtaskOfPlan === false ? `it has no subtask ${subtask.n}` : undefined
}

function roleOf(subtask: RoleSubtask): string {
  return subtask.kind === 'subtask' ? `task-${subtask.n}` : subtask.kind
}
