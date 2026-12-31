import type { NewEvent } from '../events/writtenEvent'
import type { OwnerApproval } from '../events/writtenEvent'
import type { WorkStatus } from './gatherStatus'
import type { StatusFacts } from './gatherStatus'
import { appendEvents } from '../database/eventsTable'
import { approvalOf } from '../works/ownerApprovals'
import { isDeepStrictEqual } from 'node:util'
import { toError } from '@bemoje/fn/toError'

// Another writer asked the same approval while this one looked
class AskedMeanwhileError extends Error {}

/**
 * Records each approval question that is due, each once also when two writers
 * look at the same moment. How many it asked. The work app asks the owner's
 * approval by itself: once, when an open work's stage reaches its owner review.
 * An answer that is no yes asks for changes: it is asked again once they are in,
 * a commit of the work after the answer.
 */
export function askDueApprovals(mainCheckout: string, facts: StatusFacts): number {
  let asked = 0
  for (const question of dueApprovalQuestions(facts)) {
    const seen = approvalOf(facts.events, question.work, question.approval)
    try {
      appendEvents(mainCheckout, [question], {
        check: (held) => {
          if (!isDeepStrictEqual(approvalOf(held, question.work, question.approval), seen)) {
            throw new AskedMeanwhileError()
          }
        },
      })
      asked++
    } catch (error) {
      if (!(error instanceof AskedMeanwhileError)) {
        throw toError(error)
      }
    }
  }
  return asked
}

type ApprovalQuestion = Extract<NewEvent, { readonly type: 'awaiting-owner' }> & {
  readonly work: string
  readonly approval: OwnerApproval
  readonly pick: string
}

// The approval questions due now: of each open work whose stage waits on its
// owner review not asked, or asked again
function dueApprovalQuestions(facts: StatusFacts): ApprovalQuestion[] {
  return facts.works.flatMap((status) => {
    const { stage } = status
    if (stage.kind !== 'subtask' || stage.subtask.kind !== 'owner-review') {
      return []
    }
    const state = approvalOf(facts.events, status.work.handle, 'review')
    const isDue = state.kind === 'unasked' || (state.kind === 'refused' && isChangedSince(status, state.at))
    return isDue ? [approvalQuestion(status, stage.subtask.n)] : []
  })
}

// Whether the work has a commit after the answer that asked for changes
function isChangedSince(status: WorkStatus, answeredAt: string): boolean {
  return status.commits.some((commit) => {
    return commit.at > answeredAt
  })
}

// The question of a work's owner review, its subtask `n`
function approvalQuestion(status: WorkStatus, n: number): ApprovalQuestion {
  const { handle: work, title } = status.work
  return {
    type: 'awaiting-owner',
    by: 'hook',
    work,
    approval: 'review',
    kind: 'decision',
    says: ['yes', 'changes'],
    pick: 'yes: the subtasks before the review are done',
    question: `Is the work of ${work} (${title}) approved?`,
    options: ['Yes: on to the next subtask', 'Changes: say which; it is asked again after a commit of them'],
    why: `Its definition has an owner review, subtask ${n}, and the subtasks before it are done.`,
    how: 'Its papers and commits are on the site: yarn work serve',
    holdsUp: `subtask ${n + 1} of ${work}`,
  }
}
