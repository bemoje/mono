/**
 * Asks the user whether to go on, and gives the answer. With `yes`, it does not ask and the answer is yes.
 *
 * @throws When there is no terminal to ask in.
 */
export async function confirmOrYes(message: string, { yes }: { yes: boolean | undefined }): Promise<boolean> {
  if (yes) {
    return true
  }
  if (!process.stdin.isTTY) {
    throw new Error('There is no terminal to ask in: give -y to go on without asking.')
  }
  // imported here because each start of an app loads this file, and only this
  // line needs the prompts
  const { confirm, isCancel } = await import('@clack/prompts')
  const answer = await confirm({ message, initialValue: false })
  return !isCancel(answer) && answer
}
