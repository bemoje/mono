/**
 * Clears the screen of the terminal and its scrollback, and puts the cursor at the top, with escape sequences that the
 * terminals of every system understand. No process is started for it. Nothing is written when the output is not a
 * terminal (piped to a file or another program).
 */
export function clearTerminal(): void {
  if (process.stdout.isTTY) {
    process.stdout.write('\u001B[2J\u001B[3J\u001B[H')
  }
}
