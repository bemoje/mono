import type { CompletionCandidate } from '../../types/CompletionCandidate'
import { STYLE_CODE } from '../help/STYLE_CODE'
import { truncateLine } from '../help/truncateLine'

// the width of a terminal that does not say its own
const DEFAULT_TERMINAL_WIDTH = 80

// what is not of a line of a menu, as fzf draws a border, a pointer and a
// scrollbar beside it
const MENU_FRAME_WIDTH = 8

// also in a narrow terminal, and after a long term
const MIN_DESCRIPTION_WIDTH = 20

// a longer term would leave the descriptions of the whole list little room
const MAX_TERM_COLUMN = 40

const SPACER = '  '

/**
 * What a menu shows for each candidate of one list: its term, and its description on one line, the descriptions lined up
 * and cut where the line would be too long for the terminal.
 */
export function listTextsOf(candidates: readonly CompletionCandidate[], terminalWidth: number): string[] {
  const lineWidth = (terminalWidth || DEFAULT_TERMINAL_WIDTH) - MENU_FRAME_WIDTH
  const column = termColumn(candidates)
  return candidates.map(({ text, term = text, description }) => {
    const plain = description.replaceAll(STYLE_CODE, '').replaceAll(/\s+/g, ' ').trim()
    if (!plain) {
      return term
    }
    const start = term.padEnd(column) + SPACER
    const room = Math.max(MIN_DESCRIPTION_WIDTH, lineWidth - start.length)
    return (
      start +
      truncateLine(plain, room, (cut) => {
        return cut.length
      })
    )
  })
}

// the width of the longest term that a description is lined up after
function termColumn(candidates: readonly CompletionCandidate[]): number {
  const widths = candidates
    .filter(({ description }) => {
      return description.trim()
    })
    .map(({ text, term = text }) => {
      return term.length
    })
  return Math.max(
    0,
    ...widths.filter((width) => {
      return width <= MAX_TERM_COLUMN
    })
  )
}
