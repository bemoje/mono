import readline from 'readline'

/**
 * Prompts the user to confirm in the terminal: resolves true for `y` or `Y`, false for any other answer.
 *
 * @throws {Error} When stdin ends before an answer, as with no terminal (`< /dev/null`): there is no one to ask.
 */
export async function confirmPrompt(message: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

  return new Promise((resolve, reject) => {
    rl.once('close', () => {
      reject(new Error(`No answer to "${message}": stdin ended.`))
    })
    rl.question(`${message} (y/n): `, (answer) => {
      resolve(answer.toLowerCase() === 'y')
      rl.close()
    })
  })
}
