/**
 * The form of the law book open in the pane: make a law, change one, repeal one, write a situation. What the pane
 * shows is the form opened by a key, or else the law proposal the address names (a yes to a proposal leads there),
 * filled from it. A form's `key` names its draft in `drafts`, kept for the session.
 */
import type { LawBook } from '../../../src/laws/lawBook'
import type { LawFields } from '../utils/lawForm'
import type { SavedBook } from '../../../src/server/apiRoutes'
import type { FormName } from './placeState'
import type { LawProposal } from '../utils/lawRows'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteLaw } from '../../../src/server/siteFacts'
import type { SituationFields } from '../utils/lawForm'
import { computed } from 'vue'
import { drafts } from './draftState'
import { dismissRefusal } from './writeState'
import { emptyLawFields } from '../utils/lawForm'
import { focusList } from '../utils/focusList'
import { emptySituation } from '../utils/lawForm'
import { fieldsOfLaw } from '../utils/lawForm'
import { nextLawNumber } from '../../../src/laws/lawBook'
import { openFormName } from './placeState'
import { place } from './placeState'
import { proposalLawLabel } from '../utils/lawRows'
import { questionRowName } from '../utils/questionNames'
import { proposalsOf } from '../utils/lawRows'
import { receipts } from './writeState'
import { ref } from 'vue'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { sendWrite } from './writeState'
import type { WriteRequest } from './writeState'
import { showRow } from './lawState'
import { shownRows } from './lawState'
import { siteFacts } from './siteData'
import { watch } from 'vue'

/** What the pane shows of the book instead of a law: a form, with the draft it keeps and what it starts with. */
export type LawPaneForm =
  | {
      readonly kind: 'law'
      readonly key: string
      readonly number?: number
      readonly label: string
      readonly start: LawFields
      readonly from?: string
    }
  | {
      readonly kind: 'repeal'
      readonly key: string
      readonly number: number
      readonly label: string
      readonly start: string
      readonly from?: string
    }
  | { readonly kind: 'situation'; readonly key: string; readonly start: SituationFields }

type LawFormKind = 'make' | 'change' | 'repeal' | 'situation'

const FORM_NAME_OF_KIND: Readonly<Record<LawFormKind, FormName>> = {
  make: 'law-make',
  change: 'law-change',
  repeal: 'law-repeal',
  situation: 'situation',
}
const FORM_NAMES: ReadonlySet<FormName | ''> = new Set(Object.values(FORM_NAME_OF_KIND))

/** The law a change or a repeal opened is of: not the selection, which the owner may move meanwhile. */
const lawNumberOfForm = ref<number>()
/** The name a situation form starts with. */
const situationName = ref('')
/** The law form a situation form came from: it shows again when the situation form closes. */
let situationCameFromForm: FormName | '' | undefined

const selectedProposal = computed(() => {
  return siteFacts.value
    ? proposalsOf(siteFacts.value).find((event) => {
        return questionRowName(event) === selectedName.value
      })
    : undefined
})

function lawOf(number: number | undefined): SiteLaw | undefined {
  return siteFacts.value?.laws.find((law) => {
    return law.number === number
  })
}

function formOfProposal(event: LawProposal, facts: SiteFacts): LawPaneForm {
  const from = questionRowName(event)
  const law = lawOf(event.law)
  if (event.change === 'new' || !law) {
    return {
      kind: 'law',
      key: `law/new/${from}`,
      label: proposalLawLabel(event, facts),
      start: { ...emptyLawFields(), law: event.text },
      from,
    }
  }
  const key = `law/${event.change}/${law.number}/${from}`
  return event.change === 'change'
    ? {
        kind: 'law',
        key,
        number: law.number,
        label: `LAW-${law.number}`,
        start: fieldsOfLaw(law, event.text),
        from,
      }
    : { kind: 'repeal', key, number: law.number, label: `LAW-${law.number}`, start: event.text, from }
}

function formOpenedAs(name: FormName | ''): LawPaneForm | undefined {
  const law = lawOf(lawNumberOfForm.value)
  if (name === FORM_NAME_OF_KIND.make) {
    const number = siteFacts.value ? nextLawNumber(siteFacts.value.laws) : 0
    return { kind: 'law', key: 'law/new', label: `LAW-${number}`, start: emptyLawFields() }
  }
  if (name === FORM_NAME_OF_KIND.change && law) {
    return {
      kind: 'law',
      key: `law/change/${law.number}`,
      number: law.number,
      label: `LAW-${law.number}`,
      start: fieldsOfLaw(law),
    }
  }
  if (name === FORM_NAME_OF_KIND.repeal && law) {
    return {
      kind: 'repeal',
      key: `law/repeal/${law.number}`,
      number: law.number,
      label: `LAW-${law.number}`,
      start: '',
    }
  }
  return name === FORM_NAME_OF_KIND.situation
    ? { kind: 'situation', key: 'law/situation', start: emptySituation(situationName.value) }
    : undefined
}

/** The form the pane shows: the one opened, else the proposal the address names; none shows the law. */
export const paneForm = computed((): LawPaneForm | undefined => {
  if (place.value !== 'laws') {
    return undefined
  }
  const opened = formOpenedAs(openFormName.value)
  return (
    opened ??
    (selectedProposal.value && siteFacts.value
      ? formOfProposal(selectedProposal.value, siteFacts.value)
      : undefined)
  )
})

/** Opens a form in the pane: the law's own, or none for a new law or a situation. */
export function openLawForm(kind: LawFormKind, number?: number): void {
  lawNumberOfForm.value = number
  situationCameFromForm = undefined
  openFormName.value = FORM_NAME_OF_KIND[kind]
}

/** Opens the situation form from the law form: closing it, or sending it, comes back. */
export function openSituationForm(name: string): void {
  situationCameFromForm = openFormName.value
  situationName.value = name
  openFormName.value = FORM_NAME_OF_KIND.situation
}

/**
 * Closes the form and gives the focus back to the list; a situation form gives the pane back to the law form it came
 * from. A proposal's form closes by selecting another row.
 */
export function closeLawForm(): void {
  focusList()
  if (openFormName.value === FORM_NAME_OF_KIND.situation && situationCameFromForm !== undefined) {
    openFormName.value = situationCameFromForm
    situationCameFromForm = undefined
    return
  }
  openFormName.value = ''
  const row = shownRows.value.find((one) => {
    return one.name !== selectedName.value
  })
  if (selectedProposal.value && row) {
    selectName(row.name)
  }
}

/** Drops the draft of the form by `key` and its refusal, and closes it. */
export function discardLawForm(key: string): void {
  delete drafts[key]
  dismissRefusal(key)
  closeLawForm()
}

const isLawFormOpen = computed(() => {
  return FORM_NAMES.has(openFormName.value)
})

/** A write of the book: its form's draft key, and what it is of (`LAW-4`, a situation's name). */
type LawWrite = { readonly key: string; readonly label: string }

/** Sends one write of the book, and once the server wrote it drops the draft: the book as the server saved it. */
export async function sendLawWrite(write: LawWrite, request: WriteRequest): Promise<LawBook | undefined> {
  const { key, label } = write
  const written = await sendWrite({ name: key, label, kind: 'settle' }, request)
  if (!written) {
    return undefined
  }
  delete drafts[key]
  // The cast holds because every route of the law book answers the book it saved
  return (written.answer as SavedBook).book
}

/**
 * Closes the form that was sent, keeps what it `said` as the law's receipt, gives the focus back to the list, and
 * selects the law once the data shows what was written: a law just made comes with the next refresh, a repealed one
 * under the chip Repealed.
 */
export function closeFormAndShowLaw(
  label: string,
  said: string,
  isWritten: (law: SiteLaw) => boolean = isAnyLaw
): void {
  receipts[label] = said
  openFormName.value = ''
  focusList()
  if (showOnceWritten(label, isWritten)) {
    return
  }
  const stop = watch(siteFacts, () => {
    if (place.value !== 'laws' || showOnceWritten(label, isWritten)) {
      stop()
    }
  })
}

function isAnyLaw(): boolean {
  return true
}

/** Shows the law when the data holds it as written: then true. */
function showOnceWritten(label: string, isWritten: (law: SiteLaw) => boolean): boolean {
  const law = siteFacts.value?.laws.find((one) => {
    return `LAW-${one.number}` === label
  })
  if (!law || !isWritten(law)) {
    return false
  }
  showRow(label)
  return true
}

function dropOpenLawForm(): void {
  if (isLawFormOpen.value) {
    openFormName.value = ''
  }
}

/** A form is of the place: it ends when the owner leaves Laws. */
watch(place, dropOpenLawForm)

/** A form of a law is of the selection: it ends when the owner selects another row. The situation's goes on. */
watch(selectedName, () => {
  if (openFormName.value !== FORM_NAME_OF_KIND.situation) {
    dropOpenLawForm()
  }
})
