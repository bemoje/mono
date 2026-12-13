/**
 * The form that records an event, in the pane: on the piece in view, or on none. What is typed is a draft of the
 * form of that piece and kind, kept for the session; only Ctrl Enter sends it, through `writeState` like every write.
 */
import type { RecordField } from '../utils/recordForm'
import { computed } from 'vue'
import { drafts } from './placeState'
import { eventBody } from '../utils/recordForm'
import { fieldsOf } from '../utils/recordForm'
import { focusList } from '../utils/focusList'
import { isComplete } from '../utils/recordForm'
import { kindsOf } from '../utils/recordForm'
import { openForm } from './placeState'
import { piece } from './piecePageState'
import { place } from './placeState'
import { refusals } from './writeState'
import { send } from './writeState'
import { sending } from './writeState'
import { site } from './workData'
import { startOf } from '../utils/recordForm'
import { watch } from 'vue'

const NO_PIECE = 'none'
const FORM = 'record'

/** What the event is of: `w-12` and the piece's handle, or none. */
type RecordOn = { readonly label: string; readonly handle?: string }

/** The piece in view, when it is open, else none; undefined on a piece's page that is closed or that the data lacks. */
export const recordOn = computed((): RecordOn | undefined => {
  if (!place.value.startsWith('w-')) {
    return { label: NO_PIECE }
  }
  const open = piece.value && !piece.value.closed ? piece.value : undefined
  return open ? { label: `w-${open.number}`, handle: open.handle } : undefined
})

/** What the form is named by: the start of its drafts' names, and its write's and its refusal's. */
export const formName = computed(() => {
  return `${FORM}/${recordOn.value?.label}`
})

export const kinds = computed(() => {
  return kindsOf(site.value?.eventFields ?? {})
})

/** The kind chosen for this piece: the draft's, else the first. */
export const kind = computed(() => {
  const kept = drafts[`${formName.value}/kind`]
  return (
    kinds.value.find((one) => {
      return one.type === kept
    }) ?? kinds.value[0]
  )
})

export const fields = computed((): RecordField[] => {
  return kind.value ? fieldsOf(kind.value.type, site.value?.eventFields ?? {}) : []
})

function draftKey(field: RecordField): string {
  return `${formName.value}/${kind.value?.type}/${field.name}`
}

/** What a field holds: what the owner typed, else what it starts with. */
export function textOf(field: RecordField): string {
  return drafts[draftKey(field)] ?? startOf(kind.value?.type ?? '', field, site.value?.order)
}

/** Types into a field: a text that is what the field starts with is no draft. */
export function typeInto(field: RecordField, typed: string): void {
  if (typed === startOf(kind.value?.type ?? '', field, site.value?.order)) {
    delete drafts[draftKey(field)]
  } else {
    drafts[draftKey(field)] = typed
  }
}

export function chooseKind(type: string): void {
  drafts[`${formName.value}/kind`] = type
}

/** Whether a field starts with something the owner did not type: the order starts with Up next. */
export const startsFilled = computed(() => {
  return fields.value.some((field) => {
    return field.values.length === 0 && startOf(kind.value?.type ?? '', field, site.value?.order) !== ''
  })
})

const texts = computed(() => {
  return Object.fromEntries(
    fields.value.map((field) => {
      return [field.name, textOf(field)]
    })
  )
})

export const canSend = computed(() => {
  return Boolean(kind.value) && isComplete(fields.value, texts.value)
})

export const refusal = computed(() => {
  return refusals[formName.value]
})

export const isBusy = computed(() => {
  return sending.value?.name === formName.value
})

/** A refusal goes with its form: the words stay in the draft. */
function forgetRefusals(): void {
  for (const name of Object.keys(refusals)) {
    if (name.startsWith(`${FORM}/`)) {
      delete refusals[name]
    }
  }
}

/** Opens the form on the piece in view; false when that piece is closed or the data lacks it, or a write is under way. */
export function openRecord(): boolean {
  if (!recordOn.value || !site.value || sending.value) {
    return false
  }
  openForm.value = FORM
  return true
}

/** Closes the form and keeps the draft. */
export function closeRecord(): void {
  forgetRefusals()
  openForm.value = ''
  focusList()
}

/** Closes the form and drops everything typed in it for this piece, whatever the kind. */
export function discardRecord(): void {
  for (const name of Object.keys(drafts)) {
    if (name.startsWith(`${formName.value}/`)) {
      delete drafts[name]
    }
  }
  closeRecord()
}

/** Sends the event of the form; once the server wrote it the form closes and its words are dropped. */
export async function submit(): Promise<void> {
  const on = recordOn.value
  const chosen = kind.value
  if (!on || !chosen || !canSend.value) {
    return
  }
  const body = eventBody(chosen.type, fields.value, texts.value, on.handle)
  const keys = fields.value.map(draftKey)
  const words = `${chosen.title.toLowerCase()}${on.handle ? ` on ${on.label}` : ''}`
  if (await send({ name: formName.value, label: words, doing: 'record' }, '/api/events', body)) {
    for (const key of keys) {
      delete drafts[key]
    }
    closeRecord()
  }
}

/** The form is of a piece, or of none: it ends when the owner goes to another piece, or the piece is closed. */
watch(
  () => {
    return recordOn.value?.label
  },
  () => {
    if (openForm.value === FORM) {
      forgetRefusals()
      openForm.value = ''
    }
  }
)
