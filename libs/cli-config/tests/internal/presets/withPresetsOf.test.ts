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
    ['presets by command', { presets: { 'app search': { a: '-n' } } }],
    ['a list beside a part of a command', { presets: { 'a': '-n', 'app search': {} } }],
    ['no preset', { presets: {} }],
    ['presets that are no object', { presets: ['-n'] }],
    ['no presets', { defaults: {} }],
    ['a content that is no object', 'presets'],
  ])('should leave %s as it is', (_what, content) => {
    expect(withPresetsOf(content, search)).toBe(content)
  })
})
