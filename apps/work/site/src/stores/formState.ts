/** The form the owner has open over the page, and what it starts with: one at a time. */
import { shallowRef } from 'vue'

export type ShownForm =
  | { readonly name: 'event' }
  | { readonly name: 'open-piece' }
  | { readonly name: 'close-piece'; readonly work: string; readonly title: string }

export const shownForm = shallowRef<ShownForm>()

export function showForm(form: ShownForm): void {
  shownForm.value = form
}

export function closeForm(): void {
  shownForm.value = undefined
}
