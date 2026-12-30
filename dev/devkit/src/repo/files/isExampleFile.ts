import { hasExtnamePrefix } from './hasExtnamePrefix'
import repo from '../../../../../repo.config.ts'

/** Whether a file is named as an example of a lib. */
export function isExampleFile(filepath: string): boolean {
  return hasExtnamePrefix(filepath, repo.extnamePrefixes.example)
}
