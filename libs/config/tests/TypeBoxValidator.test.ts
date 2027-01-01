import { TypeBoxValidator } from '../src/TypeBoxValidator'
import type { Static } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(TypeBoxValidator.name, () => {
  const userSchema = Type.Object({
    name: Type.String({ default: 'Anonymous' }),
    age: Type.Number({ default: 0, minimum: 0 }),
    email: Type.Optional(Type.String()),
    settings: Type.Object(
      {
        theme: Type.Union([Type.Literal('light'), Type.Literal('dark')], { default: 'light' }),
        notifications: Type.Boolean({ default: true }),
      },
      { default: {} }
    ),
  })

  type UserConfig = Static<typeof userSchema>

  it('examples', () => {
    expect(() => {
      const validator = new TypeBoxValidator(userSchema)

      // Validate valid config
      const validConfig: UserConfig = {
        name: 'John',
        age: 30,
        email: 'john@example.com',
        settings: { theme: 'dark', notifications: false },
      }

      assert.strictEqual(validator.isValid(validConfig), true, 'valid config should pass validation')

      // Apply defaults to partial config
      const partialConfig = { name: 'Jane', age: 25 }
      const merged = validator.applyDefaults(partialConfig)

      assert.strictEqual(merged.name, 'Jane', 'provided name should be preserved')
      assert.strictEqual(merged.age, 25, 'provided age should be preserved')
      assert.strictEqual(merged.settings.theme, 'light', 'default theme should be applied')
      assert.strictEqual(merged.settings.notifications, true, 'default notifications should be applied')

      assert.strictEqual(validator.schema, userSchema, 'schema should be accessible')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should set schema property', () => {
      const validator = new TypeBoxValidator(userSchema)
      expect(validator.schema).toBe(userSchema)
    })
  })

  describe(TypeBoxValidator.prototype.isValid.name, () => {
    it('should return true for valid config', () => {
      const validator = new TypeBoxValidator(userSchema)
      const validConfig: UserConfig = { name: 'John', age: 30, settings: { theme: 'dark', notifications: true } }

      expect(validator.isValid(validConfig)).toBe(true)
    })

    it('should return true for config with optional fields missing', () => {
      const validator = new TypeBoxValidator(userSchema)
      const configWithoutEmail = {
        name: 'John',
        age: 30,
        settings: { theme: 'light' as const, notifications: true },
      }

      expect(validator.isValid(configWithoutEmail)).toBe(true)
    })

    it('should return false for config with invalid types', () => {
      const validator = new TypeBoxValidator(userSchema)
      const invalidConfig = {
        name: 123, // should be string
        age: 30,
        settings: { theme: 'light', notifications: true },
      }

      expect(validator.isValid(invalidConfig)).toBe(false)
    })

    it('should return false for config with missing required fields', () => {
      const validator = new TypeBoxValidator(userSchema)
      const incompleteConfig = {
        name: 'John',
        // missing age and settings
      }

      expect(validator.isValid(incompleteConfig)).toBe(false)
    })

    it('should return false for config with invalid enum values', () => {
      const validator = new TypeBoxValidator(userSchema)
      const invalidEnumConfig = {
        name: 'John',
        age: 30,
        settings: {
          theme: 'blue', // should be 'light' or 'dark'
          notifications: true,
        },
      }

      expect(validator.isValid(invalidEnumConfig)).toBe(false)
    })

    it('should return false for config with negative age', () => {
      const validator = new TypeBoxValidator(userSchema)
      const negativeAgeConfig = {
        name: 'John',
        age: -5,
        settings: { theme: 'light' as const, notifications: true },
      }

      expect(validator.isValid(negativeAgeConfig)).toBe(false)
    })

    it('should return false for non-object input', () => {
      const validator = new TypeBoxValidator(userSchema)

      expect(validator.isValid(null)).toBe(false)
      expect(validator.isValid(undefined)).toBe(false)
      expect(validator.isValid('string')).toBe(false)
      expect(validator.isValid(123)).toBe(false)
      expect(validator.isValid([])).toBe(false)
    })
  })

  describe(TypeBoxValidator.prototype.assertValid.name, () => {
    it('should not throw for valid config', () => {
      const validator = new TypeBoxValidator(userSchema)
      const validConfig: UserConfig = { name: 'John', age: 30, settings: { theme: 'dark', notifications: true } }

      expect(() => {
        return validator.assertValid(validConfig)
      }).not.toThrow()
    })

    it('should throw for invalid config', () => {
      const validator = new TypeBoxValidator(userSchema)
      const invalidConfig = { name: 123, age: 30, settings: { theme: 'light', notifications: true } }

      expect(() => {
        return validator.assertValid(invalidConfig)
      }).toThrow('Invalid config.')
    })

    it('should throw for config with missing required fields', () => {
      const validator = new TypeBoxValidator(userSchema)
      const incompleteConfig = { name: 'John' }

      expect(() => {
        return validator.assertValid(incompleteConfig)
      }).toThrow('Invalid config.')
    })

    it('should throw for null input', () => {
      const validator = new TypeBoxValidator(userSchema)

      expect(() => {
        return validator.assertValid(null)
      }).toThrow('Invalid config.')
    })

    it('should throw for undefined input', () => {
      const validator = new TypeBoxValidator(userSchema)

      expect(() => {
        return validator.assertValid(undefined)
      }).toThrow('Invalid config.')
    })
  })

  describe(TypeBoxValidator.prototype.applyDefaults.name, () => {
    it('should apply all defaults for empty config', () => {
      const validator = new TypeBoxValidator(userSchema)
      const result = validator.applyDefaults({})

      expect(result).toEqual({ name: 'Anonymous', age: 0, settings: { theme: 'light', notifications: true } })
    })

    it('should apply defaults for undefined input', () => {
      const validator = new TypeBoxValidator(userSchema)
      const result = validator.applyDefaults()

      expect(result).toEqual({ name: 'Anonymous', age: 0, settings: { theme: 'light', notifications: true } })
    })

    it('should preserve provided values and apply defaults for missing ones', () => {
      const validator = new TypeBoxValidator(userSchema)
      const partialConfig = { name: 'Jane', age: 25, email: 'jane@example.com' }

      const result = validator.applyDefaults(partialConfig)

      expect(result).toEqual({
        name: 'Jane',
        age: 25,
        email: 'jane@example.com',
        settings: { theme: 'light', notifications: true },
      })
    })

    it('should handle partial nested objects', () => {
      const validator = new TypeBoxValidator(userSchema)
      const partialConfig = {
        name: 'Bob',
        age: 35,
        settings: {
          theme: 'dark' as const,
          // notifications missing, should get default
        },
      } as Partial<UserConfig>

      const result = validator.applyDefaults(partialConfig)

      expect(result).toEqual({ name: 'Bob', age: 35, settings: { theme: 'dark', notifications: true } })
    })

    it('should preserve all values when complete config is provided', () => {
      const validator = new TypeBoxValidator(userSchema)
      const completeConfig: UserConfig = {
        name: 'Alice',
        age: 28,
        email: 'alice@example.com',
        settings: { theme: 'dark', notifications: false },
      }

      const result = validator.applyDefaults(completeConfig)

      expect(result).toEqual(completeConfig)
    })

    const nestedSchema = Type.Object({
      record: Type.Record(Type.String(), Type.Object({}), { default: {} }),
      list: Type.Array(Type.String(), { default: ['x'] }),
      nested: Type.Object(
        {
          rows: Type.Array(
            Type.Object({
              tags: Type.Record(Type.String(), Type.String(), { default: {} }),
              n: Type.Number({ default: 3 }),
            }),
            { default: [] }
          ),
        },
        { default: {} }
      ),
      both: Type.Optional(Type.Intersect([Type.Object({}), Type.Object({})])),
    })

    it('should refuse a value of the wrong kind at its place and as written, at every depth', () => {
      const validator = new TypeBoxValidator(nestedSchema)
      const cases = [
        [[], 'the value: Expected object, got []'],
        [{ record: [] }, 'record: Expected object, got []'],
        [{ record: [1, 2] }, 'record: Expected object, got [1,2]'],
        [{ record: 'x' }, 'record: Expected object, got "x"'],
        [{ list: {} }, 'list: Expected array, got {}'],
        [{ list: { a: 1 } }, 'list: Expected array, got {"a":1}'],
        [{ nested: [] }, 'nested: Expected object, got []'],
        [{ nested: { rows: {} } }, 'nested/rows: Expected array, got {}'],
        [{ nested: { rows: [[]] } }, 'nested/rows/0: Expected object, got []'],
        [{ nested: { rows: [{ tags: [] }] } }, 'nested/rows/0/tags: Expected object, got []'],
        [{ both: [1] }, 'both: Expected object, got [1]'],
      ] as const

      for (const [content, line] of cases) {
        expect(() => {
          return validator.applyDefaults(content)
        }, line).toThrow(`Invalid config.\n  ${line}`)
      }
    })

    it('should refuse a __proto__ key that the schema has no place for, not drop it', () => {
      const validator = new TypeBoxValidator(
        Type.Object({
          record: Type.Record(Type.String({ pattern: '^a$' }), Type.String(), {
            default: {},
            additionalProperties: false,
          }),
        })
      )

      expect(() => {
        return validator.applyDefaults(JSON.parse('{"record":{"__proto__":""}}'))
      }).toThrow('record/__proto__: Unexpected property')
    })

    it('should fill in what is not there at every depth', () => {
      const validator = new TypeBoxValidator(nestedSchema)

      expect(validator.applyDefaults({ nested: { rows: [{}, { n: 1 }] } })).toEqual({
        record: {},
        list: ['x'],
        nested: {
          rows: [
            { tags: {}, n: 3 },
            { tags: {}, n: 1 },
          ],
        },
      })
    })

    it('should fill in the items that a tuple lacks', () => {
      const validator = new TypeBoxValidator(Type.Tuple([Type.Number(), Type.Number({ default: 2 })]))

      expect(validator.applyDefaults([1])).toEqual([1, 2])
    })

    it('should give the default of the whole schema when there is no content', () => {
      const validator = new TypeBoxValidator(Type.Array(Type.String(), { default: ['x'] }))

      expect(validator.applyDefaults()).toEqual(['x'])
    })

    it('should not change the content it is handed', () => {
      const validator = new TypeBoxValidator(nestedSchema)
      const content = { nested: { rows: [{}] } }

      validator.applyDefaults(content)

      expect(content).toEqual({ nested: { rows: [{}] } })
    })

    it('should throw for invalid config after casting', () => {
      const validator = new TypeBoxValidator(userSchema)
      const invalidConfig = {
        name: 'Test',
        age: -10, // violates minimum constraint
        settings: { theme: 'light' as const, notifications: true },
      } as Partial<UserConfig>

      expect(() => {
        return validator.applyDefaults(invalidConfig)
      }).toThrow('Invalid config.')
    })
  })
})
