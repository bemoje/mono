import type { GivenOption } from '../src/types/GivenOption'
import type { ICommand } from '../src/types/ICommand'
import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readOptions } from '../src/readOptions'

type Transform = (given: readonly GivenOption[], cmd: ICommand) => GivenOption[]

/** The plugin that adds the transforms, in their order. */
function transforming(...transforms: Transform[]) {
  return <C extends ICommand>(cmd: C, pluginBuilder: { transformInput: (transform: Transform) => unknown }): C => {
    for (const transform of transforms) {
      pluginBuilder.transformInput(transform)
    }
    return cmd
  }
}

// `--name <x>` stands for the words that `x` has here
const PRESETS: Readonly<Record<string, string>> = { ts: '-e ts --color', big: '--size 9', plain: '--no-color' }

describe('transformInput', () => {
  const command = () => {
    const cmd = new Command('x')
      .addOption('-p, --preset <name>', { required: false })
      .addOption('-e, --ext [exts...]')
      .addOption('--color')
      .addOption('--size <n>', { required: false, choices: ['1', '2'], defaultValue: '1' })
      .addOption('--must <m>')
      .addOption('--save <name>', { required: false, action: () => {} })
      .addArgument('[words...]')
    return cmd.use(
      transforming((given) => {
        return given.flatMap((entry): GivenOption[] => {
          if (entry.option.name !== 'preset') {
            return [entry]
          }
          const line = PRESETS[entry.values[0]]
          if (line === undefined) {
            throw new Error(`No preset: ${entry.values[0]}`)
          }
          // without the choices, which the command checks of what is returned
          const options = cmd.options.map((option) => {
            return { ...option, choices: undefined }
          })
          return [entry, ...readOptions(line.split(' '), options).given]
        })
      })
    )
  }

  const parse = (line: string) => {
    return command().parseArgv(line.split(' '))
  }

  it('should make the values of what it returns, each option where it stands', () => {
    const result = parse('--must m -e js -p ts -e md')
    expect(result.opts).toMatchObject({ preset: 'ts', ext: ['js', 'ts', 'md'], color: true })
    expect(result.errors).toBeUndefined()
    expect(parse('--must m -p ts --no-color').opts).toMatchObject({ color: false })
    expect(parse('--must m --color -p plain').opts).toMatchObject({ color: false })
  })

  it('should keep the words typed as the argv', () => {
    expect(parse('--must m -p ts').argv).toEqual(['--must', 'm', '-p', 'ts'])
  })

  it('should check the choices and required options of what it returns', () => {
    expect(parse('-p big').errors).toEqual([
      'Invalid option value --size <n>: Got `9`. Accepted values: [`1`,`2`]',
      'Missing option --must <m>',
    ])
  })

  it('should report what it throws after what is wrong in the words, and check neither choices nor required', () => {
    const result = parse('-p nope --size 9 --zz')
    expect(result.errors).toEqual(['Unknown option --zz', 'No preset: nope'])
    expect(result.opts).toMatchObject({ preset: 'nope', size: '9' })
    expect(parse('-p nope -e').errors).toEqual(['No preset: nope'])
    expect(parse('--must -p nope').errors).toEqual(['Option --must requires a value', 'No preset: nope'])
  })

  it('should still run the action of an option when it throws', () => {
    expect(parse('--save s -p nope').optionAction?.name).toBe('save')
    expect(parse('--help -p nope').optionAction?.name).toBe('help')
  })

  it('should return the plugin builder', () => {
    new Command('x').use((cmd, pluginBuilder) => {
      expect(
        pluginBuilder.transformInput((given) => {
          return [...given]
        })
      ).toBe(pluginBuilder)
      return cmd
    })
  })

  it('should hand a transform the command that the command line is for', () => {
    const seen: string[] = []
    const cli = new Command('x').addCommand('sub').use(
      transforming((given, cmd) => {
        seen.push(cmd.name)
        return [...given]
      })
    )
    cli.parseArgv(['sub'])
    cli.parseArgv([])
    expect(seen).toEqual(['sub', 'x'])
  })

  it('should be of the commands below too, the root first, each handed what the one before made', () => {
    const calls: string[] = []
    const { options } = new Command('y').addOption('-e, --ext [exts...]')
    const add = (name: string) => {
      return (given: readonly GivenOption[]) => {
        calls.push(name)
        return [...given, ...readOptions(['-e', name], options).given]
      }
    }
    const root = new Command('x')
      .addOption('-e, --ext [exts...]')
      .addCommand('sub', (sub) => {
        return sub.use(transforming(add('sub1'), add('sub2')))
      })
      .use(transforming(add('root1')))
      .use(transforming(add('root2')))
    expect(root.parseArgv(['sub', '-e', 'js']).opts).toMatchObject({
      ext: ['js', 'root1', 'root2', 'sub1', 'sub2'],
    })
    expect(calls).toEqual(['root1', 'root2', 'sub1', 'sub2'])
    expect(root.parseArgv([]).opts).toMatchObject({ ext: ['root1', 'root2'] })
  })
})
