import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findConfigurableCommand } from '../src/findConfigurableCommand'
import { findOption } from '../src/findOption'
import { it } from 'vitest'

// the option is added to app, then app > off > on > leaf
const app = (hideOnRoot?: boolean) => {
  return new Command('app').addOption('--debug', { hideFromConfig: hideOnRoot }).addCommand('off', (off) => {
    return off.overrideOption('debug', { hideFromConfig: true }).addCommand('on', (on) => {
      return on.overrideOption('debug', { hideFromConfig: false }).addCommand('leaf')
    })
  })
}

const ownerAt = (hideOnRoot?: boolean) => {
  const root = app(hideOnRoot)
  const { off } = root.commands
  const { on } = off.commands
  return [root, off, on, on.commands.leaf].map((cmd) => {
    return findConfigurableCommand(findOption(cmd, 'debug')!, cmd)?.name
  })
}

describe(findConfigurableCommand.name, () => {
  it('should give the declaring command, except where the option is hidden from the config', () => {
    expect(ownerAt()).toEqual(['app', undefined, 'app', 'app'])
  })

  it('should give none, also where a command below shows it, for an option that the declaring command hides', () => {
    expect(ownerAt(true)).toEqual([undefined, undefined, undefined, undefined])
    const overridden = app()
    overridden.overrideOption('debug', { hideFromConfig: true })
    const { on } = overridden.commands.off.commands
    expect(findConfigurableCommand({ long: 'debug' }, on)).toBeUndefined()
  })

  it('should give none for a built-in option, or one that the command does not have', () => {
    const root = app()
    expect(findConfigurableCommand(findOption(root, 'help')!, root)).toBeUndefined()
    expect(findConfigurableCommand({ long: 'nope' }, root)).toBeUndefined()
  })
})
