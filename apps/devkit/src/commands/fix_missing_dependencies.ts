/* eslint-disable complexity */

import type { Logger } from '@mono/node'
import { confirmPrompt } from '@mono/terminal'
import cp from 'child_process'
import { createDependencyGraph } from '@mono/monorepo'
import fs from 'fs-extra'
import { getImportsRecursively } from '@mono/monorepo'
import { glob } from 'glob'
import { toCwdRelative } from '@mono/path'
import { toError } from '@mono/node'
import { uniq } from 'es-toolkit'

/**
 * Checks for missing dependencies in the workspace and suggests commands to add them.
 * It scans the 'libs' and 'apps' directories for entry points (main.ts or index.ts) and analyzes their imports.
 * If it finds any missing dependencies that are not listed in package.json, it prompts the user to run the suggested commands to add them.
 */
export async function fixMissingDependencies(
  wsPaths: string[],
  opts: { yes?: boolean; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const wsDirpaths = new Set(
    (wsPaths.length ? wsPaths : await glob(['apps/devkit', 'apps/package-runner', 'libs/*'])).map(toCwdRelative)
  )

  // const target = new Map<string, Map<string, Array<string>>>()

  const staged = new Set<string>()
  const commands = [] as string[]
  const addCommand = (cmd: string) => {
    logger.info(cmd)
    commands.push(cmd)
  }

  const dirs = ['libs', 'apps']

  // Analyzed once for the whole repo, instead of once per workspace.
  const graph = await createDependencyGraph()

  for (const dir of dirs) {
    const basename = dir === 'apps' ? 'main.ts' : 'index.ts'

    for (const ws of fs.readdirSync(dir)) {
      if (ws === 'playground') {
        continue
      }
      if (!wsDirpaths.has(`${dir}/${ws}`)) {
        continue
      }

      const entryPoint = `${dir}/${ws}/src/${basename}`
      if (!fs.existsSync(entryPoint)) {
        continue
      }

      const imports = await getImportsRecursively([entryPoint], { graph })
      const { external, internal } = imports.local

      const pkg = fs.readJsonSync(`${dir}/${ws}/package.json`)

      for (let dep of internal) {
        dep = dep.split('/').slice(0, 2).join('/')
        if (!pkg.dependencies?.[dep] && !pkg.devDependencies?.[dep]) {
          addCommand(`yarn workspace ${pkg.name} add ${dep} -D`)
          staged.add(`${dir}/${ws}/package.json`)
        }
      }

      for (const dep of Object.keys(external)) {
        if (!pkg.dependencies?.[dep] && !pkg.devDependencies?.[dep]) {
          if (dep.startsWith('@types/') || dep === 'type-fest') {
            addCommand(`yarn workspace ${pkg.name} add ${dep}@${external[dep]} -D`)
          } else {
            addCommand(`yarn workspace ${pkg.name} add ${dep}@${external[dep]}`)
          }
          staged.add(`git add ${dir}/${ws}/package.json`)
        }
      }
    }

    if (opts.addToStaged) {
      commands.push(...staged)
    }

    if (opts.yes || (await confirmPrompt('Run the above commands to fix missing dependencies?'))) {
      for (const cmd of uniq(commands)) {
        try {
          cp.execSync(cmd, { stdio: 'inherit' })
        } catch (error) {
          console.error(toError(error).message)
        }
      }
    }
  }
}
