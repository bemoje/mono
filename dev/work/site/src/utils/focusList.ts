/** The id of the shell's listbox: the rows of the place. */
export const LIST_ROWS_ID = 'list-rows'

/** Gives the focus back to the list of the place, where the keys of the list work. */
export function focusList(): void {
  document.getElementById(LIST_ROWS_ID)?.focus({ preventScroll: true })
}

/**
 * Whether a question, or a thing to settle, holds the focus: the keys are then its own, not those of a form open on
 * the same page.
 */
export function isThingFocused(): boolean {
  return Boolean(document.activeElement?.closest('.qcard, .settle'))
}

/** Whether the list of the place holds the focus: the owner is moving through its rows. */
export function isListFocused(): boolean {
  return document.activeElement?.id === LIST_ROWS_ID
}

/** The id of a row's element for a name, for `aria-activedescendant` of the list. */
export function rowElementId(name: string): string {
  return `row-${encodeURIComponent(name)}`
}
