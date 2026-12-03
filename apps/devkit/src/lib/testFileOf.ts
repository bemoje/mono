import { SemanticExtnamePrefix } from '@bemoje/monorepo/SemanticExtnamePrefix'
import upath from 'upath'

/** The name of the test of a file, beside it: `index.ts` is tested by `index.test.ts` (`SemanticExtnamePrefix`). */
export function testFileOf(file: string): string {
  const extname = upath.extname(file)
  return `${file.slice(0, -extname.length)}.${SemanticExtnamePrefix.test}${extname}`
}
