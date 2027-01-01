import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const taking = () => {
  return new Command('x').addOption('-f, --filepath [globs...]', { takesBareWords: true }).addOption('-n, --num')
}

// an option that takes bare words, on a command
describe(`${Command.name} with an option that takes bare words`, () => {
  it('should give it the words that are no option nor the value of one, where they stand', () => {
    const result = taking().parseArgv(['a', '-n', 'b', '-f', 'c', '--', '-d'])
    expect(result.opts).toEqual({ filepath: ['a', 'b', 'c', '-d'], num: true })
    expect(result.args).toEqual([])
    expect(result.errors).toBeUndefined()
  })

  it('should still name a subcommand by the first bare word, which takes it from its parent', () => {
    const cmd = taking().addCommand('index', (sub) => {
      return sub
    })
    expect(cmd.parseArgv(['-n', 'index']).name).toBe('index')
    expect(cmd.parseArgv(['a', 'index']).opts).toMatchObject({ filepath: ['a', 'index'] })
    expect(cmd.parseArgv(['-f', 'index']).opts).toMatchObject({ filepath: ['index'] })
    expect(cmd.parseArgv(['index', 'a']).opts).toMatchObject({ filepath: ['a'] })
  })

  it('should give the bare words to a default subcommand', () => {
    const cmd = new Command('x')
      .addCommand('search', (sub) => {
        return sub.addOption('-f, --filepath <globs...>', { takesBareWords: true, required: false })
      })
      .setDefaultCommand('search')
    expect(cmd.parseArgv(['a', 'b']).opts).toMatchObject({ filepath: ['a', 'b'] })
  })

  it('should take no argument, on it or below it', () => {
    const refused =
      'Cannot add argument [words...] to "x" because its option -f, --filepath [globs...] takes the bare words.'
    expect(() => {
      return taking().addArgument('[words...]')
    }).toThrow(refused)
    expect(() => {
      return taking().addCommand('sub', (sub) => {
        return sub.addArgument('<a>')
      })
    }).toThrow('takes the bare words')
  })

  it('should not be added to a command with an argument, on it or below it', () => {
    const add = (cmd: Command) => {
      return cmd.addOption('-f, --filepath [globs...]', { takesBareWords: true })
    }
    const refused = 'Cannot add option -f, --filepath [globs...]: a bare word is the argument <a>'
    expect(() => {
      return add(new Command('x').addArgument('<a>') as never)
    }).toThrow(refused)
    expect(() => {
      return add(
        new Command('x').addCommand('sub', (sub) => {
          return sub.addArgument('<a>')
        }) as never
      )
    }).toThrow(refused)
  })

  it('should be the only one of a command and of those above and below it', () => {
    const second = '--other [words...]'
    expect(() => {
      return taking().addOption(second, { takesBareWords: true })
    }).toThrow('Cannot add option --other [words...]: -f, --filepath [globs...] already takes the bare words')
    expect(() => {
      return taking().addCommand('sub', (sub) => {
        return sub.addOption(second, { takesBareWords: true })
      })
    }).toThrow('already takes the bare words')
    const below = new Command('x').addCommand('sub', (sub) => {
      return sub.addOption(second, { takesBareWords: true })
    })
    expect(() => {
      return below.addOption('--more [words...]', { takesBareWords: true })
    }).toThrow('already takes the bare words')
  })

  it('should be one of each of two commands side by side', () => {
    const add = (sub: Command<[], {}>) => {
      return sub.addOption('--words [words...]', { takesBareWords: true })
    }
    expect(() => {
      return new Command('x').addCommand('a', add as never).addCommand('b', add as never)
    }).not.toThrow()
  })

  it('should refuse a command made elsewhere that takes arguments or bare words of its own', () => {
    expect(() => {
      return taking().addCommand('sub', new Command('sub').addArgument('<a>'))
    }).toThrow('it takes the argument <a>, and -f, --filepath [globs...] takes the bare words')
    expect(() => {
      const made = new Command('sub').addOption('--words [words...]', { takesBareWords: true })
      return taking().addCommand('sub', made)
    }).toThrow('its option --words [words...] takes bare words, as -f, --filepath [globs...] does')
    expect(() => {
      return taking().addCommand('sub', new Command('sub').addOption('-q, --quiet'))
    }).not.toThrow()
  })
})
