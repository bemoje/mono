/** What the owner is told when a law was saved and its note was not recorded; nothing when both were. */
export function savedWithoutNote(answer: unknown): string {
  const failed = (answer as { eventFailed?: unknown } | undefined)?.eventFailed
  return typeof failed === 'string' ? `The law book is saved, but its note was not recorded: ${failed}` : ''
}
