import { WorkspaceFolder } from '../workspace/WorkspaceFolder'
import { hasExtnamePrefix } from './hasExtnamePrefix'
import { hasParentDirname } from '@bemoje/path/hasParentDirname'

/**
 * Whether the file is a source file: located in a 'src' directory and without a semantic extname prefix.
 * So not a test file, example file, declaration file etc.
 */
export function isSourceFile(filepath: string): boolean {
  return hasParentDirname(filepath, WorkspaceFolder.src) && !hasExtnamePrefix(filepath)
}
