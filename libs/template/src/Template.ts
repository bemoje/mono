import type { Static } from '@sinclair/typebox'
import type { TObject } from '@sinclair/typebox'
import type { TSchema } from '@sinclair/typebox'
import type { TemplateOptions } from './types/TemplateOptions'
import type { TemplateStrategy } from './types/TemplateStrategy'
import { Type } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { assertValidSchema } from '@bemoje/tschema/assertValidSchema'

const PLACEHOLDER = /{{(\w+)}}/g
const PLACEHOLDER_NAME = /^\w+$/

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
   * Any option may be left out or given as `undefined`, also one that is `Type.Optional`: it gets its default, or
   * else the empty value of its type (`''`, `0`). A value is put in as text: a placeholder in it is not replaced.
   *
   * @throws {SchemaValidationError} When a value is not of its option's type, naming the option and what was expected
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
    const populated = stringTemplate.replaceAll(PLACEHOLDER, (_, key) => {
      // an option of a type such as `Type.Any` has no empty value of its own
      const text = options[key] === undefined ? '' : String(options[key])
      return this.strategy.escapeValue?.(text) ?? text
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
   * Validates that the placeholders of the template and the options of the schema match.
   *
   * @throws {Error} When an option has a name that no placeholder can have, a placeholder has no option, or an option
   * is not found in the template
   */
  protected assertValidTemplate() {
    assertEveryOptionCanBePlaceholder(this.optionsSchema)
    const string = this.strategy.templateToString(this.template)
    assertEveryPlaceholderHasOption(string, this.optionsSchema)
    const variables = Object.keys(this.optionsSchema.properties)
    for (const variable of variables) {
      if (!string.includes(`{{${variable}}}`)) {
        throw new Error(`Template does not include variable: ${variable}`)
      }
    }
  }
}

function assertEveryOptionCanBePlaceholder(schema: TObject) {
  const invalid = Object.keys(schema.properties).filter((name) => {
    return !PLACEHOLDER_NAME.test(name)
  })
  if (invalid.length) {
    const names = invalid.map((name) => {
      return JSON.stringify(name)
    })
    throw new Error(`Options with a name that is not only A-Z, a-z, 0-9 and _: ${names.join(', ')}`)
  }
}

function assertEveryPlaceholderHasOption(template: string, schema: TObject) {
  const unknown = Array.from(template.matchAll(PLACEHOLDER))
    .filter(([, name]) => {
      return !Object.hasOwn(schema.properties, name)
    })
    .map(([placeholder]) => {
      return placeholder
    })
  if (unknown.length) {
    throw new Error(`Template has placeholders with no option: ${[...new Set(unknown)].join(', ')}`)
  }
}

/** The data, with each option that is left out given its default or else the empty value of its type. */
function resolveOptions(schema: TObject, data: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const options = { ...data }
  for (const [key, property] of Object.entries(schema.properties)) {
    // own only: an option may have the name of a member of Object, such as `constructor`
    if (!Object.hasOwn(options, key) || options[key] === undefined) {
      // `Value.Cast` passes over the default of a type that takes undefined, such as `Type.Any`
      options[key] = Value.Cast(property, Value.Default(property, undefined))
    }
  }
  return options
}
