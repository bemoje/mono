import { JsonFileTemplateStrategy } from '../src/JsonFileTemplateStrategy'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { StringTemplateStrategy } from '../src/StringTemplateStrategy'
import { Template } from '../src/Template'
import { TextFileTemplateStrategy } from '../src/TextFileTemplateStrategy'
import type { TSchema } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(Template.name, () => {
  it('examples', () => {
    expect(() => {
      // Basic string template
      const stringStrategy = new StringTemplateStrategy()
      const stringOptionsSchema = Type.Object({
        name: Type.String({ default: 'World' }),
        greeting: Type.String({ default: 'Hello' }),
      })

      const stringTemplate = new Template({
        strategy: stringStrategy,
        optionsSchema: stringOptionsSchema,
        template: '{{greeting}} {{name}}!',
      })

      const result = stringTemplate.render({ name: 'TypeScript', greeting: 'Hi' })
      assert.deepStrictEqual(result, 'Hi TypeScript!')

      // JSON template
      const jsonStrategy = new JsonFileTemplateStrategy(
        Type.Object({ name: Type.String(), version: Type.String() })
      )
      const jsonOptionsSchema = Type.Object({
        packageName: Type.String(),
        version: Type.String({ default: '1.0.0' }),
      })

      const jsonTemplate = new Template({
        strategy: jsonStrategy,
        optionsSchema: jsonOptionsSchema,
        template: { name: '{{packageName}}', version: '{{version}}' },
      })

      const jsonResult = jsonTemplate.render({ packageName: 'my-package', version: '2.0.0' })
      assert.deepStrictEqual(jsonResult, { name: 'my-package', version: '2.0.0' })

      // Text file template
      const textStrategy = new TextFileTemplateStrategy()
      const textOptionsSchema = Type.Object({
        className: Type.String(),
        author: Type.String({ default: 'Developer' }),
      })

      const textTemplate = new Template({
        strategy: textStrategy,
        optionsSchema: textOptionsSchema,
        template: ['export class {{className}} {', '  // by {{author}}', '}'],
      })

      const textResult = textTemplate.render({ className: 'MyClass', author: 'Dev' })
      assert.deepStrictEqual(textResult, ['export class MyClass {', '  // by Dev', '}'])
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should initialize with required options', () => {
      const strategy = new StringTemplateStrategy()
      const template = new Template({ strategy, template: 'Hello!' })

      expect(template).toBeInstanceOf(Template)
    })

    it('should use default empty schema when optionsSchema not provided', () => {
      const strategy = new StringTemplateStrategy()
      const template = new Template({ strategy, template: 'Hello World!' })

      const result = template.render()
      expect(result).toBe('Hello World!')
    })

    it('should validate template contains all schema variables', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String(), age: Type.Number() })

      expect(() => {
        new Template({
          strategy,
          optionsSchema,
          template: 'Hello {{name}}!', // Missing {{age}}
        })
      }).toThrow('Template does not include variable: age')
    })

    it('should throw for placeholders with no option, naming each once', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String() })
      const template = '{{name}} {{missing}} {{missing}} {{constructor}}'

      expect(() => {
        new Template({ strategy, optionsSchema, template })
      }).toThrow(new Error('Template has placeholders with no option: {{missing}}, {{constructor}}'))
    })

    it('should throw for a placeholder when there is no options schema', () => {
      const strategy = new StringTemplateStrategy()

      expect(() => {
        new Template({ strategy, template: 'Hello {{name}}!' })
      }).toThrow('Template has placeholders with no option: {{name}}')
    })

    it('should find the placeholders in what each strategy makes of its template', () => {
      expect(() => {
        new Template({ strategy: new JsonFileTemplateStrategy(), template: { '{{key}}': ['{{value}}'] } })
      }).toThrow('Template has placeholders with no option: {{key}}, {{value}}')
      expect(() => {
        new Template({ strategy: new TextFileTemplateStrategy(), template: ['a', '{{line}}'] })
      }).toThrow('Template has placeholders with no option: {{line}}')
    })

    it('should throw for options with a name that no placeholder can have, naming each', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ 'a-b': Type.String(), 'name_1': Type.String(), '': Type.String() })

      expect(() => {
        new Template({ strategy, optionsSchema, template: '{{a-b}} {{name_1}} {{}}' })
      }).toThrow(new Error('Options with a name that is not only A-Z, a-z, 0-9 and _: "a-b", ""'))
    })

    it('should take braces that are not a placeholder as text', () => {
      const strategy = new StringTemplateStrategy()
      const text = '{{ name }} {{a.b}} {{a-b}} {{}} {name} {{name}'

      expect(new Template({ strategy, template: text }).render()).toBe(text)
    })
  })

  describe(Template.prototype.render.name, () => {
    it('should render template with provided data', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String(), title: Type.String({ default: 'Mr.' }) })

      const template = new Template({ strategy, optionsSchema, template: '{{title}} {{name}}' })

      const result = template.render({ name: 'Smith', title: 'Dr.' })
      expect(result).toBe('Dr. Smith')
    })

    it('should use default values from schema', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({
        greeting: Type.String({ default: 'Hello' }),
        name: Type.String({ default: 'World' }),
      })

      const template = new Template({ strategy, optionsSchema, template: '{{greeting}} {{name}}!' })

      const result = template.render()
      expect(result).toBe('Hello World!')
    })

    it('should handle multiple variable substitutions', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ first: Type.String(), second: Type.String(), third: Type.String() })

      const template = new Template({ strategy, optionsSchema, template: '{{first}}-{{second}}-{{third}}' })

      const result = template.render({ first: 'A', second: 'B', third: 'C' })
      expect(result).toBe('A-B-C')
    })

    it('should handle missing properties gracefully', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String(), title: Type.String({ default: 'Mr.' }) })

      const template = new Template({ strategy, optionsSchema, template: '{{title}} {{name}}' })

      // When property is missing, it gets converted to empty string
      const result = template.render({ title: 'Dr.' })
      expect(result).toBe('Dr. ')
    })

    it('should take any part of the options, each of its own type', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String(), count: Type.Number({ default: 1 }) })

      const template = new Template({ strategy, optionsSchema, template: '{{name}}: {{count}}' })

      expect(template.render({ name: 'a' })).toBe('a: 1')
      expectTypeOf(template.render).parameter(0).toEqualTypeOf<{ name?: string; count?: number } | undefined>()
    })
  })

  describe('values are text', () => {
    const optionsSchema = Type.Object({ a: Type.String(), b: Type.String() })
    const data = { a: '{{b}} $& "\\', b: '{{a}}' }

    it('should put a value in as it is, and not replace a placeholder in it', () => {
      const string = new Template({
        strategy: new StringTemplateStrategy(),
        optionsSchema,
        template: '{{a}}, {{b}}',
      })
      const text = new Template({
        strategy: new TextFileTemplateStrategy(),
        optionsSchema,
        template: ['{{a}}', '{{b}}'],
      })
      const json = new Template({
        strategy: new JsonFileTemplateStrategy(),
        optionsSchema,
        template: { '{{a}}': '{{a}}, {{b}}' },
      })

      expect(string.render(data)).toBe('{{b}} $& "\\, {{a}}')
      expect(string.renderString(data)).toBe('{{b}} $& "\\, {{a}}')
      expect(text.render(data)).toEqual(['{{b}} $& "\\', '{{a}}'])
      expect(json.render(data)).toEqual({ '{{b}} $& "\\': '{{b}} $& "\\, {{a}}' })
      expect(JSON.parse(json.renderString(data))).toEqual(json.render(data))
    })
  })

  describe('values in a JSON template', () => {
    const renderJson = (template: Record<string, unknown>, value: unknown) => {
      const strategy = new JsonFileTemplateStrategy()
      const optionsSchema = Type.Object({ value: Type.Any() })
      return new Template({ strategy, optionsSchema, template }).render({ value })
    }

    it.each([
      'say "hi"',
      'x","admin":true,"y":"',
      'x":1,"admin',
      'C:\\new\\table\\',
      '\\"',
      'a\r\n\t\0\u2028b',
      '\\u0041',
      '\ud83d',
      '{"a":[1]}',
      '__proto__',
      '',
    ])('should render the exact string in every place: %j', (value) => {
      const template = {
        'whole': '{{value}}',
        'part': '<{{value}}>',
        'nested': { list: ['{{value}}'] },
        '<{{value}}>': 1,
      }

      const entries = Object.entries(renderJson(template, value))

      expect(entries).toEqual([
        ['whole', value],
        ['part', `<${value}>`],
        ['nested', { list: [value] }],
        [`<${value}>`, 1],
      ])
    })

    it('should render a value that is not a string as its text', () => {
      const texts = [5, true, null, { a: 1 }, ['a', '"b"']].map((value) => {
        return renderJson({ x: '{{value}}' }, value)
      })

      expect(texts).toEqual([{ x: '5' }, { x: 'true' }, { x: 'null' }, { x: '[object Object]' }, { x: 'a,"b"' }])
    })

    it('should throw for a value that renders a key that is there', () => {
      const message = 'Rendered JSON has the same key twice in one object: "admin"'

      expect(() => {
        renderJson({ 'admin': false, '{{value}}': true }, 'admin')
      }).toThrow(message)
      expect(renderJson({ admin: false, nested: { '{{value}}': true } }, 'admin')).toEqual({
        admin: false,
        nested: { admin: true },
      })
    })
  })

  describe('options that are left out', () => {
    const renderOption = (option: TSchema, data?: { value?: unknown }) => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ value: option })
      return new Template({ strategy, optionsSchema, template: '[{{value}}]' }).render(data)
    }
    const world = { default: 'World' }

    it('should render the default of an optional option', () => {
      expect(renderOption(Type.Optional(Type.String(world)))).toBe('[World]')
      expect(renderOption(Type.Optional(Type.Number({ default: 5 })))).toBe('[5]')
      expect(renderOption(Type.Optional(Type.Array(Type.String(), { default: ['a', 'b'] })))).toBe('[a,b]')
      expect(renderOption(Type.Optional(Type.Object({}, { default: {} })))).toBe('[[object Object]]')
    })

    it('should render the empty value of the type of an optional option without a default', () => {
      expect(renderOption(Type.Optional(Type.String()))).toBe('[]')
      expect(renderOption(Type.Optional(Type.Number()))).toBe('[0]')
      expect(renderOption(Type.Optional(Type.Boolean()))).toBe('[false]')
      expect(renderOption(Type.Optional(Type.Array(Type.String())))).toBe('[]')
      expect(renderOption(Type.Optional(Type.Object({ a: Type.String() })))).toBe('[[object Object]]')
    })

    it('should treat an option given as undefined as left out', () => {
      const data = { value: undefined }
      expect(renderOption(Type.Optional(Type.String(world)), data)).toBe('[World]')
      expect(renderOption(Type.Optional(Type.String()), data)).toBe('[]')
      expect(renderOption(Type.String(world), data)).toBe('[World]')
      expect(data).toEqual({ value: undefined })
    })

    it('should render the default of a type that takes undefined', () => {
      expect(renderOption(Type.Any(world))).toBe('[World]')
      expect(renderOption(Type.Optional(Type.Unknown(world)))).toBe('[World]')
      expect(renderOption(Type.Union([Type.String(), Type.Undefined()], world))).toBe('[World]')
    })

    it('should render nothing for a type that takes undefined and has no default', () => {
      expect(renderOption(Type.Any())).toBe('[]')
      expect(renderOption(Type.Optional(Type.Unknown()), { value: undefined })).toBe('[]')
    })

    it('should render an option that is given, as it is given', () => {
      expect(renderOption(Type.Optional(Type.String(world)), { value: '' })).toBe('[]')
      expect(renderOption(Type.Any(world), { value: null })).toBe('[null]')
      expect(renderOption(Type.Any(), { value: new URL('https://example.com') })).toBe('[https://example.com/]')
    })
  })

  describe('options of the wrong type', () => {
    const renderValue = (option: TSchema, value: unknown) => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ value: option })
      return () => {
        return new Template({ strategy, optionsSchema, template: '[{{value}}]' }).render({ value })
      }
    }

    it('should throw, naming the option and what was expected', () => {
      expect(renderValue(Type.String(), 5)).toThrow(SchemaValidationError)
      expect(renderValue(Type.String(), 5)).toThrow('value: Expected string, got 5')
      expect(renderValue(Type.Number(), '80')).toThrow('value: Expected number, got "80"')
      expect(renderValue(Type.Optional(Type.Boolean()), 'yes')).toThrow('value: Expected boolean, got "yes"')
    })

    it('should throw instead of rendering the default', () => {
      expect(renderValue(Type.String({ default: 'World' }), 5)).toThrow('value: Expected string, got 5')
      expect(renderValue(Type.String({ default: 'World' }), null)).toThrow('value: Expected string, got null')
    })

    it('should throw for a part of an option that is of the wrong type or not there', () => {
      const option = Type.Object({ a: Type.String() })

      expect(renderValue(option, { a: 1 })).toThrow('value/a: Expected string, got 1')
      expect(renderValue(option, {})).toThrow('value/a: Expected required property')
    })

    it('should throw for data that the schema does not allow', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String() }, { additionalProperties: false })
      const template = new Template({ strategy, optionsSchema, template: '{{name}}' })
      const data = { name: 'a', nmae: 'b' }

      expect(() => {
        template.render(data)
      }).toThrow('nmae: Unexpected property')
    })

    it('should treat an option with the name of a member of Object as left out', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ constructor: Type.String({ default: 'World' }) })

      const template = new Template({ strategy, optionsSchema, template: '{{constructor}}' })

      expect(template.render({})).toBe('World')
    })

    it('should throw from renderString too', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ value: Type.String() })
      const template = new Template({ strategy, optionsSchema, template: '{{value}}' })

      expect(() => {
        // @ts-expect-error: the type forbids it too
        template.renderString({ value: 5 })
      }).toThrow('value: Expected string, got 5')
    })
  })

  describe(Template.prototype.renderString.name, () => {
    it('should render and return string representation', () => {
      const strategy = new JsonFileTemplateStrategy(Type.Object({ name: Type.String() }))
      const optionsSchema = Type.Object({ packageName: Type.String() })

      const template = new Template({ strategy, optionsSchema, template: { name: '{{packageName}}' } })

      const result = template.renderString({ packageName: 'test-package' })
      expect(result).toBe('{\n  "name": "test-package"\n}')
    })

    it('should use the default of an option that is left out', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({ name: Type.String(), title: Type.String({ default: 'Mr.' }) })

      const template = new Template({ strategy, optionsSchema, template: '{{title}} {{name}}' })

      expect(template.renderString({ name: 'Smith' })).toBe('Mr. Smith')
    })

    it('should use the default of an optional option that is left out', () => {
      const strategy = new JsonFileTemplateStrategy(Type.Object({ name: Type.String() }))
      const optionsSchema = Type.Object({ name: Type.Optional(Type.String({ default: 'World' })) })

      const template = new Template({ strategy, optionsSchema, template: { name: '{{name}}' } })

      expect(template.renderString()).toBe('{\n  "name": "World"\n}')
    })
  })

  describe(Template.prototype.createSchema.name, () => {
    it('should return template schema with default value', () => {
      const strategy = new StringTemplateStrategy()
      const template = new Template({ strategy, template: 'Hello World!' })

      const schema = template.createSchema()
      expect(schema.default).toBe('Hello World!')
    })

    it('should keep the template of each of the templates that share a strategy', () => {
      const strategy = new StringTemplateStrategy()
      const first = new Template({ strategy, template: 'first' })
      const firstSchema = first.createSchema()
      const second = new Template({ strategy, template: 'second' })

      expect(firstSchema.default).toBe('first')
      expect(first.createSchema().default).toBe('first')
      expect(second.createSchema().default).toBe('second')
      expect(strategy.templateSchema).not.toHaveProperty('default')
    })

    it('should return a schema that validates as the schema of the strategy', () => {
      const strategy = new JsonFileTemplateStrategy(Type.Object({ name: Type.String() }))
      const schema = new Template({ strategy, template: { name: 'a' } }).createSchema()

      expect(Value.Check(schema, { name: 'b' })).toBe(true)
      expect(Value.Check(schema, { name: 1 })).toBe(false)
    })
  })

  describe('error handling', () => {
    it('should convert non-string values to strings', () => {
      const strategy = new StringTemplateStrategy()
      const optionsSchema = Type.Object({
        count: Type.Number({ default: 42 }),
        active: Type.Boolean({ default: true }),
      })

      const template = new Template({ strategy, optionsSchema, template: 'Count: {{count}}, Active: {{active}}' })

      const result = template.render()
      expect(result).toBe('Count: 42, Active: true')
    })
  })
})
