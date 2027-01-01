const CURSOR_HOME = '\x1b[H'

/**
 * Scrolls what is on the screen of a terminal up into its scrollback, erasing nothing, and puts the cursor on the top
 * row, for what is written next to start there. Nothing is written to what is no terminal.
 */
export function scrollScreenIntoScrollback(output: {
  isTTY?: boolean
  rows?: number
  write: (text: string) => unknown
}): void {
  const { isTTY, rows } = output
  if (!isTTY || !rows) {
    return
  }
  // As many as there are rows: also the line of the cursor leaves the screen,
  // which may have text on it
  output.write(`${'\n'.repeat(rows)}${CURSOR_HOME}`)
}
