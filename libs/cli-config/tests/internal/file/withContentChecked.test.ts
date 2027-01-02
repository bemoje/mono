import { InvalidConfigError } from '../../../src/internal/mistakes/InvalidConfigError'
import { SchemaValidationError } from '@bemoje/tschema/SchemaValidationError'
import { Type } from '@sinclair/typebox'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { withContentChecked } from '../../../src/internal/file/withContentChecked'

const SCHEMA = Type.Object({ size: Type.Number(), name: Type.Optional(Type.String()) })

/** A validator that checks a schema, and then finds a mistake in `name` when the content has one. */
const checked = (isFatal: (place: string) => boolean) => {
  return withContentChecked<object>(
    {
      applyDefaults: (content) => {
        if (content === 'bug') {
          throw new TypeError('a bug')
        }
        const filled = { size: 1, ...(content as object) }
        const error = new SchemaValidationError(SCHEMA, filled, '')
        if (error.errors.length) {
          throw error
        }
        return filled
      },
    },
    {
      furtherMistakesOf: (config) => {
        return 'name' in config ? [{ place: ['name'], message: 'Not that.' }] : []
      },
      isFatal: ({ place }) => {
        return isFatal(place[0])
      },
    }
  )
}

const refusesAll = checked(() => {
  return true
})

describe(withContentChecked.name, () => {
  it('should fill in a content without a mistake', () => {
    expect(refusesAll.applyDefaults({})).toEqual({ size: 1 })
  })

  it('should throw the mistakes of the schema, then those found further, with the content filled in', () => {
    const check = () => {
      return refusesAll.applyDefaults({ size: 'x', name: 'a' })
    }
    expect(check).toThrow(InvalidConfigError)
    expect(check).toThrow('Invalid config.\n  size: Expected number, got "x"\n  name: Not that.')
    expect(check).toThrow(expect.objectContaining({ content: { size: 'x', name: 'a' } }))
  })

  it('should give a content whose mistakes are not refused as it is written', () => {
    const refusesSize = checked((place) => {
      return place === 'size'
    })
    expect(refusesSize.applyDefaults({ name: 'a' })).toEqual({ size: 1, name: 'a' })
  })

  it('should let a bug through', () => {
    expect(() => {
      return refusesAll.applyDefaults('bug')
    }).toThrow(new TypeError('a bug'))
  })
})
