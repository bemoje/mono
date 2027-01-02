import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import type { ValueSource } from '../../types/ValueSource'
import { choiceError } from './choiceError'
import { toError } from '@bemoje/fn/toError'

/** What a source answers for an option of a command, taken and checked as a typed value is. */
export function answerOf(
  source: ValueSource,
  option: Option,
  cmd: ICommand
): { value: Options[string]; error?: string } {
  const messageFrom = (why: string) => {
    return `Invalid option value ${option.flags} from ${source.name}: ${why}`
  }
  try {
    const value = normalized(option, source.valueFor(option, cmd))
    const why =
      value === undefined
        ? undefined
        : (typeError(option, value) ?? choiceError(value, option.choices) ?? assertionError(option, value))
    return { value, error: why && messageFrom(why) }
  } catch (error) {
    return { value: undefined, error: messageFrom(toError(error).message) }
  }
}

// what the option says of it, asked of a value that is of its kind
function assertionError({ assertSourceValue }: Option, value: NonNullable<Options[string]>): string | undefined {
  try {
    assertSourceValue?.(value)
    return undefined
  } catch (error) {
    return toError(error).message
  }
}

function normalized({ normalizeValue }: Option, value: Options[string]): Options[string] {
  if (!normalizeValue || value === undefined) {
    return value
  }
  const normalizedOne = (one: unknown) => {
    if (typeof one !== 'string') {
      return one
    }
    try {
      return normalizeValue(one)
    } catch (error) {
      throw new Error(`Got \`${one}\`. ${toError(error).message}`, { cause: error })
    }
  }
  // each value keeps its type, or has the wrong one before and after
  return (Array.isArray(value) ? value.map(normalizedOne) : normalizedOne(value)) as Options[string]
}

function typeError({ type, variadic }: Option, value: NonNullable<Options[string]>): string | undefined {
  const isOfType =
    Array.isArray(value) === !!variadic &&
    [value].flat().every((one) => {
      return typeof one === type && (typeof one !== 'number' || Number.isFinite(one))
    })
  return isOfType ? undefined : `Got \`${value}\`. Expected a ${variadic ? 'list of ' : ''}${type}.`
}
