import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDeclaredOptions } from '../src/getDeclaredOptions'
import { it } from 'vitest'

describe(getDeclaredOptions.name, () => {
  it('should give the options added to the command alone, each as it holds on it', () => {
    const app = new Command('app').addOption('--debug').addCommand('sub', (cmd) => {
      return cmd
        .addOption('--ext [exts...]')
        .overrideOption('debug', { hideFromHelp: true })
        .overrideOption('ext', { group: 'g' })
    })
    expect(getDeclaredOptions(app.commands.sub)).toEqual([expect.objectContaining({ long: 'ext', group: 'g' })])
  })
})
