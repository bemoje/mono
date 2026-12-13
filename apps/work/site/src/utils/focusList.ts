/** The id of the shell's listbox: the rows of the place. */
export const LIST_ROWS_ID = 'list-rows'

/** Gives the focus back to the list of the place, where the keys of the list work. */
export function focusList(): void {
  document.getElementById(LIST_ROWS_ID)?.focus({ preventScroll: true })
}
