/** What a hook of Claude Code prints to add `text` to the model's context beside the event `hookEventName`. */
export function additionalContext(hookEventName: string, text: string): string {
  return `${JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext: text } })}\n`
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
