import { Command } from '@bemoje/cli/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { renderCommandList } from '../lib/renderCommandList'

describe(renderCommandList.name, () => {
  it('should list each command with its summary or the first line of its description, those below it nested', () => {
    const cli = new Command('tool')
      .addCommand('a | alpha', (cmd) => {
        return cmd.setSummary('Does alpha.').addCommand('b | beta', (sub) => {
          return sub.setDescription('Does beta.', 'More.')
        })
      })
      .addCommand('gamma', (cmd) => {
        return cmd.setHidden()
      })
      .addCommand('delta', (cmd) => {
        return cmd
      })
    expect(renderCommandList(cli)).toBe(
      ['- `alpha` - Does alpha.', '  - `beta` - Does beta.', '- `delta`'].join('\n')
    )
  })
})
