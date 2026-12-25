import repo from '../../../../../repo.config.ts'
import { hasExtnamePrefix } from '../files/hasExtnamePrefix'
import { hasParentDirname } from '@bemoje/path/hasParentDirname'

/**
 * Whether the file is a source file: located in a 'src' directory and without a semantic extname prefix.
 * So not a test file, example file, declaration file etc.
 */
export function isSourceFile(filepath: string): boolean {
  return hasParentDirname(filepath, repo.workspace.src) && !hasExtnamePrefix(filepath)
}
