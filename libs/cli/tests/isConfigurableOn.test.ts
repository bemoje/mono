import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findOption } from '../src/findOption'
import { isConfigurableOn } from '../src/isConfigurableOn'
import { it } from 'vitest'

// app adds the option; its subcommand off has the subcommand on, which has leaf
const app = (hideOnRoot?: boolean) => {
  return new Command('app').addOption('--debug', { hideFromConfig: hideOnRoot }).addCommand('off', (off) => {
    return off.overrideOption('debug', { hideFromConfig: true }).addCommand('on', (on) => {
      return on.overrideOption('debug', { hideFromConfig: false }).addCommand('leaf')
    })
  })
}

const configurableAt = (hideOnRoot?: boolean) => {
  const root = app(hideOnRoot)
  const { off } = root.commands
  const { on } = off.commands
  return [root, off, on, on.commands.leaf].map((cmd) => {
    return isConfigurableOn(findOption(cmd, 'debug')!, cmd)
  })
}

describe(isConfigurableOn.name, () => {
  it('should be true, except where the option is hidden from the config', () => {
    expect(configurableAt()).toEqual([true, false, true, true])
  })

  it('should be false, also where a command below shows it, for an option that the declaring command hides', () => {
    expect(configurableAt(true)).toEqual([false, false, false, false])
    const overridden = app()
    overridden.overrideOption('debug', { hideFromConfig: true })
    const { on } = overridden.commands.off.commands
    expect(isConfigurableOn({ long: 'debug' }, on)).toBe(false)
  })

  it('should be false for a built-in option, or one that the command does not have', () => {
    const root = app()
    expect(isConfigurableOn(findOption(root, 'help')!, root)).toBe(false)
    expect(isConfigurableOn({ long: 'nope' }, root)).toBe(false)
  })
})
