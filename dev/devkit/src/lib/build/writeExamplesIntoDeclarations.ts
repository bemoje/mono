import repo from '../../../../../repo.config.ts'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { exampleCodeOf } from '../examples/exampleCodeOf'
import fs from 'fs-extra'
import { globSync } from 'glob'
import { renderExamplesInDeclaration } from './renderExamplesInDeclaration'
import { resolveInWorkspace } from './resolveInWorkspace'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

/**
 * Writes the examples of a lib into the declaration files of its build, as the
 * package has no example files.
 *
 * @returns Why it could not write one: none when it wrote all.
 */
export async function writeExamplesIntoDeclarations(workspace: Workspace): Promise<string[]> {
  const codeOf = (name: string) => {
    const file = `${workspace.examplesDir}/${name}.${repo.extnamePrefixes.example}.ts`
    if (!fs.existsSync(workspace.absolute(file))) {
      return
    }
    const { source, problem } = resolveInWorkspace(workspace, upath.relative(workspace.path, file))
    if (problem) {
      throw new Error(problem)
    }
    try {
      return exampleCodeOf(fs.readFileSync(source, 'utf8'))
    } catch (error) {
      throw new Error(`${file}: ${toError(error).message}`, { cause: error })
    }
  }
  const files = globSync('**/*.d.ts', { cwd: workspace.absolute(workspace.buildDir), absolute: true })
  const problems: string[] = []
  for (const file of files) {
    const rendered = renderExamplesInDeclaration(await fs.readFile(file, 'utf8'), codeOf)
    problems.push(...rendered.problems)
    await fs.writeFile(resolveWritable(workspace.absolute(workspace.path), file), rendered.text)
  }
  return problems
}
