import type { WrittenEvent } from '../events/writtenEvent'
import { approvalOf } from '../works/ownerApprovals'
import { findQuestion } from '../events/questions'
import { holdOf } from '../works/holds'
import { ownerPromptText } from './ownerPromptText'
import { questionAsReworded } from '../events/questions'
import type { Question } from '../events/questions'
import { readEvents } from '../database/eventsTable'
import { worksOf } from '../works/works'

/**
 * How to ask the owner each owner review that waits. The tool asks those by itself, also in a hook the lead does not
 * read, so they are said for as long as they wait; not while their work is held.
 */
export function approvalPromptLines(mainCheckout: string): string[] {
  return waitingApprovals(readEvents(mainCheckout)).map((asked) => {
    return `${ownerPromptText(asked)}\n  Not if you asked it already in this session.`
  })
}

function waitingApprovals(events: readonly WrittenEvent[]): Question[] {
  return worksOf(events).flatMap((work) => {
    const isGoingOn = !work.closed && !holdOf(events, work.handle)
    const approval = isGoingOn ? approvalOf(events, work.handle, 'review') : undefined
    if (approval?.kind !== 'open' || approval.q === undefined) {
      return []
    }
    const asked = findQuestion(events, approval.q)?.event
    return asked?.type === 'awaiting-owner' ? [questionAsReworded(events, asked)] : []
  })
}
