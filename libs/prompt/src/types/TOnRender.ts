import type { PromptObject } from 'prompts'

/**
 * Callback for when the prompt is rendered. The function receives kleur as its first argument and this refers to the current prompt.
 */
export type TOnRender = (this: PromptObject, kleur: unknown) => void
