/** The form the owner has open over the page, and what it starts with: one at a time. */
import type { LawDraft } from '../../../src/laws/lawEdits'
import type { RowActs } from '../../../src/page/statusPage'
import { data } from './siteState'
import { shallowRef } from 'vue'

export type ShownForm =
  | { readonly name: 'event' }
  | { readonly name: 'open-piece' }
  | { readonly name: 'close-piece'; readonly work: string; readonly title: string }
  /** A new law, or a change of the law `number`; what the form starts with. */
  | { readonly name: 'law'; readonly number?: number; readonly draft: Partial<LawDraft> }
  | { readonly name: 'repeal'; readonly number: number; readonly why?: string }
  | { readonly name: 'situation' }

export const shownForm = shallowRef<ShownForm>()

export function showForm(form: ShownForm): void {
  shownForm.value = form
}

export function closeForm(): void {
  shownForm.value = undefined
}

/** The form that changes the law `number`, filled with the law as the book has it. */
export function lawFormOf(number: number, words?: string): ShownForm {
  const law = data.value?.book.laws.find((one) => {
    return one.number === number
  })
  const { number: _number, made: _made, repealed: _repealed, ...draft } = law ?? {}
  return { name: 'law', number, draft: { ...draft, ...(words ? { law: words } : {}) } }
}

/** The form that makes a proposal so: a new law with its words, a change of a law, or its repeal. */
export function formOfProposal(proposal: NonNullable<RowActs['proposal']>): ShownForm {
  if (proposal.change === 'new' || proposal.law === undefined) {
    return { name: 'law', draft: { law: proposal.text } }
  }
  return proposal.change === 'change'
    ? lawFormOf(proposal.law, proposal.text)
    : { name: 'repeal', number: proposal.law, why: proposal.text }
}
