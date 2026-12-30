import type { Static } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'

/**
 * Strategy interface for template processing operations.
 *
 * @template TemplateSchema - The schema type that defines the structure of templates,
 *                           must extend TSchema.
 */
export interface TemplateStrategy<TemplateSchema extends TSchema> {
  /**
   * The schema definition for templates handled by this strategy.
   */
  readonly templateSchema: TemplateSchema

  /**
   * Converts a template object to its string representation.
   */
  templateToString(template: Static<TemplateSchema>): string

  /**
   * Escapes the text of a value for its place in the string of the template, so that rendering reads it back as
   * that text. Left out, the text is put in as it is.
   */
  escapeValue?(value: string): string

  /**
   * Renders a populated template string back into a structured template object.
   */
  render(populated: string): Static<TemplateSchema>
}
