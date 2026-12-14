/**
 * The owner's approvals that `yarn work` asks for by itself (../pieces/ownerApprovals.ts): once, when an open piece's
 * stage reaches one. An answer that is no yes asks for changes: it is asked again once they are in, for the owner
 * review a commit of the piece after the answer, for the plan its paper changed after it.
 */
import type { NewWorkEvent } from '../events/workEvent'
import type { OwnerApproval } from '../events/workEvent'
import type { PieceStatus } from './gatherStatus'
import type { StatusFacts } from './gatherStatus'
import { appendEvents } from '../database/eventsTable'
import { MAX_TASKS_WITHOUT_YES } from '../pieces/pieceStage'
import { approvalOf } from '../pieces/ownerApprovals'
import { designAndPlanOf } from '../pieces/papers'
import fs from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import path from 'node:path'
import { toError } from '@bemoje/object/toError'

/** Another writer asked the same approval while this one looked. */
class AskedMeanwhileError extends Error {}

/**
 * Records each approval question that is due, each once also when two writers look at the same moment. How many it
 * asked.
 */
export function askDueApprovals(mainCheckout: string, facts: StatusFacts): number {
  let asked = 0
  for (const question of dueApprovalQuestions(mainCheckout, facts)) {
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

type ApprovalQuestion = Extract<NewWorkEvent, { readonly type: 'awaiting-owner' }> & {
  readonly work: string
  readonly approval: OwnerApproval
}

/** The approval questions due now: of each open piece whose stage waits on one that is not asked, or asked again. */
function dueApprovalQuestions(mainCheckout: string, facts: StatusFacts): ApprovalQuestion[] {
  return facts.pieces.flatMap((status) => {
    const { kind } = status.stage
    const approval = kind === 'plan-approval' ? 'plan' : kind === 'owner-review' ? 'review' : undefined
    if (!approval) {
      return []
    }
    const state = approvalOf(facts.events, status.piece.handle, approval)
    const isDue =
      state.kind === 'unasked' ||
      (state.kind === 'refused' && isChangedSince(mainCheckout, status, { approval, at: state.at }))
    return isDue ? [approvalQuestion(status, approval)] : []
  })
}

/** Whether what an approval is of changed after the answer that asked for changes. */
function isChangedSince(
  mainCheckout: string,
  status: PieceStatus,
  answer: { readonly approval: OwnerApproval; readonly at: string }
): boolean {
  if (answer.approval === 'review') {
    return status.commits.some((commit) => {
      return commit.at > answer.at
    })
  }
  const { plan } = designAndPlanOf(
    status.piece,
    status.papers.map((paper) => {
      return paper.path
    })
  )
  // A plan that is gone is no change to ask about again
  const changedAt =
    plan === undefined ? undefined : fs.statSync(path.join(mainCheckout, plan), { throwIfNoEntry: false })?.mtimeMs
  return changedAt !== undefined && changedAt > Date.parse(answer.at)
}

function approvalQuestion(status: PieceStatus, approval: OwnerApproval): ApprovalQuestion {
  const { handle: work, title } = status.piece
  const common = {
    type: 'awaiting-owner',
    by: 'hook',
    work,
    approval,
    kind: 'decision',
    says: ['yes', 'changes'],
  } as const
  if (approval === 'plan') {
    return {
      ...common,
      question: `May ${work} (${title}) go on with the ${status.definition?.tasks.length} tasks of its plan?`,
      options: ['Yes: its first task starts', 'Changes: say which; it is asked again when its plan changes'],
      why: `A plan of more than ${MAX_TASKS_WITHOUT_YES} tasks waits for the owner.`,
      holdsUp: `task 1 of ${work}`,
    }
  }
  return {
    ...common,
    question: `Is the work of ${work} (${title}) approved?`,
    options: ['Yes: on to its tests', 'Changes: say which; it is asked again after a commit of them'],
    why: 'Its definition has an owner review, and its tasks and Claude review are done.',
    how: 'Its papers and commits are on the site: yarn work serve',
    holdsUp: `the tests of ${work}`,
  }
}
