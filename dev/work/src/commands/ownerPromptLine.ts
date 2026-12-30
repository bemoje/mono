type AskedQuestion = {
  readonly q: number
  /** No other question waited on the owner when it was asked. */
  readonly isFirstWaiting: boolean
  readonly isSiteRunning: boolean
}

/**
 * The line `yarn work event` prints to say how to prompt the owner of a question just recorded, when a prompt is due.
 * A site that does not run means the owner is away, so the question itself is asked in the chat.
 */
export function ownerPromptLine({ q, isFirstWaiting, isSiteRunning }: AskedQuestion): string | undefined {
  if (!isSiteRunning) {
    return `The site is not running, so the owner is away: ask them Q${q} itself now, in a choice prompt in the chat (its text; its options as the choices, the recommended first; and Wait), and record their answer: yarn work event settled --event Q${q} --how answered --answer "<their words>"`
  }
  return isFirstWaiting ? `Nothing else waits on the owner: prompt them now to confirm they saw Q${q}.` : undefined
}
