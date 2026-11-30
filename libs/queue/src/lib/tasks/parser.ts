/**
 * How a task's command-line arguments become its function's arguments (design 4.3). The runner asks a task only through
 * `TaskParser`, and depends on no command-line library. This file has the interface, the parser of a task that takes no
 * arguments, and a plain parser of the tool's own: positionals in order, a variadic one last, boolean, string and
 * number options, `--no-<flag>`, `--name=value`, `-h` and `--help`. It is strict: whatever it does not expect is an
 * error.
 */
import type { TaskArguments } from './plainData'

/**
 * What a parser makes of a task's command-line arguments: the task's arguments, the errors in them, or that help was
 * asked.
 */
export type ParseOutcome<Arguments extends TaskArguments> =
  | { readonly taskArguments: Arguments }
  | { readonly errorMessages: readonly string[] }
  | { readonly helpRequested: true }

/**
 * A parser turns a task's command-line arguments into the arguments its function is called with, and gives the task's
 * help text. A task declares one in `parser`: `plainParser`, `cliCommandParser`, or any object of this shape.
 */
export interface TaskParser<Arguments extends TaskArguments> {
  parse(commandLineArguments: readonly string[]): ParseOutcome<Arguments>
  help(): string
}

/** The parser of a task that takes no command-line arguments: any argument given is an error. */
export const noArgumentsParser: TaskParser<[]> = {
  parse: (commandLineArguments) => {
    if (commandLineArguments.length === 0) {
      return { taskArguments: [] }
    }
    if (commandLineArguments.some(isHelpFlag)) {
      return { helpRequested: true }
    }
    return {
      errorMessages: [
        `it takes no arguments, and was given ${commandLineArguments.map((argument) => JSON.stringify(argument)).join(' ')}`,
      ],
    }
  },
  help: () => 'It takes no arguments.',
}

const isHelpFlag = (argument: string) => argument === '-h' || argument === '--help'

/**
 * A positional argument of the plain parser: one required command-line argument, or (`isVariadic`, the last one) every
 * command-line argument left, as an array.
 */
export interface PositionalDefinition {
  readonly name: string
  readonly description?: string
  readonly isVariadic?: boolean
}

/**
 * An option of the plain parser: a flag (`valueType: 'boolean'`, false unless given) or one that takes a value
 * (`string` or `number`), which `isRequired` makes required.
 */
export interface OptionDefinition {
  readonly valueType: 'boolean' | 'string' | 'number'
  readonly shortFlag?: string
  readonly description?: string
  readonly isRequired?: boolean
}

type Simplify<T> = { [K in keyof T]: T[K] } & {}

/** The positionals' types: a string each, an array of them for the variadic one. */
export type PositionalArgumentValues<P extends readonly PositionalDefinition[]> = {
  -readonly [K in keyof P]: P[K] extends { readonly isVariadic: true } ? string[] : string
}

type ValueOf<S extends OptionDefinition> = S['valueType'] extends 'boolean'
  ? boolean
  : S['valueType'] extends 'number'
    ? number
    : string
type IsAlwaysPresent<S extends OptionDefinition> = S extends
  | { readonly valueType: 'boolean' }
  | { readonly isRequired: true }
  ? true
  : false

/** The options object: a flag always there (false unless given), a required option always, any other optional. */
export type OptionValues<O extends Readonly<Record<string, OptionDefinition>>> = Simplify<
  { -readonly [K in keyof O as IsAlwaysPresent<O[K]> extends true ? K : never]: ValueOf<O[K]> } & {
    -readonly [K in keyof O as IsAlwaysPresent<O[K]> extends true ? never : K]?: ValueOf<O[K]>
  }
>

/** The arguments a plain parser of this spec gives: its positionals in order, then its options object (P3). */
export type PlainParserArguments<
  P extends readonly PositionalDefinition[],
  O extends Readonly<Record<string, OptionDefinition>>,
> = [...PositionalArgumentValues<P>, OptionValues<O>]

/** Whether a variadic positional stands anywhere but last. */
type HasVariadicBeforeLast<P extends readonly PositionalDefinition[]> = P extends readonly [
  infer Head,
  ...infer Tail extends readonly PositionalDefinition[],
]
  ? Tail extends readonly []
    ? false
    : Head extends { readonly isVariadic: true }
      ? true
      : HasVariadicBeforeLast<Tail>
  : false

/** What a plain parser is made from. Option keys are camelCase and written kebab-case: `dryRun` is `--dry-run`. */
export interface PlainParserDefinition<
  P extends readonly PositionalDefinition[],
  O extends Readonly<Record<string, OptionDefinition>>,
> {
  readonly positionals?: P &
    (HasVariadicBeforeLast<P> extends true ? { readonly 'a variadic positional must be last': never } : unknown)
  readonly options?: O
}

const toKebabCase = (key: string) => key.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/**
 * Makes a plain parser: positionals in order, a variadic one last (zero or more arguments), then the options as one
 * object. It is strict: an unknown option, a missing value, a missing required positional or option, an argument too
 * many and an option given twice are errors, all of them collected. `--` ends the options: every argument after it is a
 * positional.
 */
export function plainParser<
  const P extends readonly PositionalDefinition[] = readonly [],
  const O extends Readonly<Record<string, OptionDefinition>> = Readonly<Record<never, OptionDefinition>>,
>(spec: PlainParserDefinition<P, O>): TaskParser<PlainParserArguments<P, O>> {
  const positionals: readonly PositionalDefinition[] = spec.positionals ?? []
  const options: Readonly<Record<string, OptionDefinition>> = spec.options ?? {}
  positionals.forEach((one, i) => {
    if (one.isVariadic && i < positionals.length - 1) {
      throw new Error(`${one.name}: a variadic positional must be last`)
    }
  })
  const optionsByLongFlag = new Map(
    Object.entries(options).map(([key, option]) => [toKebabCase(key), { key, option }])
  )
  const optionsByShortFlag = new Map(
    Object.entries(options).flatMap(([key, option]) =>
      option.shortFlag ? [[option.shortFlag, { key, option }] as const] : []
    )
  )

  const parse = (commandLineArguments: readonly string[]): ParseOutcome<PlainParserArguments<P, O>> => {
    const errors: string[] = []
    const givenOptionValues: Record<string, string | number | boolean> = {}
    const positionalArguments: string[] = []
    let isAfterDoubleDash = false
    for (let i = 0; i < commandLineArguments.length; i++) {
      const argument = commandLineArguments[i] ?? ''
      if (isAfterDoubleDash || !argument.startsWith('-') || argument === '-' || /^-\d/.test(argument)) {
        positionalArguments.push(argument)
        continue
      }
      if (argument === '--') {
        isAfterDoubleDash = true
        continue
      }
      if (isHelpFlag(argument)) {
        return { helpRequested: true }
      }
      const isLongFlag = argument.startsWith('--')
      const [rawName = '', inline] = isLongFlag ? splitOnce(argument.slice(2)) : [argument.slice(1), undefined]
      const isNegated = isLongFlag && rawName.startsWith('no-') && !optionsByLongFlag.has(rawName)
      const matchedOption = isLongFlag
        ? optionsByLongFlag.get(isNegated ? rawName.slice(3) : rawName)
        : optionsByShortFlag.get(rawName)
      if (!matchedOption) {
        errors.push(`unknown option ${argument}`)
        continue
      }
      const { key, option } = matchedOption
      const flag = isLongFlag ? `--${toKebabCase(key)}` : `-${rawName}`
      if (Object.hasOwn(givenOptionValues, key)) {
        errors.push(`${flag} is given twice`)
        continue
      }
      if (option.valueType === 'boolean') {
        if (inline === undefined) {
          givenOptionValues[key] = !isNegated
        } else if (inline === 'true' || inline === 'false') {
          givenOptionValues[key] = (inline === 'true') !== isNegated
        } else {
          errors.push(`${flag} is a flag: it takes true or false, not ${JSON.stringify(inline)}`)
        }
        continue
      }
      if (isNegated) {
        errors.push(`unknown option ${argument}: --no- is only for a flag`)
        continue
      }
      let value = inline
      if (value === undefined) {
        const next = commandLineArguments[i + 1]
        if (next === undefined || (next.startsWith('-') && !/^-\d/.test(next))) {
          errors.push(`${flag} needs a value`)
          continue
        }
        value = next
        i++
      }
      if (option.valueType === 'number') {
        const number = Number(value)
        if (value.trim() === '' || !Number.isFinite(number)) {
          errors.push(`${flag} takes a number, not ${JSON.stringify(value)}`)
        } else {
          givenOptionValues[key] = number
        }
      } else {
        givenOptionValues[key] = value
      }
    }
    const taskArguments: (string | string[])[] = []
    for (const one of positionals) {
      if (one.isVariadic) {
        taskArguments.push(positionalArguments.splice(0))
      } else {
        const argument = positionalArguments.shift()
        if (argument === undefined) {
          errors.push(`missing <${one.name}>`)
        } else {
          taskArguments.push(argument)
        }
      }
    }
    if (positionalArguments.length) {
      errors.push(
        `${positionalArguments.length === 1 ? 'an argument' : 'arguments'} too many: ${positionalArguments.join(' ')}`
      )
    }
    const values: Record<string, string | number | boolean> = {}
    for (const [key, option] of Object.entries(options)) {
      const value = givenOptionValues[key]
      if (value !== undefined) {
        values[key] = value
      } else if (option.valueType === 'boolean') {
        values[key] = false
      } else if (option.isRequired) {
        errors.push(`missing --${toKebabCase(key)}`)
      }
    }
    if (errors.length) {
      return { errorMessages: errors }
    }
    return matchPositionals(taskArguments, values, spec)
  }

  return { parse, help: () => helpText(positionals, options) }
}

/**
 * The parsed command-line arguments as the spec's type. The shapes were made from the same spec just above: a string
 * for each positional, an array for the variadic one, a value of its kind for each option givenOptionValues, false for
 * a flag not givenOptionValues and an error for a required one missing, so what is left for the compiler is only to
 * follow that, which it cannot do through a loop. This one step is checked again here at run time, shape by shape.
 */
function matchPositionals<
  P extends readonly PositionalDefinition[],
  O extends Readonly<Record<string, OptionDefinition>>,
>(
  taskArguments: readonly (string | string[])[],
  values: Readonly<Record<string, string | number | boolean>>,
  spec: PlainParserDefinition<P, O>
): ParseOutcome<PlainParserArguments<P, O>> {
  const all = [...taskArguments, values]
  if (isPlainParserArguments(all, spec)) {
    return { taskArguments: all }
  }
  return {
    errorMessages: [
      'the command-line arguments did not parse into the shape the parser declares (a bug of the parser)',
    ],
  }
}

function isPlainParserArguments<
  P extends readonly PositionalDefinition[],
  O extends Readonly<Record<string, OptionDefinition>>,
>(all: readonly unknown[], spec: PlainParserDefinition<P, O>): all is PlainParserArguments<P, O> {
  const positionals: readonly PositionalDefinition[] = spec.positionals ?? []
  if (all.length !== positionals.length + 1) {
    return false
  }
  const fits = positionals.every((one, i) => {
    const value = all[i]
    return one.isVariadic
      ? Array.isArray(value) && value.every((item) => typeof item === 'string')
      : typeof value === 'string'
  })
  const values = all[positionals.length]
  if (!fits || typeof values !== 'object' || values === null) {
    return false
  }
  return Object.entries(spec.options ?? {}).every(([key, option]) => {
    const value: unknown = Object.getOwnPropertyDescriptor(values, key)?.value
    if (value === undefined) {
      return option.valueType !== 'boolean' && !option.isRequired
    }
    return option.valueType === 'string' ? typeof value === 'string' : typeof value === option.valueType
  })
}

function splitOnce(text: string): [string, string | undefined] {
  const index = text.indexOf('=')
  return index < 0 ? [text, undefined] : [text.slice(0, index), text.slice(index + 1)]
}

function helpText(
  positionals: readonly PositionalDefinition[],
  options: Readonly<Record<string, OptionDefinition>>
): string {
  const rows = (items: [string, string][]) => {
    const width = Math.max(...items.map(([term]) => term.length))
    return items.map(([term, text]) => `  ${term.padEnd(width)}  ${text}`.trimEnd())
  }
  const usage = [
    ...positionals.map((one) => (one.isVariadic ? `[${one.name}...]` : `<${one.name}>`)),
    ...(Object.keys(options).length ? ['[options]'] : []),
  ]
  const lines = [`Usage: ${usage.join(' ') || '(no arguments)'}`]
  if (positionals.length) {
    lines.push('', 'Arguments:')
    lines.push(
      ...rows(
        positionals.map((one) => [one.isVariadic ? `[${one.name}...]` : `<${one.name}>`, one.description ?? ''])
      )
    )
  }
  const optionRows: [string, string][] = Object.entries(options).map(([key, option]) => {
    const value = option.valueType === 'boolean' ? '' : option.valueType === 'number' ? ' <number>' : ' <value>'
    const short = option.shortFlag ? `-${option.shortFlag}, ` : '    '
    const said = [option.description ?? '', option.isRequired ? '(required)' : ''].filter(Boolean).join(' ')
    return [`${short}--${toKebabCase(key)}${value}`, said]
  })
  optionRows.push(['-h, --help', 'Show this help'])
  lines.push('', 'Options:', ...rows(optionRows))
  return lines.join('\n')
}
