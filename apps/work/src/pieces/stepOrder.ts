/**
 * Whether a sub agent may start a step of its piece: the role of its brief's line `Work: <handle>.<role>` names the
 * step (`task-N`, `review`, `tests`), and the step must be the piece's stage now, a task on the model its plan gives it.
 * Any other role is no step, and is not judged here.
 */
import type { PieceDefinition } from './pieceDefinition'
import type { PieceStage } from './pieceStage'
import { owedNext } from './pieceStage'

/** A step of a piece a role names; `tasks` is a role of several tasks, which no step is. */
type Step = { readonly kind: 'task'; readonly n: number } | { readonly kind: 'tasks' | 'review' | 'tests' }

const TASK_ROLE_PATTERN = /^task-(\d+)$/
const TASKS_ROLE_PATTERN = /^tasks-\d+-\d+$/

/** The step a role names; none for a role that is no step (a reader, a designer). */
export function stepOfRole(role: string): Step | undefined {
  const n = TASK_ROLE_PATTERN.exec(role)?.[1]
  if (n !== undefined) {
    return { kind: 'task', n: Number(n) }
  }
  if (TASKS_ROLE_PATTERN.test(role)) {
    return { kind: 'tasks' }
  }
  return role === 'review' || role === 'tests' ? { kind: role } : undefined
}

/**
 * Why a sub agent may not start `step` of the open piece `piece`, in one line that says what to do instead; none when
 * it may.
 *
 * @param asked.model - The model the agent is started on; none when the call names none.
 */
export function stepRefusal(
  step: Step,
  asked: { readonly model?: string },
  piece: { readonly work: string; readonly stage: PieceStage; readonly definition?: PieceDefinition }
): string | undefined {
  const { work, stage, definition } = piece
  if (step.kind === 'tasks') {
    return `a sub agent does one task: its brief begins Work: ${work}.task-N`
  }
  if (stage.kind === 'no-definition') {
    return `${work} has no definition (${stage.problems.join('; ')}): write the head of its plan first`
  }
  if (!isStageOf(step, stage)) {
    return `${undefinedStepReason(step, definition) ?? `${work} is not at ${roleOf(step)} now`}: it owes ${owedNext(stage, work)}`
  }
  if (stage.kind === 'task' && asked.model !== stage.task.model) {
    return `task ${stage.task.n} of ${work} runs on ${stage.task.model}, as its plan says, not ${asked.model ?? 'the default'}: pass model "${stage.task.model}"`
  }
  return undefined
}

function isStageOf(step: Step, stage: PieceStage): boolean {
  return step.kind === 'task' ? stage.kind === 'task' && stage.task.n === step.n : stage.kind === step.kind
}

/** Why the definition has no such step at all, of the piece's own tasks; none when it has. */
function undefinedStepReason(step: Step, definition: PieceDefinition | undefined): string | undefined {
  if (step.kind === 'review' && definition?.claudeReview === false) {
    return 'its definition has no Claude review'
  }
  const isTaskOfPlan = definition?.tasks.some((task) => {
    return step.kind === 'task' && task.n === step.n
  })
  return step.kind === 'task' && isTaskOfPlan === false ? `it has no task ${step.n}` : undefined
}

function roleOf(step: Step): string {
  return step.kind === 'task' ? `task-${step.n}` : step.kind
}
