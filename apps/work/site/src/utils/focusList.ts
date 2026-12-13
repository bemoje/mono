/** Gives the focus back to the list of the place, where the keys of the list work. */
export function focusList(): void {
  document.querySelector<HTMLElement>('[role="listbox"]')?.focus({ preventScroll: true })
}
