import type { Option } from '../../types/Option'
import type { ValueSource } from '../../types/ValueSource'

// of the choices and of the values of a default list
const MAX_ITEMS_SHOWN = 5

/** What the help says of an option or an argument: its description, and in brackets what more there is to know. */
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
  // also where the value is none here, as a default of another platform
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

// the value, unless a source of it hides it, and the names of those sources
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

// an empty text would show as nothing
function defaultText(value: unknown): string {
  if (value === '') {
    return '""'
  }
  // as it is written: no backslash twice, as of a path or a regex
  return Array.isArray(value) ? `[${cutShort(value).join(',')}]` : String(value)
}
