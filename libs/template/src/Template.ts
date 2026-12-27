import type { Static } from '@sinclair/typebox'
import type { TObject } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import type { TemplateOptions } from './types/TemplateOptions'
import type { TemplateStrategy } from './types/TemplateStrategy'
import { Type } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { assertValidSchema } from '@bemoje/tschema/assertValidSchema'

/**
 * A generic template engine that supports variable substitution using the Strategy pattern.
 * Validates templates and options against TypeBox schemas and renders templates with provided data.
 *
 * Supports mustache-style `{{variable}}` syntax for variable substitution.
 *
 * @example
 * ```typescript
 * const strategy = new StringTemplateStrategy()
 * const optionsSchema = Type.Object({
 *   name: Type.String({ default: 'World' }),
 *   greeting: Type.String({ default: 'Hello' })
 * })
 *
 * const template = new Template({
 *   strategy,
 *   optionsSchema,
 *   template: "{{greeting}} {{name}}!"
 * })
 *
 * const result = template.render({ name: 'TypeScript' })
 * // Returns: "Hello TypeScript!"
 * ```
 */
export class Template<TemplateSchema extends TSchema, OptionsSchema extends TObject> {
  protected readonly strategy: TemplateStrategy<TemplateSchema>
  protected readonly optionsSchema: OptionsSchema
  protected readonly template: Static<TemplateSchema>

  constructor(options: TemplateOptions<TemplateSchema, OptionsSchema>) {
    this.strategy = options.strategy
    this.optionsSchema = options.optionsSchema ?? (Type.Object({}) as OptionsSchema)
    this.template = options.template
    this.assertValidTemplate()
  }

  /**
   * Returns a copy of the strategy's template schema, with the template as its default value.
   */
  createSchema(): TemplateSchema {
    // a copy: the strategy, and so its schema, may be shared by several templates
    return { ...this.strategy.templateSchema, default: this.template }
  }

  /**
   * Renders the template with the provided data, returning the result in the template schema format.
   *
   * Variables in the template using `{{variableName}}` syntax are replaced with corresponding
   * values from the data object. Data is validated against the options schema before rendering.
   * Any option may be left out, also one that is `Type.Optional`: it gets its default, or else the empty value of
   * its type (`''`, `0`).
   *
   * @example
   * ```typescript
   * const result = template.render({ name: 'John', age: 30 })
   * ```
   */
  render(data: Partial<Static<OptionsSchema>> = {}): Static<TemplateSchema> {
    const stringTemplate = this.strategy.templateToString(this.template)
    const options = resolveOptions(this.optionsSchema, data)
    assertValidSchema(this.optionsSchema, options, 'Invalid options')
    const populated = stringTemplate.replaceAll(/{{(\w+)}}/g, (_, key) => {
      // an option of a type such as `Type.Any` has no empty value of its own
      const isEmpty = options[key] === undefined && Object.hasOwn(this.optionsSchema.properties, key)
      return isEmpty ? '' : String(options[key])
    })
    return this.strategy.render(populated)
  }

  /**
   * Renders the template and returns the result as a string representation.
   * Convenience method that combines `render()` and `templateToString()`.
   */
  renderString(data: Partial<Static<OptionsSchema>> = {}): string {
    return this.strategy.templateToString(this.render(data))
  }

  /**
   * Validates that the template contains all variables defined in the options schema.
   *
   * @throws {Error} When a variable defined in the options schema is not found in the template
   */
  protected assertValidTemplate() {
    const string = this.strategy.templateToString(this.template)
    const variables = Object.keys(this.optionsSchema.properties)
    for (const variable of variables) {
      if (!string.includes(`{{${variable}}}`)) {
        throw new Error(`Template does not include variable: ${variable}`)
      }
    }
  }
}

function resolveOptions(schema: TObject, data: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const options = { ...data }
  for (const [key, property] of Object.entries(schema.properties)) {
    if (options[key] === undefined) {
      // `Value.Cast` passes over the default of a type that takes undefined, such as `Type.Any`
      options[key] = Value.Default(property, undefined)
    }
  }
  // as `Type.Required`, since `Value.Cast` leaves an optional option out
  return Value.Cast(Type.Required(schema), options)
}
