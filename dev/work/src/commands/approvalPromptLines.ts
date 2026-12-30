import type { WrittenEvent } from '../events/writtenEvent'
import { approvalOf } from '../works/ownerApprovals'
import { isSiteRunning } from '../server/isSiteRunning'
import { ownerPromptLine } from './ownerPromptLine'
import { readEvents } from '../database/eventsTable'
import { worksOf } from '../works/works'

/**
 * `ownerPromptLine` of each owner review that waits. `yarn work` asks those by itself, also in a hook the lead does not
 * read, so they are said for as long as they wait.
 */
export async function approvalPromptLines(mainCheckout: string): Promise<string[]> {
  const numbers = waitingApprovalNumbers(readEvents(mainCheckout))
  const isRunning = await isSiteRunning(mainCheckout)
  return numbers.flatMap((q) => {
    const asked = { type: 'awaiting-owner', q, isFirstWaiting: false, isSiteRunning: isRunning } as const
    return ownerPromptLine(asked) ?? []
  })
}

/** The numbers of the unanswered owner reviews of the open works. */
function waitingApprovalNumbers(events: readonly WrittenEvent[]): number[] {
  return worksOf(events).flatMap((work) => {
    const approval = work.closed ? undefined : approvalOf(events, work.handle, 'review')
    return approval?.kind === 'open' && approval.q !== undefined ? [approval.q] : []
  })
}
