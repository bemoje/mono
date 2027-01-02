import readline from 'node:readline'

/** Whether the profile may be changed: by `yes`, else by the user, who is asked. Throws without a terminal to ask in. */
export async function isAllowed(question: string, { yes }: { yes?: boolean }): Promise<boolean> {
  if (yes) {
    return true
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Nothing is changed: there is no terminal to ask in. Do it without asking with --yes.')
  }
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    // closed without an answer, as by Ctrl+C, is no
    terminal.once('close', () => {
      resolve(false)
    })
    terminal.question(`${question} [y/N] `, (answer) => {
      resolve(/^y(es)?$/i.test(answer.trim()))
      terminal.close()
    })
  })
}
