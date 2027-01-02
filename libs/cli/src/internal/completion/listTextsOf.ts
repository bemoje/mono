import type { CompletionCandidate } from '../../types/CompletionCandidate'
import { STYLE_CODE } from '../help/STYLE_CODE'
import { truncateLine } from '../help/truncateLine'

// this is used for a terminal that does not say how wide it is
const DEFAULT_TERMINAL_WIDTH = 80

// a menu such as fzf draws a border, a pointer and a scrollbar in this room
const MENU_FRAME_WIDTH = 8

// a narrow terminal or a long term leaves at least this much
const MIN_DESCRIPTION_WIDTH = 20

// a longer term would leave the descriptions of the whole list little room
const MAX_TERM_COLUMN = 40

const SPACER = '  '

/**
 * Gives the text that a menu shows for each candidate: its term, and its description on the same line.
 *
 * The descriptions start in the same column. Each is cut where the line would be too long for the terminal.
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

// the longest term sets the column, but for a term without a description or one
// that is too long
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
