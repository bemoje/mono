import type { FormName } from './placeState'
import type { RecordField } from '../utils/recordForm'
import { computed } from 'vue'
import { drafts } from './draftState'
import type { EventOwner } from '../utils/recordForm'
import { eventBody } from '../utils/recordForm'
import { recordFieldsOf } from '../utils/recordForm'
import { focusList } from '../utils/focusList'
import { areRequiredFieldsFilled } from '../utils/recordForm'
import { recordKindsOf } from '../utils/recordForm'
import { openFormName } from './placeState'
import { place } from './placeState'
import { sayDeclined } from './declinedState'
import { workInView } from './workData'
import { refusals } from './writeState'
import { sendWrite } from './writeState'
import { dismissRefusal } from './writeState'
import { isWriteUnderWay } from './writeState'
import { writeUnderWay } from './writeState'
import { shell } from './shellData'
import { startTextOf } from '../utils/recordForm'
import { watch } from 'vue'

const NO_WORK_LABEL = 'none'
const RECORD_FORM = 'record' satisfies FormName

// What the event is of: `w-12` or `t-3` and the handle of the work or task, or
// none.
type RecordTarget = { readonly label: string; readonly owner?: EventOwner }

/**
 * What an event recorded now is of: the work or task of the page, elsewhere none. Undefined for one that is closed,
 * as nothing is recorded on it, and until its page has its data.
 */
export const recordTarget = computed((): RecordTarget | undefined => {
  if (place.value !== 'work') {
    return { label: NO_WORK_LABEL }
  }
  const work = workInView.value
  if (!work || work.isAt.at === 'end') {
    return undefined
  }
  return { label: work.name, owner: { kind: work.kind, handle: work.handle } }
})

// What the form is named by: the start of its drafts' names, and its write's
// and its refusal's.
const recordFormName = computed(() => {
  return `${RECORD_FORM}/${recordTarget.value?.label}`
})

/** The kinds of event the form records, each with its key. */
export const recordKinds = computed(() => {
  return recordKindsOf(shell.value?.eventFields ?? {})
})

/** The kind chosen for this work: the draft's, else the first. */
export const chosenKind = computed(() => {
  const kept = drafts[`${recordFormName.value}/kind`]
  return (
    recordKinds.value.find((one) => {
      return one.type === kept
    }) ?? recordKinds.value[0]
  )
})

/** The fields of the chosen kind, in the table's order. */
export const recordFields = computed((): RecordField[] => {
  return chosenKind.value ? recordFieldsOf(chosenKind.value.type, shell.value?.eventFields ?? {}) : []
})

function draftKeyOf(field: RecordField): string {
  return `${recordFormName.value}/${chosenKind.value?.type}/${field.name}`
}

/** What a field holds: what the owner typed, else what it starts with. */
export function fieldText(field: RecordField): string {
  return drafts[draftKeyOf(field)] ?? startTextOf(field)
}

/** Types into a field: a text that is what the field starts with is no draft. */
export function typeInto(field: RecordField, typed: string): void {
  if (typed === startTextOf(field)) {
    delete drafts[draftKeyOf(field)]
  } else {
    drafts[draftKeyOf(field)] = typed
  }
}

/** Chooses the kind of event to record: kept as a draft of the form. */
export function chooseKind(type: string): void {
  drafts[`${recordFormName.value}/kind`] = type
}

const fieldTexts = computed(() => {
  return Object.fromEntries(
    recordFields.value.map((field) => {
      return [field.name, fieldText(field)]
    })
  )
})

/** Whether a kind is chosen and every field it requires holds something. */
export const canSendRecord = computed(() => {
  return Boolean(chosenKind.value) && areRequiredFieldsFilled(recordFields.value, fieldTexts.value)
})

/** Why the form's last write did not go through, until it is dismissed. */
export const recordRefusal = computed(() => {
  return refusals[recordFormName.value]
})

/** Whether the form's own write is under way. */
export const isRecordWriteUnderWay = computed(() => {
  return isWriteUnderWay(recordFormName.value)
})

/** Dismisses why the form's last write did not go through. */
export function dismissRecordRefusal(): void {
  dismissRefusal(recordFormName.value)
}

// A refusal goes with its form: the words stay in the draft.
function dismissRecordRefusals(): void {
  for (const name of Object.keys(refusals)) {
    if (name.startsWith(`${RECORD_FORM}/`)) {
      delete refusals[name]
    }
  }
}

/** Opens the form on the work or task in view; for a closed one says why not; false before the data, or while a write is under way. */
export function openRecordForm(): boolean {
  const work = workInView.value
  if (work?.isAt.at === 'end') {
    return sayDeclined(`${work.name} is closed: a closed ${work.kind} takes no record.`)
  }
  if (!recordTarget.value || !shell.value || writeUnderWay.value) {
    return false
  }
  openFormName.value = RECORD_FORM
  return true
}

/** Closes the form, dismisses its refusals and gives the focus back to a list; the draft stays. */
export function closeRecordForm(): void {
  dismissRecordRefusals()
  openFormName.value = ''
  focusList()
}

/** Closes the form and drops everything typed in it for this work or task, whatever the kind. */
export function discardRecordForm(): void {
  for (const name of Object.keys(drafts)) {
    if (name.startsWith(`${recordFormName.value}/`)) {
      delete drafts[name]
    }
  }
  closeRecordForm()
}

/** Sends the event of the form; once the server wrote it the form closes and its words are dropped. */
export async function sendRecordForm(): Promise<void> {
  const on = recordTarget.value
  const chosen = chosenKind.value
  if (!on || !chosen || !canSendRecord.value) {
    return
  }
  const body = eventBody(chosen.type, { fields: recordFields.value, texts: fieldTexts.value }, on.owner)
  const keys = recordFields.value.map(draftKeyOf)
  const words = `${chosen.title.toLowerCase()}${on.owner ? ` on ${on.label}` : ''}`
  if (
    await sendWrite({ name: recordFormName.value, label: words, kind: 'record' }, { path: '/api/events', body })
  ) {
    for (const key of keys) {
      delete drafts[key]
    }
    closeRecordForm()
  }
}

// The form is of a work or a task, or of none: it ends when the owner goes to
// another, or it is closed.
watch(
  () => {
    return recordTarget.value?.label
  },
  () => {
    if (openFormName.value === RECORD_FORM) {
      dismissRecordRefusals()
      openFormName.value = ''
    }
  }
)
