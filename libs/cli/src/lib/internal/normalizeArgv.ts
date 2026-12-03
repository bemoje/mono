import type { Option } from '../../types/Option'

/** Map long option names (kebab-case) to their camelCased equivalents in argv, up to the `--` that ends the options */
export function normalizeArgv(argv: string[], options: Option[]): string[] {
  const end = argv.includes('--') ? argv.indexOf('--') : argv.length
  const head = argv.slice(0, end)
  for (const o of options) {
    if (o.long === o.name) {
      continue
    }
    for (let i = 0; i < head.length; i++) {
      const a = head[i]
      if (a === `--${o.long}` || a.startsWith(`--${o.long}=`)) {
        head[i] = `--${o.name}${a.slice(2 + o.long.length)}`
      } else if (a === `--no-${o.long}`) {
        head[i] = `--no-${o.name}`
      }
    }
  }
  return head.concat(argv.slice(end))
}
