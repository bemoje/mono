import readline from 'readline'

/**
 * Prompt the user for input.
 */
export async function promptInput(
  question: string,
  /** What it gives is the answer. When that is an empty string, the user is asked again: print the error there. */
  callback?: (input: string) => string
): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  let answer = ''
  while (!answer) {
    answer = await new Promise((resolve) => {
      rl.question(question, (input: string) => {
        resolve(callback ? callback(input.trim()) : input.trim())
      })
    })
  }
  rl.close()
  return answer
}
