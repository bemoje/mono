import type { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Presets } from './Presets'
import { addNamesOption } from './internal/addNamesOption'
import { saveCommandLine } from './internal/saveCommandLine'
import type * as example from '../examples/addPresetOptions.example'

/**
 * Gives a command the options of its presets: `-p, --presets <names...>`, whose presets are read where they are named,
 * after the default preset, and `-s, --save-preset <name>`, which saves the options of the command line and runs
 * nothing.
 *
 * @see {@link example}
 */
export function addPresetOptions<T extends ICommand>(cmd: T, presets: Presets): T {
  // every command is one: as this, what it takes and gives is no matter here
  const command = cmd as unknown as Command
  addNamesOption(command, Object.keys(presets.configIfReadable().presets))
  command.addOption('-s, --save-preset <name>', {
    description: 'Save the command line as a preset, and run nothing.',
    required: false,
    action: (ctx) => {
      // the action of an option runs only when it is given, here with a value
      saveCommandLine(presets, ctx.opts.savePreset as string, ctx)
    },
  })
  command.setOptionExpansion((given) => {
    return presets.expand(given)
  })
  return cmd
}
