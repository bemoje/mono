import { filesTagged } from '@bemoje/tags/filesTagged'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { isTagged } from '@bemoje/tags/isTagged'
import { loadRepoIndex } from './repoReport'
import strip from 'strip-comments'
import upath from 'upath'

/**
 * Calculates the total lines of code in the workspaces by category, by the tags of repo.config.ts: of the TypeScript
 * of a workspace's source and examples (`ts`, any of `source` and `example`), without temp files and the playground
 * (`temp`, `playground`), the tests (`test`), the examples (`example`, `benchmark`), and the source, the rest. Not by
 * being private: a new lib is private too until it is published, and its code counts.
 *
 * @throws {Error} When the repo has no repo.config.ts, with what it is for.
 */
export async function getLinesOfCode() {
  const root = getRepoRootDirpath()
  const index = await loadRepoIndex(root)
  const ts = filesTagged(index, 'ts', { or: ['source', 'example'] }, '!temp', '!playground')
  const has = (file: string, ...names: string[]) => {
    return names.some((name) => {
      return isTagged(index.tags, file, name)
    })
  }
  const isExample = (file: string) => {
    return has(file, 'example', 'benchmark')
  }
  const lines = (files: string[]) => {
    return countLines(
      files.map((file) => {
        return upath.join(root, file)
      })
    )
  }
  const source = lines(
    ts.filter((file) => {
      return !has(file, 'test') && !isExample(file)
    })
  )
  const test = lines(
    ts.filter((file) => {
      return has(file, 'test')
    })
  )
  const examples = lines(
    ts.filter((file) => {
      return isExample(file)
    })
  )
  const total = {
    files: source.files + test.files + examples.files,
    lines: source.lines + test.lines + examples.lines,
  }
  return { source, test, examples, total }
}

function countLines(paths: string[]) {
  const arr = paths.flatMap((p) => {
    const code = fs.readFileSync(p, 'utf8')
    const noComments = strip(code, { block: true, line: true })
    const compact = noComments
      .split('\n')
      .map((line: string) => {
        return line.trim()
      })
      .filter(Boolean)
    return compact.length
  })
  const files = paths.length
  const lines = arr.reduce((a, b) => {
    return a + b
  }, 0)
  return { files, lines }
}
