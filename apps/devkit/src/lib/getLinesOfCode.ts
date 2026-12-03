import { SemanticExtnamePrefix } from '@bemoje/monorepo/SemanticExtnamePrefix'
import fs from 'fs-extra'
import { getWorkspaceExamplesDirpath } from '@bemoje/monorepo/getWorkspaceExamplesDirpath'
import { getWorkspaceSrcDirpath } from '@bemoje/monorepo/getWorkspaceSrcDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { glob } from 'glob'
import { hasExtnamePrefix } from '@bemoje/monorepo/hasExtnamePrefix'
import { isTestFile } from '@bemoje/monorepo/isTestFile'
import strip from 'strip-comments'

/**
 * Calculates the total lines of code in the workspaces by category: source, tests, and examples, which are the files
 * of a workspace's examples folder (`getWorkspaceExamplesDirpath`) and the example and benchmark files of its source,
 * by their prefix.
 */
export async function getLinesOfCode() {
  const workspaces = getWorkspaces()
  const examplesDirpaths = workspaces.map((workspace) => `${getWorkspaceExamplesDirpath(workspace, 'root')}/`)
  const folders = workspaces.flatMap((workspace) => [
    getWorkspaceSrcDirpath(workspace, 'root'),
    getWorkspaceExamplesDirpath(workspace, 'root'),
  ])
  const ts = (
    await glob(
      folders.map((folder) => `${folder}/**/*.ts`),
      { posix: true }
    )
  ).filter(
    // A temp file by the prefix the lib knows; the playground by the name of a file or a folder. Not by being private:
    // a new lib is private too until it is published, and its code counts
    (p) => !hasExtnamePrefix(p, SemanticExtnamePrefix.temp) && !/[./\\]playground[./\\]/.test(p)
  )
  const isExample = (p: string) =>
    examplesDirpaths.some((dirpath) => p.startsWith(dirpath)) ||
    hasExtnamePrefix(p, [SemanticExtnamePrefix.example, SemanticExtnamePrefix.benchmark])
  const source = countLines(ts.filter((p) => !isTestFile(p) && !isExample(p)))
  const test = countLines(ts.filter((p) => isTestFile(p)))
  const examples = countLines(ts.filter((p) => isExample(p)))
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
