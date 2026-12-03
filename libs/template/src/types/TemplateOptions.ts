import type { Static } from '@sinclair/typebox'
import type { TObject } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import type { TemplateStrategy } from './TemplateStrategy'

/**
 * Options of a Template: its strategy, the schema of its options and the template itself.
 */
export interface TemplateOptions<TemplateSchema extends TSchema, OptionsSchema extends TObject> {
  readonly strategy: TemplateStrategy<TemplateSchema>
  readonly optionsSchema?: OptionsSchema
  readonly template: Static<TemplateSchema>
}
