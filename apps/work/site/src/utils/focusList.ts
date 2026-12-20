/** The id of the shell's listbox: the rows of the place. */
export const LIST_ROWS_ID = 'list-rows'

/** Gives the focus back to the list of the place, where the keys of the list work. */
export function focusList(): void {
  document.getElementById(LIST_ROWS_ID)?.focus({ preventScroll: true })
}

/** The id of the listbox of the pane's lists: the rows of the work or task in view. */
export const PANE_ROWS_ID = 'pane-rows'

/** Gives the focus to the pane's lists, where the keys of the list move their cursor. */
export function focusPaneRows(): void {
  document.getElementById(PANE_ROWS_ID)?.focus({ preventScroll: true })
}

/** Whether the list of the place holds the focus: the owner is moving through its rows. */
export function isListFocused(): boolean {
  return document.activeElement?.id === LIST_ROWS_ID
}

/** The id of a row's element for a name, for `aria-activedescendant` of the list. */
export function rowElementId(name: string): string {
  return `row-${encodeURIComponent(name)}`
}
