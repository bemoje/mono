import type { Option } from '../../types/Option'
import type { OptionOptions } from '../../types/OptionOptions'
import type { OptionUsage } from '../../types/OptionUsage'
import type { Plugins } from '../../types/Plugins'
import { filter } from '@bemoje/iter/filter'
import { parseOptionFlags } from '../../parseOptionFlags'

/** Create an option descriptor from its flags (`[-s, ]--long [<value>|[value]|<value...>|[value...]]`) and options */
export function createOption<Long extends string, P extends Plugins>(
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
