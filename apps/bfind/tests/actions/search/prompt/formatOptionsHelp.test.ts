import { Command } from '@bemoje/cli/Command'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatOptionsHelp } from '../../../../src/actions/search/prompt/formatOptionsHelp'
import { it } from 'vitest'
import { searchCommand } from '../../../helpers/searchCommand'
import { searchOptions } from '../../../helpers/searchCommand'
import { styleText } from 'node:util'

describe(formatOptionsHelp.name, () => {
  it('should list the arguments, then the options, each with its description in one column', () => {
    expect(formatOptionsHelp(searchCommand, searchOptions, { width: 200 }).split('\n')).toEqual([
      '  [globs...]                     Globs of the path.',
      '  -f,     --filepath [globs...]  Globs that each must match the path, and none with !.',
      '  -b,     --basename [globs...]',
      '  -t,     --text [regexes...]    Regexes of the content.',
      '  -c,     --cwd [dir]',
      '  -A,     --[no-]absolute',
      '  -n, -N, --[no-]line-numbers',
      '  -i, -I, --[no-]interactive',
      '  -e,     --ext [kinds...]',
      '  -a,     --action [actions...]  (choices: print, copyPaths)',
    ])
  })

  it('should wrap a description to the width, below where it starts', () => {
    const lines = formatOptionsHelp(searchCommand, searchOptions, { width: 74 }).split('\n')
    expect(lines.slice(1, 3)).toEqual([
      '  -f,     --filepath [globs...]  Globs that each must match the path, and',
      '                                 none with !.',
    ])
    expect(
      Math.max(
        ...lines.map((line) => {
          return line.length
        })
      )
    ).toBeLessThanOrEqual(74)
  })

  it('should show all choices of an argument, in a magenta that is not dimmed, in place of its description', () => {
    const names = ['+ts', '+noTests', '+mono', '+docs', '+src', '+json', '+md', '+changelogs']
    const command = new Command('search').addArgument('[presets...]', { description: 'Saved.', choices: names })
    expect(formatOptionsHelp(command, [], { width: 200 })).toBe(
      `  [presets...]  ${names
        .map((name) => {
          return `\u001B[22;35m${name}\u001B[39m`
        })
        .join(' ')}`
    )
    const wrapped = colors.stripColor(formatOptionsHelp(command, [], { width: 60 }))
    expect(wrapped.split('\n')).toEqual([
      '  [presets...]  +ts +noTests +mono +docs +src +json +md',
      '                +changelogs',
    ])
  })

  it('should keep the choices out of the dim that the prompt puts on a line of its footer', () => {
    const command = new Command('search').addArgument('[presets...]', { choices: ['+ts', '+mono'] })
    const dimmed = styleText('dim', formatOptionsHelp(command, [], { width: 200 }), { validateStream: false })
    expect(dimmed).toBe(
      '\u001B[2m  [presets...]  \u001B[22;35m+ts\u001B[39m \u001B[22;35m+mono\u001B[39m\u001B[22m'
    )
  })

  it('should leave the choices plain where colors are off', () => {
    const command = new Command('search').addArgument('[presets...]', { choices: ['+ts'] })
    const { enabled } = colors
    colors.enabled = false
    try {
      expect(formatOptionsHelp(command, [], { width: 200 })).toBe('  [presets...]  +ts')
    } finally {
      colors.enabled = enabled
    }
  })

  it('should list only the options it is given', () => {
    const [cwd] = searchOptions.filter((option) => {
      return option.name === 'cwd'
    })
    expect(formatOptionsHelp(searchCommand, [cwd], { width: 200 }).split('\n')).toEqual([
      '  [globs...]       Globs of the path.',
      '  -c, --cwd [dir]',
    ])
  })

  it('should list the default preset below the arguments, marked as such, and not an empty one', () => {
    const command = new Command('search').addArgument('[presets...]', { choices: ['+ts'] })
    const help = formatOptionsHelp(command, [], { width: 200, defaultPreset: '-n -e ts' })
    expect(colors.stripColor(help).split('\n')).toEqual([
      '  [presets...]   +ts',
      '  defaultPreset  In every search: -n -e ts (bfind presets default)',
    ])
    expect(formatOptionsHelp(command, [], { width: 200, defaultPreset: '' })).not.toContain('defaultPreset')
  })
})
