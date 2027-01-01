import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const routing = () => {
  return new Command('x')
    .addOption('-f, --filepath [globs...]', { routeArgumentsHere: true })
    .addOption('-n, --num')
}

// an option that arguments are routed to, on a command
describe(`${Command.name} with an option that arguments are routed to`, () => {
  it('should give it the words that are no option nor the value of one, where they stand', () => {
    const result = routing().parseArgv(['a', '-n', 'b', '-f', 'c', '--', '-d'])
    expect(result.opts).toEqual({ filepath: ['a', 'b', 'c', '-d'], num: true })
    expect(result.args).toEqual([])
    expect(result.errors).toBeUndefined()
  })

  it('should still name a subcommand by the first routed argument, which takes it from its parent', () => {
    const cmd = routing().addCommand('index', (sub) => {
      return sub
    })
    expect(cmd.parseArgv(['-n', 'index']).name).toBe('index')
    expect(cmd.parseArgv(['a', 'index']).opts).toMatchObject({ filepath: ['a', 'index'] })
    expect(cmd.parseArgv(['-f', 'index']).opts).toMatchObject({ filepath: ['index'] })
    expect(cmd.parseArgv(['index', 'a']).opts).toMatchObject({ filepath: ['a'] })
  })

  it('should route arguments to an option of a default subcommand', () => {
    const cmd = new Command('x')
      .addCommand('search', (sub) => {
        return sub.addOption('-f, --filepath <globs...>', { routeArgumentsHere: true, required: false })
      })
      .setDefaultCommand('search')
    expect(cmd.parseArgv(['a', 'b']).opts).toMatchObject({ filepath: ['a', 'b'] })
  })

  it('should take no argument, on it or below it', () => {
    const refused =
      'Cannot add argument [words...] to "x" because arguments are routed to its option -f, --filepath [globs...].'
    expect(() => {
      return routing().addArgument('[words...]')
    }).toThrow(refused)
    expect(() => {
      return routing().addCommand('sub', (sub) => {
        return sub.addArgument('<a>')
      })
    }).toThrow('arguments are routed to its option')
  })

  it('should not be added to a command with an argument, on it or below it', () => {
    const add = (cmd: Command) => {
      return cmd.addOption('-f, --filepath [globs...]', { routeArgumentsHere: true })
    }
    const refused =
      'Cannot add option -f, --filepath [globs...]: arguments cannot be routed to it beside the argument <a>'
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
      return routing().addOption(second, { routeArgumentsHere: true })
    }).toThrow('Cannot add option --other [words...]: arguments are already routed to -f, --filepath [globs...]')
    expect(() => {
      return routing().addCommand('sub', (sub) => {
        return sub.addOption(second, { routeArgumentsHere: true })
      })
    }).toThrow('arguments are already routed to')
    const below = new Command('x').addCommand('sub', (sub) => {
      return sub.addOption(second, { routeArgumentsHere: true })
    })
    expect(() => {
      return below.addOption('--more [words...]', { routeArgumentsHere: true })
    }).toThrow('arguments are already routed to')
  })

  it('should be one of each of two commands side by side', () => {
    const add = (sub: Command<[], {}>) => {
      return sub.addOption('--words [words...]', { routeArgumentsHere: true })
    }
    expect(() => {
      return new Command('x').addCommand('a', add as never).addCommand('b', add as never)
    }).not.toThrow()
  })

  it('should refuse a command made elsewhere that has arguments, or routes them, of its own', () => {
    expect(() => {
      return routing().addCommand('sub', new Command('sub').addArgument('<a>'))
    }).toThrow('it takes the argument <a>, and arguments are routed to -f, --filepath [globs...]')
    expect(() => {
      const made = new Command('sub').addOption('--words [words...]', { routeArgumentsHere: true })
      return routing().addCommand('sub', made)
    }).toThrow('arguments are routed to its option --words [words...], as to -f, --filepath [globs...]')
    expect(() => {
      return routing().addCommand('sub', new Command('sub').addOption('-q, --quiet'))
    }).not.toThrow()
  })
})
