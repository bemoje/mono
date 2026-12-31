import { JsonFileTemplateStrategy } from '../src/JsonFileTemplateStrategy'
import { Type } from '@sinclair/typebox'
import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(JsonFileTemplateStrategy.name, () => {
  it('examples', () => {
    expect(() => {
      // Basic JSON object handling
      const strategy = new JsonFileTemplateStrategy()
      const template = { name: 'test', version: '1.0.0' }

      const stringified = strategy.templateToString(template)
      assert.deepStrictEqual(stringified, '{\n  "name": "test",\n  "version": "1.0.0"\n}')

      const rendered = strategy.render(stringified)
      assert.deepStrictEqual(rendered, template)

      // With schema validation
      const schema = Type.Object({ name: Type.String(), version: Type.String(), author: Type.String() })

      const typedStrategy = new JsonFileTemplateStrategy(schema)
      const typedTemplate = { name: '{{packageName}}', version: '{{version}}', author: '{{author}}' }

      const typedStringified = typedStrategy.templateToString(typedTemplate)
      assert.deepStrictEqual(
        typedStringified,
        '{\n  "name": "{{packageName}}",\n  "version": "{{version}}",\n  "author": "{{author}}"\n}'
      )
      const populatedJson = '{\n  "name": "my-package",\n  "version": "2.0.0",\n  "author": "Developer"\n}'
      const typedRendered = typedStrategy.render(populatedJson)

      assert.deepStrictEqual(typedRendered, { name: 'my-package', version: '2.0.0', author: 'Developer' })
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should initialize with default empty object schema when no schema provided', () => {
      const strategy = new JsonFileTemplateStrategy()

      expect(strategy.templateSchema).toBeDefined()
      expect(strategy.templateSchema.type).toBe('object')
    })

    it('should initialize with provided schema', () => {
      const schema = Type.Object({ name: Type.String(), version: Type.String() })

      const strategy = new JsonFileTemplateStrategy(schema)

      expect(strategy.templateSchema).toBe(schema)
    })
  })

  describe(JsonFileTemplateStrategy.prototype.templateToString.name, () => {
    it('should convert object to pretty-printed JSON', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { name: 'test', value: 42 }

      const result = strategy.templateToString(template)

      expect(result).toBe('{\n  "name": "test",\n  "value": 42\n}')
    })

    it('should handle empty objects', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = {}

      const result = strategy.templateToString(template)

      expect(result).toBe('{}')
    })

    it('should handle nested objects', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { config: { debug: true, port: 3000 } }

      const result = strategy.templateToString(template)

      expect(result).toBe('{\n  "config": {\n    "debug": true,\n    "port": 3000\n  }\n}')
    })

    it('should handle arrays', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { items: ['a', 'b', 'c'], count: 3 }

      const result = strategy.templateToString(template)

      expect(result).toBe('{\n  "items": [\n    "a",\n    "b",\n    "c"\n  ],\n  "count": 3\n}')
    })

    it('should handle template variables', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { name: '{{packageName}}', version: '{{version}}' }

      const result = strategy.templateToString(template)

      expect(result).toBe('{\n  "name": "{{packageName}}",\n  "version": "{{version}}"\n}')
    })
  })

  describe(JsonFileTemplateStrategy.prototype.escapeValue.name, () => {
    it('should escape what a JSON string cannot hold as it is', () => {
      const strategy = new JsonFileTemplateStrategy()

      expect(strategy.escapeValue('plain é')).toBe('plain é')
      expect(strategy.escapeValue('"\\\n\0')).toBe('\\"\\\\\\n\\u0000')
      expect(strategy.escapeValue('')).toBe('')
    })
  })

  describe(JsonFileTemplateStrategy.prototype.render.name, () => {
    it('should parse JSON string back to object', () => {
      const strategy = new JsonFileTemplateStrategy()
      const jsonString = '{\n  "name": "test",\n  "value": 42\n}'

      const result = strategy.render(jsonString)

      expect(result).toEqual({ name: 'test', value: 42 })
    })

    it('should handle minified JSON', () => {
      const strategy = new JsonFileTemplateStrategy()
      const jsonString = '{"name":"test","value":42}'

      const result = strategy.render(jsonString)

      expect(result).toEqual({ name: 'test', value: 42 })
    })

    it('should handle empty object JSON', () => {
      const strategy = new JsonFileTemplateStrategy()
      const jsonString = '{}'

      const result = strategy.render(jsonString)

      expect(result).toEqual({})
    })

    it('should handle complex nested structures', () => {
      const strategy = new JsonFileTemplateStrategy()
      const jsonString = '{"config":{"debug":true,"settings":{"theme":"dark"}},"version":"1.0.0"}'

      const result = strategy.render(jsonString)

      expect(result).toEqual({ config: { debug: true, settings: { theme: 'dark' } }, version: '1.0.0' })
    })
  })

  describe('error handling', () => {
    it('should throw on invalid JSON in render', () => {
      const strategy = new JsonFileTemplateStrategy()
      const invalidJson = '{"name": invalid}'

      expect(() => {
        strategy.render(invalidJson)
      }).toThrow()
    })

    it('should throw for the same key twice in one object, also when written in another way', () => {
      const strategy = new JsonFileTemplateStrategy()

      expect(() => {
        strategy.render('{"list":[{"a":1,"b":{},"a" : 2}]}')
      }).toThrow(new Error('Rendered JSON has the same key twice in one object: "a"'))
      expect(() => {
        strategy.render('{"\\"":1,"\\u0022":2}')
      }).toThrow('"\\""')
    })

    it('should take the same key in different objects, and text that looks like a key', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { 'a': { a: 'a' }, 'b': [{ a: '"a":' }, { a: '{' }, 'a', 'a'], 'c': '\\', 'c\\': '}' }

      expect(strategy.render(strategy.templateToString(template))).toEqual(template)
    })

    it('should render a long value', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { a: '"\\a'.repeat(1_000_000) }

      expect(strategy.render(strategy.templateToString(template)).a === template.a).toBe(true)
    })

    it('should handle null values', () => {
      const strategy = new JsonFileTemplateStrategy()
      const template = { name: 'test', value: null }

      const stringified = strategy.templateToString(template)
      const rendered = strategy.render(stringified)

      expect(rendered).toEqual({ name: 'test', value: null })
    })
  })

  describe('roundtrip consistency', () => {
    it('should maintain data integrity through templateToString -> render cycle', () => {
      const strategy = new JsonFileTemplateStrategy()
      const original = {
        name: 'test-package',
        version: '1.2.3',
        dependencies: ['lodash', 'express'],
        config: { env: 'production', debug: false },
      }

      const stringified = strategy.templateToString(original)
      const rendered = strategy.render(stringified)

      expect(rendered).toEqual(original)
    })
  })
})
