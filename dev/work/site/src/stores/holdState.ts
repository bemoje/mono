import type { FormName } from './placeState'
import type { Refusal } from '../utils/refusals'
import { dismissRefusal } from './writeState'
import { drafts } from './draftState'
import { openFormName } from './placeState'
import { refusals } from './writeState'
import { sendWrite } from './writeState'

type HoldFormName = Extract<FormName, 'hold' | 'start'>

/** What a form holds or starts: what the owner calls it, `w-12`, and the handle the server knows it by. */
export type HoldTarget = { readonly label: string; readonly handle: string; readonly title: string }

/** What a form's write, its refusal and its draft are named by: `hold/w-12`. */
export function holdFormKey(form: HoldFormName, target: HoldTarget): string {
  return `${form}/${target.label}`
}

/** Why the last write of a form did not go through. */
export function holdRefusalOf(form: HoldFormName, target: HoldTarget): Refusal | undefined {
  return refusals[holdFormKey(form, target)]
}

/** Closes the form open, its refusal dismissed; the draft stays. */
export function closeHoldForm(form: HoldFormName, target: HoldTarget): void {
  dismissRefusal(holdFormKey(form, target))
  openFormName.value = ''
}

/** Holds the work or task until `until`; once the server wrote it the form closes. */
export async function sendHold(target: HoldTarget, until: string): Promise<void> {
  const name = holdFormKey('hold', target)
  const body = { item: target.handle, until }
  if (await sendWrite({ name, label: target.label, kind: 'hold' }, { path: '/api/hold', body })) {
    delete drafts[name]
    closeHoldForm('hold', target)
  }
}

/** Asks Claude to start what waits; once the server wrote it the form closes. */
export async function sendStart(target: HoldTarget): Promise<void> {
  const name = holdFormKey('start', target)
  const body = { item: target.handle }
  if (await sendWrite({ name, label: target.label, kind: 'start' }, { path: '/api/start', body })) {
    closeHoldForm('start', target)
  }
}
