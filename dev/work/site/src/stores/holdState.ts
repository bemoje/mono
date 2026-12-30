import type { FormName } from './placeState'
import type { Refusal } from '../utils/refusals'
import { computed } from 'vue'
import { dismissRefusal } from './writeState'
import { drafts } from './draftState'
import { focusList } from '../utils/focusList'
import { openFormName } from './placeState'
import { queuedNameOf } from '../utils/workNames'
import { refusals } from './writeState'
import { sayDeclined } from './workPaneState'
import { sendWrite } from './writeState'
import { waitingInView } from './workPaneState'
import { watch } from 'vue'
import { workInView } from './workPaneState'
import { workOrTaskNameOf } from '../utils/workNames'

type HoldFormName = Extract<FormName, 'hold' | 'start'>

// What a form holds or starts: what the owner calls it, `w-12`, and the handle
// the server knows it by.
type HoldTarget = { readonly label: string; readonly handle: string; readonly title: string }

/** The open work or task in view that may be held; none for one that is held. */
export const holdTarget = computed((): HoldTarget | undefined => {
  const item = workInView.value
  return item && !item.closed && !item.hold
    ? { label: workOrTaskNameOf(item), handle: item.handle, title: item.title }
    : undefined
})

/** The held work or task, or the queued item, in view that may be started, and when the owner asked that before. */
export const startTarget = computed((): (HoldTarget & { readonly askedAt?: string }) | undefined => {
  const item = workInView.value
  if (item?.hold) {
    const { startAskedAt: askedAt } = item.hold
    return {
      label: workOrTaskNameOf(item),
      handle: item.handle,
      title: item.title,
      ...(askedAt ? { askedAt } : {}),
    }
  }
  const queued = waitingInView.value?.kind === 'queued' ? waitingInView.value.queued : undefined
  if (!queued || queued.startedAt) {
    return undefined
  }
  const { handle, title, startAskedAt: askedAt } = queued
  return { label: queuedNameOf(queued), handle, title, ...(askedAt ? { askedAt } : {}) }
})

/** What a form's write, its refusal and its draft are named by: `hold/w-12`. */
export function holdFormKey(form: HoldFormName, target: HoldTarget): string {
  return `${form}/${target.label}`
}

/** Why the last write of a form did not go through. */
export function holdRefusalOf(form: HoldFormName, target: HoldTarget): Refusal | undefined {
  return refusals[holdFormKey(form, target)]
}

/** Opens the form that holds the work or task in view; for one that cannot be held, says why. */
export function openHoldForm(): boolean {
  if (!workInView.value) {
    return false
  }
  if (!holdTarget.value) {
    const why = workInView.value.closed ? 'closed' : 'on hold already'
    return sayDeclined(`${workOrTaskNameOf(workInView.value)} is ${why}.`)
  }
  openFormName.value = 'hold'
  return true
}

/** Opens the form that asks to start what waits in view; for what does not wait, or was asked before, says so. */
export function openStartForm(): boolean {
  const target = startTarget.value
  if (target?.askedAt) {
    return sayDeclined(`You asked to start ${target.label} before.`)
  }
  if (!target) {
    return workInView.value ? sayDeclined(`${workOrTaskNameOf(workInView.value)} is not on hold.`) : false
  }
  openFormName.value = 'start'
  return true
}

/** Closes the form open, its refusal dismissed; the draft stays. */
export function closeHoldForm(form: HoldFormName, target: HoldTarget): void {
  dismissRefusal(holdFormKey(form, target))
  openFormName.value = ''
  focusList()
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

// A form is of what was in view when it opened: it ends when that is no longer
// so, or no longer to be held or started.
watch(
  () => {
    return `${holdTarget.value?.label} ${startTarget.value?.label}`
  },
  () => {
    if (openFormName.value === 'hold' || openFormName.value === 'start') {
      openFormName.value = ''
    }
  }
)
