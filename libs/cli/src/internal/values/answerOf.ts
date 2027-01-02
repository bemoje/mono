import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import type { ValueSource } from '../../types/ValueSource'
import { choiceError } from './choiceError'
import { toError } from '@bemoje/fn/toError'

/**
 * Asks a value source for the value of an option on a command, and then normalizes and checks the value as a typed one.
 * What the source throws is given back as an error.
 */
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

// a value has the right type before the option gets to check it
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
  // a value of another type stays one, so it is still found after this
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
