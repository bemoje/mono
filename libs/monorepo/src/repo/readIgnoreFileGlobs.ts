import { convertIgnorePatternToMinimatch } from '@eslint/config-helpers'
import fs from 'node:fs'

/**
 * The files that an ignore file in the repo root names (.gitignore, .prettierignore), as minimatch globs from the root:
 * for a tool that takes a list of globs to leave out. Its lines are read as ESLint's `includeIgnoreFile` reads them
 * (trimmed, without blank lines and comments), and each is turned into a glob by the converter ESLint uses for them
 * (`convertIgnorePatternToMinimatch`), which puts `**\/` in front exactly where the ignore file means any depth: a
 * pattern means the same here as to ESLint. A folder pattern (`dist/`) names what is in it (`**\/dist/**`); a pattern
 * that may name a file or a folder names both (`*.temp.*` and `*.temp.*\/**`).
 *
 * A list of globs to leave out cannot take anything back, so a pattern with a leading `!` is folded into the pattern
 * before it that it takes one name back from: `.env.*` then `!.env.yarn` is `**\/.env.!(yarn)`. Empty when there is
 * no such file.
 *
 * @throws {Error} For a pattern with a leading `!` that cannot be folded so.
 */
export function readIgnoreFileGlobs(filepath: string): string[] {
  if (!fs.existsSync(filepath)) {
    return []
  }
  const patterns = fs
    .readFileSync(filepath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
  const globs: string[] = []
  for (const pattern of patterns) {
    const glob = convertIgnorePatternToMinimatch(pattern)
    if (pattern.startsWith('!')) {
      const index = globs.findLastIndex((one) => foldedInto(one, glob.slice(1)) !== undefined)
      if (index < 0) {
        throw new Error(
          `${filepath}: ${pattern} takes back what no pattern before it names as <start>*, which a list of globs to leave out cannot say`
        )
      }
      globs[index] = foldedInto(globs[index], glob.slice(1))!
      globs[index + 1] = `${globs[index]}/**`
    } else if (glob.endsWith('/')) {
      globs.push(`${glob}**`)
    } else {
      globs.push(glob, `${glob}/**`)
    }
  }
  return [...new Set(globs)]
}

/** `<start>*` with one name taken back: `<start>!(<rest>)`, when `name` is `<start><rest>` and the rest is a name. */
function foldedInto(glob: string, name: string): string | undefined {
  const start = glob.slice(0, -1)
  const rest = name.slice(start.length)
  return glob.endsWith('*') && !glob.endsWith('/**') && name.startsWith(start) && /^[\w.-]+$/.test(rest)
    ? `${start}!(${rest})`
    : undefined
}
