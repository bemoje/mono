import { confirm } from '@clack/prompts'
import { isCancel } from '@clack/prompts'

/** Whether to go on: yes with `yes` (-y), else the answer to a prompt. Without a terminal to ask in, an error. */
export async function confirmOrYes(message: string, { yes }: { yes: boolean | undefined }): Promise<boolean> {
  if (yes) {
    return true
  }
  if (!process.stdin.isTTY) {
    throw new Error('There is no terminal to ask in: give -y to go on without asking.')
  }
  const answer = await confirm({ message, initialValue: false })
  return !isCancel(answer) && answer
}
