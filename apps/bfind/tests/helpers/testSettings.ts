import type { IndexBuild } from '../../src/actions/buildIndex/IndexBuild'

/** What a build of a test goes by: nothing ignored and the PATH not indexed, with what the test sets. */
export function testSettings(settings: Partial<IndexBuild['settings']> = {}): IndexBuild['settings'] {
  return {
    include: [],
    includePATH: false,
    ignore: [],
    ignoreRegex: [],
    ...settings,
  }
}
