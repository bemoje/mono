/** Whether to go on: yes with `yes` (-y), else the answer to a prompt. Without a terminal to ask in, an error. */
export async function confirmOrYes(message: string, { yes }: { yes: boolean | undefined }): Promise<boolean> {
  if (yes) {
    return true
  }
  if (!process.stdin.isTTY) {
    throw new Error('There is no terminal to ask in: give -y to go on without asking.')
  }
  // loaded only to ask: the config of a CLI is there at each start of it
  const { confirm, isCancel } = await import('@clack/prompts')
  const answer = await confirm({ message, initialValue: false })
  return !isCancel(answer) && answer
}
