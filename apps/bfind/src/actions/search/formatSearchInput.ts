import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from './SearchOptions'

/**
 * The options of `bfind search` as they are typed in its prompt (`parseSearchInput`): the terms of `--path` first,
 * then the other options given, by their short flags.
 */
export function formatSearchInput(options: Option[], opts: SearchOptions): string {
  const words = [...(opts.path ?? [])]
  for (const option of options) {
    const value = (opts as Record<string, unknown>)[option.name]
    const flag = option.short ? `-${option.short}` : `--${option.long}`
    if (option.name === 'path' || !value || (Array.isArray(value) && !value.length)) {
      continue
    }
    words.push(flag, ...(Array.isArray(value) ? (value as string[]) : []))
  }
  return words.length ? `${words.join(' ')} ` : ''
}
