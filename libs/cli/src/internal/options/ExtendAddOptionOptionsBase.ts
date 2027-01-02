import type { Arguments } from '../../types/Arguments'
import type { Option } from '../../types/Option'
import type { OptionActionHandler } from '../../types/OptionActionHandler'
import type { Options } from '../../types/Options'
import type { Plugins } from '../../types/Plugins'
import type { Simplify } from 'type-fest'
import type { SubCommands } from '../../types/SubCommands'

type OptionOptionsBase<P extends Plugins> = Omit<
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
  | 'routeArgumentsHere'
  | 'normalizeValue'
  | 'defaultValue'
  | 'choices'
  | 'addsToDefault'
  | 'listEndsBefore'
  | 'action'
> & {
  /** as that of an option, typed with the plugins of the command it is added to */
  action?: OptionActionHandler<Arguments, Options, SubCommands, P>
}

/** The options of an option, with the fields that only some kinds of option take */
export type ExtendAddOptionOptionsBase<T extends object, P extends Plugins> = Simplify<OptionOptionsBase<P> & T>
