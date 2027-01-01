import { Command } from '@bemoje/cli/Command'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatOptionsHelp } from '../../../../src/actions/search/prompt/formatOptionsHelp'
import { it } from 'vitest'
import { styleText } from 'node:util'

describe(formatOptionsHelp.name, () => {
  const command = new Command('search')
    .addOption('-f, --filepath [globs...]', {
      description: 'Globs that each must match the path, and none with !.',
    })
    .addOption('-a, --absolute')
    .addOption('-p, --presets <names...>', {
      description: 'Presets of the config.',
      choices: ['ts', 'docs'],
      required: false,
    })
  const options = command.options.filter((option) => {
    return !option.builtin
  })
  const presets = { ts: '-e ts tsx -n', docs: `-p ts -f 'a  b'` }
  const formatted = (layout: Parameters<typeof formatOptionsHelp>[2]) => {
    return colors.stripColor(formatOptionsHelp(command, options, layout)).split('\n')
  }

  it('should list the options, each with its description in one column, and no names of presets', () => {
    expect(formatted({ width: 200 })).toEqual([
      '  -f, --filepath [globs...]  Globs that each must match the path, and none with !.',
      '  -a, --absolute             (negate: --no-absolute)',
      '  -p, --presets <names...>   Presets of the config.',
    ])
  })

  it('should list each preset below the options, its name in a column, then its words as the config has them', () => {
    expect(formatted({ width: 200, presets }).slice(3)).toEqual([
      '  ts                         -e ts tsx -n',
      `  docs                       -p ts -f 'a  b'`,
    ])
  })

  it('should wrap a description and the words of a preset to the width, below where they start', () => {
    const lines = formatted({
      width: 60,
      presets: { long: '-e ts tsx json md txt yaml toml xml html css' },
    })
    expect(lines).toEqual([
      '  -f, --filepath [globs...]  Globs that each must match the',
      '                             path, and none with !.',
      '  -a, --absolute             (negate: --no-absolute)',
      '  -p, --presets <names...>   Presets of the config.',
      '  long                       -e ts tsx json md txt yaml toml',
      '                             xml html css',
    ])
  })

  it('should make the column as wide as the longest name of a preset', () => {
    const name = 'a-preset-with-a-name-longer-than-options'
    const lines = formatted({ width: 200, presets: { [name]: '-n' } })
    expect(lines.at(-1)).toBe(`  ${name}  -n`)
    expect(lines[1]).toMatch(/^ {2}-a, --absolute +\(negate: --no-absolute\)$/)
    expect(lines[2].indexOf('Presets')).toBe(lines.at(-1)?.lastIndexOf('-n'))
  })

  it('should show a preset without words with its name alone', () => {
    expect(formatted({ width: 200, presets: { empty: '' } }).at(-1)).toBe('  empty')
  })

  it('should color each name in a magenta that is not dimmed', () => {
    const help = formatOptionsHelp(command, [], { width: 200, presets })
    expect(help.split('\n')[0]).toBe('  \u001B[22;35mts\u001B[39m    -e ts tsx -n')
    const dimmed = styleText('dim', help.split('\n')[0], { validateStream: false })
    expect(dimmed).toBe('\u001B[2m  \u001B[22;35mts\u001B[39m    -e ts tsx -n\u001B[22m')
  })

  it('should show a name with a $ as it is', () => {
    const shown = formatOptionsHelp(command, [], { width: 200, presets: { '$&$$': '-n' } })
    expect(colors.stripColor(shown)).toBe('  $&$$  -n')
  })

  it('should leave the names plain where colors are off', () => {
    const { enabled } = colors
    colors.enabled = false
    try {
      expect(formatOptionsHelp(command, [], { width: 200, presets: { ts: '-n' } })).toBe('  ts  -n')
    } finally {
      colors.enabled = enabled
    }
  })

  it('should list the line of this search first, in the column of the terms', () => {
    const lines = formatted({ width: 200, thisSearch: '-f docs -a', defaultPreset: '-a' })
    expect(lines.slice(0, 2)).toEqual([
      '  This search                -f docs -a',
      '  defaultPreset              In every search: -a (bfind presets default)',
    ])
    expect(formatted({ width: 200, thisSearch: '' })).toHaveLength(3)
  })

  it('should wrap the line of this search to the width, below where it starts', () => {
    const lines = formatted({ width: 50, thisSearch: '-f one two three four five six seven' })
    expect(lines.slice(0, 2)).toEqual([
      '  This search                -f one two three four',
      '                             five six seven',
    ])
  })

  it('should make the column as wide as the term of this search', () => {
    const help = formatOptionsHelp(command, [], { width: 200, thisSearch: '-n', presets: { ts: '-e ts' } })
    expect(colors.stripColor(help)).toBe('  This search  -n\n  ts           -e ts')
  })

  it('should list the default preset before the options, marked as such, and not an empty one', () => {
    const [first] = formatted({ width: 200, defaultPreset: '-n -e ts' })
    expect(first).toBe('  defaultPreset              In every search: -n -e ts (bfind presets default)')
    expect(formatted({ width: 200, defaultPreset: '' })).toHaveLength(3)
  })
})
