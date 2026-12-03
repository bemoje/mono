import { SemanticExtnamePrefix } from '@bemoje/monorepo/SemanticExtnamePrefix'
import fs from 'fs-extra'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { glob } from 'glob'
import { hasExtnamePrefix } from '@bemoje/monorepo/hasExtnamePrefix'
import { isTestFile } from '@bemoje/monorepo/isTestFile'
import strip from 'strip-comments'

/**
 * Calculates the total lines of code in the workspaces by category.
 */
export async function getLinesOfCode() {
  const folders = getWorkspaces().map((workspace) => workspace.relativePath)
  const ts = (await glob(folders.map((folder) => `${folder}/{src,examples}/**/*.ts`))).filter(
    // A temp file by the prefix the lib knows; the playground by the name of a file or a folder. Not by being private:
    // a new lib is private too until it is published, and its code counts
    (p) => !hasExtnamePrefix(p, SemanticExtnamePrefix.temp) && !/[./\\]playground[./\\]/.test(p)
  )
  const source = countLines(ts.filter((p) => !isTestFile(p) && !/[./\\](examples|benchmark)[./\\]/.test(p)))
  const test = countLines(ts.filter((p) => isTestFile(p)))
  const examples = countLines(ts.filter((p) => /[./\\](examples|benchmark)[./\\]/.test(p)))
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
      .map((line: string) => line.trim())
      .filter(Boolean)
    return compact.length
  })
  const files = paths.length
  const lines = arr.reduce((a, b) => a + b, 0)
  return { files, lines }
}
