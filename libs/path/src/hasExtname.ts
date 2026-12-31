import type { Arrayable } from 'type-fest'
import { bindArg } from '@bemoje/fn/bindArg'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'

/**
 * Checks if a file path has any of the specified file extensions.
 * An extension is case-sensitive, with or without its leading dot (`'ts'`, `'.ts'`, `'d.ts'`); an empty one matches nothing.
 */
export function hasExtname(filepath: string, extnames: Readonly<Arrayable<string>>): boolean {
  const alternatives = [extnames].flat(2).map(stripLeadingDot).filter(Boolean).map(escapeRegExp)
  return alternatives.length > 0 && new RegExp(`[.](${alternatives.join('|')})$`).test(filepath)
}

hasExtname.js = bindArg(hasExtname, 1, ['js', 'mjs', 'jsx', 'cjs'])
hasExtname.json = bindArg(hasExtname, 1, ['json', 'jsonc'])
hasExtname.yaml = bindArg(hasExtname, 1, ['yaml', 'yml'])
hasExtname.markdown = bindArg(hasExtname, 1, ['md', 'markdown'])
hasExtname.ts = bindArg(hasExtname, 1, ['ts', 'mts', 'tsx'])

function stripLeadingDot(extname: string): string {
  return extname.replace(/^[.]/, '')
}
