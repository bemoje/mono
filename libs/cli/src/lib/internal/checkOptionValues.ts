import type { Option } from '../../types/Option'
import { isOptionLike } from './isOptionLike'

/** What one of the checks below gives back: the words to keep, and how many words of argv it read */
type Checked = { keep: string[]; read: number }

/** Errors and the names of the options they are about, which the checks below add to */
type Report = { errors: string[]; invalid: Set<string> }

/**
 * Check, before node's parseArgs sees them, the options in argv (normalized: long names camelCased) against what they
 * take, which parseArgs in its non-strict mode does not do. Returns argv without the words that are wrong, the errors
 * for them, and the names of the options they named.
 *
 * - an option that takes a value, given without one (at the end, or followed by another option or `--`), is an
 *   error, where parseArgs would make it `true` or take the next option as its value; an optional variadic option
 *   (`[values...]`) may be given without values and is then an empty array, and so may an option with an
 *   `implicitValue`, which is then its value
 * - a boolean flag given a value with `=` is an error, where parseArgs would make it that string
 * - `--no-<name>` of an option that takes a value is an error, where parseArgs would make it `false`
 * - `-s=value` of a short option that takes a value gives it `value`, where parseArgs would give it `=value`
 */
export function checkOptionValues(
  argv: string[],
  options: Option[]
): { argv: string[]; errors: string[]; invalid: Set<string> } {
  const out: string[] = []
  const report: Report = { errors: [], invalid: new Set() }

  for (let i = 0; i < argv.length; i++) {
    const word = argv[i]
    if (word === '--') {
      out.push(...argv.slice(i))
      break
    }
    const { keep, read } = word.startsWith('--')
      ? checkLong(word, argv[i + 1], options, report)
      : isOptionLike(word)
        ? checkShort(word, argv[i + 1], options, report)
        : { keep: [word], read: 1 }
    out.push(...keep)
    i += read - 1
  }

  return { argv: out, ...report }
}

/** Whether an option must be given a value: any that takes one, but an optional variadic one and one with an implicit value */
function needsValue(def: Option): boolean {
  return def.type === 'string' && !(def.variadic && !def.required) && def.implicitValue === undefined
}

/** The word that gives an option its implicit value */
function withImplicitValue(def: Option): string {
  return `--${def.name}=${def.implicitValue}`
}

/** Whether the word after an option is no value for it */
function isNoValue(next: string | undefined): boolean {
  return next === undefined || isOptionLike(next)
}

/** Report an option that takes a value, given without one */
function reportMissingValue(def: Option, report: Report): void {
  report.errors.push(`Option --${def.long} requires a value`)
  report.invalid.add(def.name)
}

/** Check a word `--name`, `--name=value` or `--no-name` */
function checkLong(word: string, next: string | undefined, options: Option[], report: Report): Checked {
  const eq = word.indexOf('=')
  const name = eq === -1 ? word.slice(2) : word.slice(2, eq)
  const def = options.find((o) => o.name === name)
  const negated = !def && name.startsWith('no-') ? options.find((o) => o.name === name.slice(3)) : undefined

  if (def?.type === 'boolean' && eq !== -1) {
    report.errors.push(`Option --${def.long} does not take a value: --${def.long}${word.slice(eq)}`)
    report.invalid.add(def.name)
    return { keep: [], read: 1 }
  }
  if (negated?.type === 'string') {
    report.errors.push(`Option --${negated.long} takes a value and cannot be negated: --no-${negated.long}`)
    report.invalid.add(negated.name)
    return { keep: [], read: 1 }
  }
  if (def?.type !== 'string' || eq !== -1) {
    return { keep: [word], read: 1 }
  }
  if (!isNoValue(next)) {
    return { keep: [word, next!], read: 2 }
  }
  if (needsValue(def)) {
    reportMissingValue(def, report)
    return { keep: [], read: 1 }
  }
  return { keep: [def.implicitValue === undefined ? word : withImplicitValue(def)], read: 1 }
}

/** Check a short flag, or a cluster of them: the first that takes a value takes the rest of the word, or the next one */
function checkShort(word: string, next: string | undefined, options: Option[], report: Report): Checked {
  for (let j = 1; j < word.length; j++) {
    const def = options.find((o) => o.short === word[j])
    if (def?.type !== 'string') {
      continue
    }
    const before = j > 1 ? [word.slice(0, j)] : []
    if (j < word.length - 1) {
      return word[j + 1] === '='
        ? { keep: [...before, `--${def.name}${word.slice(j + 1)}`], read: 1 }
        : { keep: [word], read: 1 }
    }
    if (!isNoValue(next)) {
      return { keep: [word, next!], read: 2 }
    }
    if (needsValue(def)) {
      reportMissingValue(def, report)
      return { keep: before, read: 1 }
    }
    return { keep: def.implicitValue === undefined ? [word] : [...before, withImplicitValue(def)], read: 1 }
  }
  return { keep: [word], read: 1 }
}
