import repo from '../../../../../repo.config.ts'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { exampleCodeOf } from '../examples/exampleCodeOf'
import fs from 'fs-extra'
import { globSync } from 'glob'
import { renderExamplesInDeclaration } from './renderExamplesInDeclaration'
import { toError } from '@bemoje/fn/toError'

/**
 * Writes the examples of a lib into the declaration files of its build, as the
 * package has no example files.
 *
 * @returns Why it could not write one: none when it wrote all.
 */
export async function writeExamplesIntoDeclarations(workspace: Workspace): Promise<string[]> {
  const codeOf = (name: string) => {
    const file = `${workspace.examplesDir}/${name}.${repo.extnamePrefixes.example}.ts`
    const filepath = workspace.absolute(file)
    if (!fs.existsSync(filepath)) {
      return
    }
    try {
      return exampleCodeOf(fs.readFileSync(filepath, 'utf8'))
    } catch (error) {
      throw new Error(`${file}: ${toError(error).message}`, { cause: error })
    }
  }
  const files = globSync('**/*.d.ts', { cwd: workspace.absolute(workspace.buildDir), absolute: true })
  const problems: string[] = []
  for (const file of files) {
    const rendered = renderExamplesInDeclaration(await fs.readFile(file, 'utf8'), codeOf)
    problems.push(...rendered.problems)
    await fs.writeFile(file, rendered.text)
  }
  return problems
}
