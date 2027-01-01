import { Command } from '@bemoje/cli/Command'
import { addSearchOptions } from '../../../src/actions/search/addSearchOptions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(addSearchOptions.name, () => {
  const searchCommand = () => {
    return addSearchOptions(new Command('search'))
  }

  it('should add the options of a search and of what is done with it to a command', () => {
    const command = new Command('search').addOption('-l, --last')
    expect(addSearchOptions(command)).toBe(command)
    const added = command.options.filter((option) => {
      return !option.builtin && option.name !== 'last'
    })
    expect(
      added.map((option) => {
        return option.flags
      })
    ).toEqual([
      '-f, --filepath [globs...]',
      '-b, --basename [globs...]',
      '-e, --ext [exts...]',
      '-c, --cwd [dir]',
      '-a, --absolute',
      '-t, --text [regexes...]',
      '-n, --line-numbers',
      '-i, --interactive',
      '--open [launch]',
      '--pipe',
      '--clip <paths|command>',
    ])
    expect(
      added.every((option) => {
        return option.negate
      })
    ).toBe(true)
  })

  it('should read a word without an option before it as a glob of the path', () => {
    expect(searchCommand().parseArgv(['foo', '-n', 'bar']).opts).toMatchObject({ filepath: ['foo', 'bar'] })
  })

  it('should read the options, and undo each by its --no-', () => {
    const read = (...words: string[]) => {
      return searchCommand().parseArgv(words).opts
    }
    expect(read('-c', '-t', 'a', 'b', '-a')).toMatchObject({ cwd: '.', text: ['a', 'b'], absolute: true })
    expect(read('-a', '--no-absolute', '-n', '--no-line-numbers')).toMatchObject({
      absolute: false,
      lineNumbers: false,
    })
    expect(read('-e', 'ts', 'md', '--no-ext', 'md')).toMatchObject({ ext: ['.ts'] })
    expect(read('-c', 'x', '--no-cwd')).not.toHaveProperty('cwd')
    expect(read('--open', 'code', '--no-open')).not.toHaveProperty('open')
    expect(read('--clip', 'paths', '--no-clip')).not.toHaveProperty('clip')
  })

  it('should keep each extension with its dot, so that --no-ext undoes it however it is written', () => {
    const read = (...words: string[]) => {
      return searchCommand().parseArgv(words).opts
    }
    expect(read('-e', 'ts', '!json', '.md')).toMatchObject({ ext: ['.ts', '!.json', '.md'] })
    expect(read('-e', 'ts', 'md', '--no-ext', '.ts')).toMatchObject({ ext: ['.md'] })
    expect(read('--ext=.ts', '!.json', '--no-ext', '!json')).toMatchObject({ ext: ['.ts'] })
  })

  it('should take a launch command after --open, or the app of the OS without one', () => {
    const read = (...words: string[]) => {
      return searchCommand().parseArgv(words).opts
    }
    expect(read('--open')).toMatchObject({ open: '' })
    expect(read('--open', 'code -n')).toMatchObject({ open: 'code -n' })
    expect(read('--open', '--pipe')).toMatchObject({ open: '', pipe: true })
  })

  it('should take only paths or command after --clip', () => {
    expect(searchCommand().parseArgv(['--clip', 'command']).opts).toMatchObject({ clip: 'command' })
    expect(searchCommand().parseArgv(['--clip', 'x']).errors).toHaveLength(1)
    expect(searchCommand().parseArgv(['--clip']).errors).toHaveLength(1)
  })

  it('should not have the short flags that turned an option off', () => {
    expect(searchCommand().parseArgv(['-I']).errors).toEqual(['Unknown option -I'])
    expect(searchCommand().parseArgv(['-N']).errors).toEqual(['Unknown option -N'])
    expect(searchCommand().parseArgv(['-A']).errors).toEqual(['Unknown option -A'])
  })
})
