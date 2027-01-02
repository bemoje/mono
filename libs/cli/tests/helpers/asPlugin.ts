import type { ICommand } from '../../src/types/ICommand'
import type { ValueSource } from '../../src/types/ValueSource'

/** The plugin that adds the value source to the command, and nothing else. */
export function asPlugin(
  source: ValueSource
): <C extends ICommand>(cmd: C, pluginBuilder: { addValueSource: (source: ValueSource) => unknown }) => C {
  return (cmd, pluginBuilder) => {
    pluginBuilder.addValueSource(source)
    return cmd
  }
}
