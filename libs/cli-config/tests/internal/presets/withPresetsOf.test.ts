import { Command } from '@bemoje/cli/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { withPresetsOf } from '../../../src/internal/presets/withPresetsOf'

describe(withPresetsOf.name, () => {
  const search = new Command('app').addCommand('search').commands.search

  it('should put a list of presets by name under the command, and leave the rest', () => {
    const content = { presets: { a: '-n', b: 1, c: null }, defaults: {} }
    expect(withPresetsOf(content, search)).toEqual({
      presets: { 'app search': { a: '-n', b: 1, c: null } },
      defaults: {},
    })
    expect(content.presets).toHaveProperty('a', '-n')
  })

  it.each([
    ['a mistake that is an object', { a: '-n', b: {} }],
    ['a preset named as the root', { app: '-n' }],
  ])('should move a list with %s whole', (_what, presets) => {
    expect(withPresetsOf({ presets }, search)).toEqual({ presets: { 'app search': presets } })
  })

  it.each([
    ['presets by command', { presets: { 'app search': { a: '-n' } } }],
    ['a list beside a part of a command', { presets: { 'a': '-n', 'app search': {} } }],
    ['a list beside the part of the root', { presets: { a: '-n', app: {} } }],
    ['a part of a command that is no object', { presets: { 'app search': '-n' } }],
    ['parts of commands that there are not', { presets: { 'app gone': { a: '-n' } } }],
    ['no preset', { presets: {} }],
    ['presets that are no object', { presets: ['-n'] }],
    ['no presets', { defaults: {} }],
    ['a content that is no object', 'presets'],
  ])('should leave %s as it is', (_what, content) => {
    expect(withPresetsOf(content, search)).toBe(content)
  })
})
