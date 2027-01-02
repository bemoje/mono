import { Command } from '@bemoje/cli/Command'
import { addSearchOptions } from '../../../src/actions/search/addSearchOptions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isWindows } from '@bemoje/os/isWindows'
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
      '-g, --glob [globs...]',
      '-r, --regex [regexes...]',
      '-e, --ext [exts...]',
      '-c, --cwd [dir]',
      '--case-insensitive',
      '-t, --content-regex [regexes...]',
      '-n, --line-numbers',
      '--content-search-max-size-mb <n>',
      '-a, --absolute',
      '-i, --interactive',
      '--max-prompt-results <n>',
      '--open [launch]',
      '--pipe',
      '--clip [paths|command]',
    ])
    expect([
      ...new Set(
        added.map(({ group }) => {
          return group
        })
      ),
    ]).toEqual(['Filepath', 'Content', 'Output'])
    expect(command.arguments).toMatchObject([{ usage: '[globs...]', variadic: true }])
  })

  it('should ignore the case on Windows alone, limit nothing in the prompt, and search files up to 1 MB', () => {
    expect(searchCommand().parseArgv([]).opts).toMatchObject({
      caseInsensitive: !!isWindows(),
      maxPromptResults: 0,
      contentSearchMaxSizeMb: 1,
    })
    expect(searchCommand().parseArgv(['--no-case-insensitive']).opts).toMatchObject({ caseInsensitive: false })
    expect(searchCommand().parseArgv(['--case-insensitive']).opts).toMatchObject({ caseInsensitive: true })
  })

  it('should read a word without an option before it as a glob of the argument', () => {
    expect(searchCommand().parseArgv(['foo', '-n', 'bar']).args).toEqual([['foo', 'bar']])
  })

  it('should fail for a regex of the path of a value source that is none', () => {
    const command = searchCommand().use((cmd, pluginBuilder) => {
      pluginBuilder.addValueSource({
        name: 'config',
        replacesDefault: true,
        valueFor: ({ name }) => {
          return name === 'regex' ? ['a('] : undefined
        },
      })
      return cmd
    })
    expect(command.parseArgv([]).errors).toEqual([expect.stringContaining('Invalid regular expression')])
  })

  it('should read the options, turn off flags, --cwd, --open and --clip by their --no-, and no other value', () => {
    const read = (...words: string[]) => {
      return searchCommand().parseArgv(words).opts
    }
    expect(read('-c', '-t', 'a', 'b', '-a')).toMatchObject({ cwd: '.', contentRegex: ['a', 'b'], absolute: true })
    expect(read('-a', '--no-absolute', '-n', '--no-line-numbers')).toMatchObject({
      absolute: false,
      lineNumbers: false,
    })
    expect(read('-c', 'x', '--no-cwd', '--open', '--no-open')).not.toHaveProperty('cwd')
    expect(read('--open', '--no-open')).not.toHaveProperty('open')
    expect(read('--clip', '--no-clip')).not.toHaveProperty('clip')
    for (const long of ['glob', 'regex', 'ext', 'content-regex']) {
      expect(searchCommand().parseArgv([`--no-${long}`]).errors, long).toEqual([
        `Option --${long} takes a value and cannot be negated: --no-${long}`,
      ])
    }
  })

  it('should keep each extension with its dot', () => {
    const read = (...words: string[]) => {
      return searchCommand().parseArgv(words).opts
    }
    expect(read('-e', 'ts', '!json', '.md')).toMatchObject({ ext: ['.ts', '!.json', '.md'] })
    expect(read('--ext=.ts', '!.json')).toMatchObject({ ext: ['.ts', '!.json'] })
  })

  it('should take a launch command after --open, or the app of the OS without one', () => {
    const read = (...words: string[]) => {
      return searchCommand().parseArgv(words).opts
    }
    expect(read('--open')).toMatchObject({ open: '' })
    expect(read('--open', 'code -n')).toMatchObject({ open: 'code -n' })
    expect(read('--open', '--pipe')).toMatchObject({ open: '', pipe: true })
  })

  it('should take only paths or command after --clip, and paths when it is alone', () => {
    expect(searchCommand().parseArgv(['--clip', 'command']).opts).toMatchObject({ clip: 'command' })
    expect(searchCommand().parseArgv(['--clip', 'x']).errors).toHaveLength(1)
    expect(searchCommand().parseArgv(['--clip']).opts).toMatchObject({ clip: 'paths' })
    expect(searchCommand().parseArgv(['--clip', '--pipe']).opts).toMatchObject({ clip: 'paths', pipe: true })
  })

  it('should not have the short flags that turned an option off', () => {
    expect(searchCommand().parseArgv(['-I']).errors).toEqual(['Unknown option -I'])
    expect(searchCommand().parseArgv(['-N']).errors).toEqual(['Unknown option -N'])
    expect(searchCommand().parseArgv(['-A']).errors).toEqual(['Unknown option -A'])
  })
})
