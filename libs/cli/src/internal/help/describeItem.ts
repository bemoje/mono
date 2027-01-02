import type { Option } from '../../types/Option'
import type { ValueSource } from '../../types/ValueSource'

// this limits the choices, and the values of a default that is a list
const MAX_ITEMS_SHOWN = 5

/**
 * Gives what stands on the right of an option or an argument in the help: its description, then in brackets its
 * choices, its default and the flag that turns it off.
 */
export function describeItem(
  item: Pick<Option, 'description' | 'choices' | 'defaultValue' | 'defaultValueDescription' | 'addsToDefault'> & {
    sources?: readonly ValueSource[]
    negation?: string
  }
): string {
  const { description, choices, defaultValue, defaultValueDescription, addsToDefault, negation } = item
  const extras: string[] = []
  if (choices) {
    extras.push(`choices: ${cutShort(choices).join(', ')}`)
  }
  const isEmptyList = Array.isArray(defaultValue) && defaultValue.length === 0
  const isShown = defaultValue !== undefined && defaultValue !== false && !isEmptyList
  // a default can have a description and no value here, as one that depends on
  // the platform
  if (defaultValueDescription || isShown) {
    extras.push(`default: ${describeDefault(item)}`)
  }
  if (addsToDefault) {
    extras.push('adds to the default')
  }
  if (negation) {
    extras.push(`negate: ${negation}`)
  }
  if (!extras.length) {
    return description ?? ''
  }
  const inBrackets = `(${extras.join(', ')})`
  return description ? `${description} ${inBrackets}` : inBrackets
}

function cutShort(items: readonly unknown[]): readonly unknown[] {
  return items.length > MAX_ITEMS_SHOWN ? [...items.slice(0, MAX_ITEMS_SHOWN), '...'] : items
}

// when one source hides its value, only the names of the sources are shown
function describeDefault({
  defaultValue,
  defaultValueDescription,
  sources = [],
}: Parameters<typeof describeItem>[0]): string {
  const isHidden = sources.some(({ hidesValue }) => {
    return hidesValue
  })
  const names = sources.map(({ name }) => {
    return name
  })
  const value = isHidden ? [] : [defaultValueDescription || defaultText(defaultValue)]
  return [...value, ...(names.length ? [`from ${names.join(' and ')}`] : [])].join(' ')
}

// an empty text would not be seen
function defaultText(value: unknown): string {
  if (value === '') {
    return '""'
  }
  // the value is shown as it is, as an escaped path or regex would have each
  // backslash twice
  return Array.isArray(value) ? `[${cutShort(value).join(',')}]` : String(value)
}
