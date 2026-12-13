/** The keys of a row's line: Enter and Space open and close it, the arrows open, close and move to the next line. */
import type { SiteRow } from '../../../src/page/statusPage'
import { setOpen } from '../stores/viewState'

function moveFocus(line: HTMLElement, step: number): void {
  const lines = [...(line.closest('[data-list]')?.querySelectorAll<HTMLElement>('[data-line]') ?? [])]
  lines[lines.indexOf(line) + step]?.focus()
}

export function onRowKey(event: KeyboardEvent, row: SiteRow, isOpen: boolean): void {
  const line = event.currentTarget as HTMLElement
  if (event.target !== line) {
    return
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    setOpen(row, !isOpen)
  } else if (event.key === 'ArrowRight') {
    setOpen(row, true)
  } else if (event.key === 'ArrowLeft') {
    setOpen(row, false)
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    moveFocus(line, event.key === 'ArrowDown' ? 1 : -1)
  }
}
