import type { ConfigProblem } from './ConfigProblem'
import { convertIgnorePatternToMinimatch } from '@eslint/config-helpers'
import fs from 'node:fs'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * The files that an ignore file in the repo root names (.gitignore), as minimatch globs from the root: for a tool that
 * takes a list of globs to leave out. Its lines are read as ESLint's `includeIgnoreFile` reads them (trimmed, without
 * blank lines and comments), and each is turned into a glob by the converter ESLint uses for them
 * (`convertIgnorePatternToMinimatch`), which puts `**\/` in front exactly where the ignore file means any depth: a
 * pattern means the same here as to ESLint. A folder pattern (`dist/`) names what is in it (`**\/dist/**`); a pattern
 * that may name a file or a folder names both (`*.temp.*` and `*.temp.*\/**`).
 *
 * A list of globs to leave out cannot take anything back, so a pattern with a leading `!` is folded into the pattern
 * before it that it takes one name back from: `.env.*` then `!.env.yarn` is `**\/.env.!(yarn)`. Empty when there is
 * no such file. It never throws for what the file says: a pattern with a leading `!` that cannot be folded so is left
 * out, which leaves out more and not less, with a problem (`ConfigProblem`) that names its line.
 *
 * @param file - The ignore file, as a path from the root.
 */
export function readIgnoreFileGlobs(file: string): { globs: string[]; problems: ConfigProblem[] } {
  const filepath = upath.join(getRepoRootDirpath(), file)
  if (!fs.existsSync(filepath)) {
    return { globs: [], problems: [] }
  }
  const lines = fs
    .readFileSync(filepath, 'utf8')
    .split(/\r?\n/)
    .map((line, index) => {
      return { pattern: line.trim(), key: `line ${index + 1}` }
    })
    .filter(({ pattern }) => {
      return pattern && !pattern.startsWith('#')
    })
  const globs: string[] = []
  const problems: ConfigProblem[] = []
  for (const { pattern, key } of lines) {
    const glob = convertIgnorePatternToMinimatch(pattern)
    if (pattern.startsWith('!')) {
      const index = globs.findLastIndex((one) => {
        return foldedInto(one, glob.slice(1)) !== undefined
      })
      if (index < 0) {
        problems.push({
          file,
          key,
          message: `${file}: ${key}: ${pattern} takes back what no pattern before it names as <start>*, which a list of globs to leave out cannot say. It is left out.`,
        })
        continue
      }
      globs[index] = foldedInto(globs[index], glob.slice(1))!
      globs[index + 1] = `${globs[index]}/**`
    } else if (glob.endsWith('/')) {
      globs.push(`${glob}**`)
    } else {
      globs.push(glob, `${glob}/**`)
    }
  }
  return { globs: [...new Set(globs)], problems }
}

/** `<start>*` with one name taken back: `<start>!(<rest>)`, when `name` is `<start><rest>` and the rest is a name. */
function foldedInto(glob: string, name: string): string | undefined {
  const start = glob.slice(0, -1)
  const rest = name.slice(start.length)
  return glob.endsWith('*') && !glob.endsWith('/**') && name.startsWith(start) && /^[\w.-]+$/.test(rest)
    ? `${start}!(${rest})`
    : undefined
}
