/**
 * The form of the law book open in the pane: make a law, change one, repeal one, describe a situation. What the pane
 * shows is the form opened by a key, or else the law proposal the address names (a yes to a proposal leads there),
 * filled from it. A form's `key` names its draft in `drafts`, kept for the session.
 */
import type { LawFields } from '../utils/lawForm'
import type { LawProposal } from '../utils/lawRows'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteLaw } from '../../../src/server/siteFacts'
import type { SituationFields } from '../utils/lawForm'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { drafts } from './draftState'
import { emptyLawFields } from '../utils/lawForm'
import { emptySituation } from '../utils/lawForm'
import { fieldsOfLaw } from '../utils/lawForm'
import { nextLawNumber } from '../utils/lawRows'
import { openForm } from './placeState'
import { place } from './placeState'
import { proposalLawLabel } from '../utils/lawRows'
import { questionRowName } from '../utils/questionNames'
import { proposalsOf } from '../utils/lawRows'
import { receipts } from './writeState'
import { ref } from 'vue'
import { select } from './placeState'
import { selected } from './placeState'
import { sendWrite } from './writeState'
import type { WriteRequest } from './writeState'
import { shownRows } from './lawState'
import { site } from './siteData'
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
      readonly start: string
      readonly from?: string
    }
  | { readonly kind: 'situation'; readonly key: string; readonly start: SituationFields }

type LawFormKind = 'make' | 'change' | 'repeal' | 'situation'

const FORM_NAME_OF_KIND: Readonly<Record<LawFormKind, string>> = {
  make: 'law-make',
  change: 'law-change',
  repeal: 'law-repeal',
  situation: 'situation',
}
const FORM_NAMES = new Set(Object.values(FORM_NAME_OF_KIND))

/** The law a change or a repeal opened is of: not the selection, which the owner may move meanwhile. */
const lawNumberOfForm = ref<number>()
/** The name a situation form starts with, and the form it came from: the law form it is the situation of. */
const situationName = ref('')
let situationCameFromForm: string | undefined

const selectedProposal = computed(() => {
  return site.value
    ? proposalsOf(site.value).find((event) => {
        return questionRowName(event) === selected.value
      })
    : undefined
})

function lawOf(number: number | undefined): SiteLaw | undefined {
  return site.value?.laws.find((law) => {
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
    : { kind: 'repeal', key, number: law.number, start: event.text, from }
}

function formOpenedAs(name: string): LawPaneForm | undefined {
  const law = lawOf(lawNumberOfForm.value)
  if (name === FORM_NAME_OF_KIND.make) {
    const number = site.value ? nextLawNumber(site.value) : 0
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
    return { kind: 'repeal', key: `law/repeal/${law.number}`, number: law.number, start: '' }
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
  const opened = formOpenedAs(openForm.value)
  return (
    opened ??
    (selectedProposal.value && site.value ? formOfProposal(selectedProposal.value, site.value) : undefined)
  )
})

/** Opens a form in the pane: the law's own, or none for a new law or a situation. */
export function openLawForm(kind: LawFormKind, number?: number): void {
  lawNumberOfForm.value = number
  situationCameFromForm = undefined
  openForm.value = FORM_NAME_OF_KIND[kind]
}

/** Opens the situation form from the law form: closing it, or sending it, comes back. */
export function openSituationForm(name: string): void {
  situationCameFromForm = openForm.value
  situationName.value = name
  openForm.value = FORM_NAME_OF_KIND.situation
}

/** Closes the form; a situation form gives the pane back to the law form it came from. A proposal's form closes by selecting another row. */
export function closeLawForm(): void {
  if (openForm.value === FORM_NAME_OF_KIND.situation && situationCameFromForm !== undefined) {
    openForm.value = situationCameFromForm
    situationCameFromForm = undefined
    return
  }
  openForm.value = ''
  const row = shownRows.value.find((one) => {
    return one.name !== selected.value
  })
  if (selectedProposal.value && row) {
    select(row.name)
  }
}

const isLawFormOpen = computed(() => {
  return FORM_NAMES.has(openForm.value)
})

/** A write of the book: its form's draft key, the law it is of (`LAW-4`), and what its receipt says. */
type LawWrite = { readonly key: string; readonly label: string; readonly said: string }

/** Sends one write of the book. True once the server wrote it: the draft is dropped, and the pane's receipt is the law's. */
export async function sendLawWrite(write: LawWrite, request: WriteRequest): Promise<boolean> {
  const { key, label, said } = write
  const target = { name: key, label, kind: 'settle' } as const
  const written = await sendWrite(target, request, (at) => {
    return { at, pill: `saved ${clockTime(at)}`, said }
  })
  if (written) {
    delete drafts[key]
    if (label.startsWith('LAW-') && receipts[key]) {
      receipts[label] = receipts[key]
    }
    delete receipts[key]
  }
  return written
}

/** Shows a law in the pane, whose form was sent: the form closes, and the law is selected once the data holds it. */
export function showLaw(label: string): void {
  openForm.value = ''
  select(label)
}

function closeOpenLawForm(): void {
  if (isLawFormOpen.value) {
    openForm.value = ''
  }
}

/** A form is of the place: it ends when the owner leaves Laws. */
watch(place, closeOpenLawForm)

/** A form of a law is of the selection: it ends when the owner selects another row. The situation's goes on. */
watch(selected, (_, before) => {
  delete receipts[before]
  if (openForm.value !== FORM_NAME_OF_KIND.situation) {
    closeOpenLawForm()
  }
})
