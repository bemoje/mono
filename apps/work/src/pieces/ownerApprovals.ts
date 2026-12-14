/**
 * The owner's yes that a piece's definition asks for: to a plan of more than three tasks, and its owner review. Each is
 * a question `yarn work` records by itself (../status/approvalQuestions.ts), marked with its `approval`; its newest one
 * decides. An answer that begins with "yes" approves; any other leaves it refused until it is asked again.
 */
import type { OwnerApproval } from '../events/workEvent'
import type { WorkEvent } from '../events/workEvent'

export type ApprovalState =
  | { readonly kind: 'unasked' }
  | { readonly kind: 'open'; readonly q?: number }
  /** `at`: when it was settled. */
  | { readonly kind: 'approved'; readonly at: string }
  | { readonly kind: 'refused'; readonly at: string }

type Asked = Extract<WorkEvent, { readonly type: 'awaiting-owner' }>

const YES_PATTERN = /^\s*yes\b/i

/** Where the owner's approval `approval` of the piece `work` stands, by its newest question. */
export function approvalOf(events: readonly WorkEvent[], work: string, approval: OwnerApproval): ApprovalState {
  const asked = events.findLast((event): event is Asked => {
    return event.type === 'awaiting-owner' && event.work === work && event.approval === approval
  })
  if (!asked) {
    return { kind: 'unasked' }
  }
  const settled = events.find((event) => {
    return event.type === 'settled' && event.event === asked.id
  })
  if (settled?.type !== 'settled') {
    return asked.q === undefined ? { kind: 'open' } : { kind: 'open', q: asked.q }
  }
  const isYes = settled.how === 'answered' && YES_PATTERN.test(settled.answer ?? '')
  return { kind: isYes ? 'approved' : 'refused', at: settled.at }
}
