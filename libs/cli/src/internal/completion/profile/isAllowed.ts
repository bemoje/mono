import readline from 'node:readline'

/**
 * Whether the profile may be changed. With `yes` it may, and without it the user is asked.
 *
 * @throws When there is no terminal to ask in.
 */
export async function isAllowed(question: string, { yes }: { yes?: boolean }): Promise<boolean> {
  if (yes) {
    return true
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Nothing is changed: there is no terminal to ask in. Do it without asking with --yes.')
  }
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    // a prompt that is closed without an answer, as by Ctrl+C, means no
    terminal.once('close', () => {
      resolve(false)
    })
    terminal.question(`${question} [y/N] `, (answer) => {
      resolve(/^y(es)?$/i.test(answer.trim()))
      terminal.close()
    })
  })
}
