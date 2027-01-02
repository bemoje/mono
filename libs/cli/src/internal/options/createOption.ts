import type { Option } from '../../types/Option'
import type { OptionOptions } from './OptionOptions'
import type { OptionUsage } from '../../types/OptionUsage'
import type { PluginApis } from '../../types/PluginApis'
import { filter } from '@bemoje/iter/filter'
import { parseOptionFlags } from '../../parseOptionFlags'

/**
 * Creates an option from its `flags` (`[-s, ]--long [<value>|[value]|<value...>|[value...]]`) and the other settings in
 * `opts`.
 *
 * @throws When the `flags` do not have this form, or when an option for numbers has a function that normalizes its
 * values.
 */
export function createOption<Long extends string, P extends PluginApis>(
  flags: OptionUsage<Long>,
  opts: Partial<OptionOptions<P>> = {}
): Option {
  const { short, long, name, argName } = parseOptionFlags<Long>(flags)
  const option: Option = { flags, short, long, name, description: '', ...valueTraits(flags, argName) }
  Object.assign(
    option,
    filter(opts, (value) => {
      return value !== undefined
    })
  )
  if (option.type === 'number' && option.normalizeValue) {
    throw new Error(`Cannot add option ${flags}: a number option takes no normalizeValue`)
  }
  return option
}

function valueTraits(
  flags: string,
  argName: string | undefined
): Pick<Option, 'type' | 'argName' | 'required' | 'variadic' | 'defaultValue'> {
  if (!argName) {
    return { type: 'boolean' }
  }
  const isVariadic = flags.endsWith('...>') || flags.endsWith('...]')
  if (flags.endsWith('>')) {
    return { type: 'string', argName, required: true, ...(isVariadic && { variadic: true }) }
  }
  return isVariadic ? { type: 'string', argName, variadic: true, defaultValue: [] } : { type: 'string', argName }
}
