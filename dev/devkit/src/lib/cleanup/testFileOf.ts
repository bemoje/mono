import repo from '../../../../../repo.config.ts'
import upath from 'upath'

/** The name of the test of a file: its own name, with the prefix of a test before its extname. */
export function testFileOf(file: string): string {
  const extname = upath.extname(file)
  return `${file.slice(0, -extname.length)}.${repo.extnamePrefixes.tests[0]}${extname}`
}
