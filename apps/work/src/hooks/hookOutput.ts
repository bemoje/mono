import type { LawBook } from '../laws/lawBook'
import { isObject } from '@bemoje/is/isObject'
import { standingLawsMarkdown } from '../laws/lawsText'

/** The hooks of Claude Code whose output adds context to the model's. */
type ContextHookEventName = 'SessionStart' | 'UserPromptSubmit' | 'SubagentStart'

/** What a hook of Claude Code prints to add `text` to the model's context beside the event `hookEventName`. */
export function additionalContextOutput(hookEventName: ContextHookEventName, text: string): string {
  return `${JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext: text } })}\n`
}

/**
 * What a `PreToolUse` hook prints to run the tool call with `updatedInput` in place of its whole input, and to add
 * `text` to the model's context. Claude Code takes `updatedInput` only with a decision; the owner chose `allow`
 * (Q81, 2026-12-18) so that auto mode does not refuse a call a hook changed. It skips the prompt of the permission
 * mode and may skip auto mode's review of the brief; deny and ask rules still win.
 */
export function rewrittenInputOutput(updatedInput: Readonly<Record<string, unknown>>, text: string): string {
  const output = {
    hookEventName: 'PreToolUse',
    permissionDecision: 'allow',
    updatedInput,
    additionalContext: text,
  }
  return `${JSON.stringify({ hookSpecificOutput: output })}\n`
}

/** What a `PreToolUse` hook prints to refuse the tool call: Claude is given `reason`. */
export function denyOutput(reason: string): string {
  const output = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason }
  return `${JSON.stringify({ hookSpecificOutput: output })}\n`
}

/**
 * What the SubagentStart hook prints for the hook's input (parsed JSON): the JSON that adds the laws to the sub
 * agent's context, or nothing for one of Claude Code's own small agents (an empty or missing `agent_type`).
 */
export function agentStartedOutput(input: unknown, book: LawBook): string {
  const type = isObject(input) ? input.agent_type : undefined
  if (typeof type !== 'string' || !type) {
    return ''
  }
  const laws = `The laws of this repository (CLAUDE.md has the same; use one only as LAW-1 says):\n\n${standingLawsMarkdown(book)}`
  return additionalContextOutput('SubagentStart', laws)
}
