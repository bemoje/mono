import repo from '../../../../../repo.config.ts'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { NOT_PUBLISHED_PREFIXES } from '../../repo/exports/NOT_PUBLISHED_PREFIXES'
import fs from 'fs-extra'
import { hasExtnamePrefix } from '../../repo/files/hasExtnamePrefix'
import { testFileOf } from './testFileOf'
import upath from 'upath'

/**
 * The type files of a lib that have no test of their name among the tests of its types, each with the test it lacks, as
 * paths from the root. Only a file with the test can tell: coverage does not see a type.
 */
export function getUntestedTypes(workspace: Workspace): { file: string; test: string }[] {
  const typesDir = upath.join(workspace.srcDir, repo.workspace.types)
  const testsDir = upath.join(workspace.testsDir, repo.workspace.types)
  const hasTests = fs.existsSync(workspace.absolute(testsDir))
  const tests = new Set(hasTests ? fs.readdirSync(workspace.absolute(testsDir)) : [])
  return fs
    .readdirSync(workspace.absolute(typesDir))
    .filter((name) => {
      return (
        name.endsWith('.ts') && !hasExtnamePrefix(name, NOT_PUBLISHED_PREFIXES) && !tests.has(testFileOf(name))
      )
    })
    .sort()
    .map((name) => {
      return { file: upath.join(typesDir, name), test: upath.join(testsDir, testFileOf(name)) }
    })
}
