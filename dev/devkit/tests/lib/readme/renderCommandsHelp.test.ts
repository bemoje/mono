import { Command } from '@bemoje/cli/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { renderCommandsHelp } from '../../../src/lib/readme/renderCommandsHelp'

describe(renderCommandsHelp.name, () => {
  const toolWithPlugin = () => {
    const tool = new Command('tool')
      .addCommand('b | build', (cmd) => {
        return cmd.addCommand('all', (sub) => {
          return sub.setSummary('Build all.')
        })
      })
      .addCommand('secret', (cmd) => {
        return cmd.setHideFromHelp().addCommand('deeper', (sub) => {
          return sub
        })
      })
    // as a plugin adds its command
    return tool.beforeRead(() => {
      tool.addCommand('config', (cmd) => {
        return cmd
      })
    })
  }

  it('should head the help of each command, in the order of the tree, without the hidden and what is below them', () => {
    const headings = renderCommandsHelp(toolWithPlugin()).match(/^### .*$/gm)

    expect(headings).toEqual(['### `tool`', '### `tool build`', '### `tool build all`', '### `tool config`'])
  })

  it('should render without colors, at the same width in every terminal', () => {
    const columns = process.stdout.columns
    const isTTY = process.stdout.isTTY
    Object.assign(process.stdout, { columns: 20, isTTY: true })
    const words = 'word '.repeat(23).trim()
    const help = renderCommandsHelp(new Command('tool').setSummary(words))
    Object.assign(process.stdout, { columns, isTTY })

    expect(help).toContain(`\n${words}\n`)
    expect(help).not.toContain('\u001b')
  })
})
