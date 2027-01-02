import type { Arguments } from '../../types/Arguments'
import type { Option } from '../../types/Option'
import type { OptionActionHandler } from '../../types/OptionActionHandler'
import type { Options } from '../../types/Options'
import type { PluginApis } from '../../types/PluginApis'
import type { Simplify } from 'type-fest'
import type { SubCommands } from '../../types/SubCommands'

type OptionOptionsBase<P extends PluginApis> = Omit<
  Option,
  | 'name'
  | 'required'
  | 'variadic'
  | 'type'
  | 'argName'
  | 'short'
  | 'long'
  | 'flags'
  | 'builtin'
  | 'implicitValue'
  | 'normalizeValue'
  | 'defaultValue'
  | 'choices'
  | 'addsToDefault'
  | 'action'
> & {
  /**
   * Runs in place of the action of the command when the option is typed, as `--help` does. Its context has the plugins
   * of the command that the option is added to.
   */
  action?: OptionActionHandler<Arguments, Options, SubCommands, P>
}

/** What can be set for every kind of option, together with the fields `T` that only some kinds have. */
export type ExtendAddOptionOptionsBase<T extends object, P extends PluginApis> = Simplify<OptionOptionsBase<P> & T>
