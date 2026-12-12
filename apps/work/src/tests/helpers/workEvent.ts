import type { WorkEvent } from '../../events/workEvents'

type EventBody = {
  [Type in WorkEvent['type']]: Omit<Extract<WorkEvent, { type: Type }>, 'id' | 'at' | 'by'>
}[WorkEvent['type']]

/** A written event for a test: `e<n>` at `at` (ISO), by the lead unless `by` says otherwise. */
export function workEvent(n: number, at: string, body: EventBody & { by?: WorkEvent['by'] }): WorkEvent {
  return { id: `e${n}`, at, by: 'lead', ...body } as WorkEvent
}
