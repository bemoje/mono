import type { Option } from '../../types/Option'
import type { OptionOptions } from '../../types/OptionOptions'
import type { OptionUsage } from '../../types/OptionUsage'
import { parseOptionFlags } from '../../parseOptionFlags'

/** Create an option descriptor from its flags (`-s, --long [<value>|[value]|<value...>|[value...]]`) and options */
export function createOption<Long extends string>(
  flags: OptionUsage<Long>,
  opts: Partial<OptionOptions> = {}
): Option {
  const ins = {} as Option

  const { short, long, name, argName } = parseOptionFlags<Long>(flags)

  ins.flags = flags
  ins.short = short
  ins.long = long
  ins.name = name
  ins.description = ''
  if (argName) {
    ins.type = 'string'
    ins.argName = argName
    if (flags.endsWith('>')) {
      if (flags.endsWith('...>')) {
        ins.required = true
        ins.variadic = true
      } else {
        ins.required = true
      }
    } else if (flags.endsWith(']') && flags.endsWith('...]')) {
      ins.variadic = true
      ins.defaultValue = (opts.defaultValue ?? []) as string[]
    }
  } else {
    ins.type = 'boolean'
  }

  // assign options
  for (const [key, value] of Object.entries(opts)) {
    if (value !== undefined) {
      Reflect.set(ins, key, value)
    }
  }

  // if defined, set environment variable as defaultValue
  if (ins.env && ins.defaultValue === undefined && typeof process.env[ins.env] === 'string') {
    ins.required = false
    ins.flags = ins.flags.replace('<', '[').replace('>', ']')
    if (ins.type === 'boolean') {
      ins.defaultValue = /^(t(rue)?|y(es)?|1)$/i.test(process.env[ins.env]!)
    } else if (ins.variadic) {
      ins.defaultValue = process.env[ins.env]!.replace(/\[]/, '')
        .split(',')
        .map((v) => v.trim())
    } else {
      ins.defaultValue = process.env[ins.env]!
    }
  }

  return ins
}
