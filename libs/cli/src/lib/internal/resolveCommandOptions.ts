import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'

/** An option as it applies to a command, and the option as it was added, which a hook is kept by */
export type ResolvedOption = { option: Option; source: Option }

/**
 * The options that apply to a command: those of the root first, then of each command down to it. A built-in option
 * gives way: an option with its long name replaces it, and an option with its short flag leaves it its long name only
 * (as a copy: the option of the ancestor is not changed), whichever of the two was added first. Of two built-ins with
 * one long name, the nearer counts.
 */
export function resolveCommandOptions(cmd: ICommand): ResolvedOption[] {
  let resolved: ResolvedOption[] = []
  for (const command of getCommandAndAncestors(cmd).reverse()) {
    for (const source of command.options) {
      if (source.builtin && resolved.some((r) => r.option.long === source.long && !r.source.builtin)) {
        continue
      }
      resolved = resolved.filter((r) => r.option.long !== source.long)
      if (source.builtin) {
        const taken = source.short !== undefined && resolved.some((r) => r.option.short === source.short)
        resolved.push({ option: taken ? withoutShort(source) : source, source })
      } else {
        resolved = resolved.map((r) =>
          source.short !== undefined && r.option.short === source.short
            ? { option: withoutShort(r.option), source: r.source }
            : r
        )
        resolved.push({ option: source, source })
      }
    }
  }
  return resolved
}

/** A copy of an option that keeps only its long name */
function withoutShort(option: Option): Option {
  return { ...option, short: undefined, flags: `--${option.long}` }
}
