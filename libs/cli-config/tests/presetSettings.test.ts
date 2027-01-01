import { Type } from '@sinclair/typebox'
import { Value } from '@sinclair/typebox/value'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { presetSettings } from '../src/presetSettings'

describe('presetSettings', () => {
  const Schema = Type.Object({ ...presetSettings })

  it('should default to no preset and an empty defaultPreset', () => {
    expect(Value.Default(Schema, {})).toEqual({ presets: {}, defaultPreset: '' })
  })

  it('should take a name without whitespace and without - first', () => {
    for (const name of ['a', '+docs', 'ts-x']) {
      expect(Value.Check(Schema, { presets: { [name]: '-n' }, defaultPreset: '' }), name).toBe(true)
    }
  })

  it('should refuse any other name', () => {
    for (const name of ['', 'a b', '-a', 'a\n', '__proto__']) {
      expect(Value.Check(Schema, { presets: { [name]: '' }, defaultPreset: '' }), name).toBe(false)
    }
  })
})
