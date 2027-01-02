import type { ICommand } from '../../src/types/ICommand'
import type { ValueSource } from '../../src/types/ValueSource'

/** Creates a plugin that only adds this value source to the command. */
export function asPlugin(
  source: ValueSource
): <C extends ICommand>(cmd: C, pluginBuilder: { addValueSource: (source: ValueSource) => unknown }) => C {
  return (cmd, pluginBuilder) => {
    pluginBuilder.addValueSource(source)
    return cmd
  }
}
