import type { IndexBuild } from '../../src/actions/buildIndex/IndexBuild'

/** What a build of a test goes by: nothing ignored, case ignored and the PATH not indexed, with what the test sets. */
export function testSettings(settings: Partial<IndexBuild['settings']> = {}): IndexBuild['settings'] {
  return {
    rootdirs: [],
    rootdirsIncludePath: false,
    ignoreDirpathsRegex: [],
    ignoreDirpathsGlob: [],
    ignoreDirnamesRegex: [],
    ignoreDirnamesGlob: [],
    ignoreFilepathsRegex: [],
    ignoreFilepathsGlob: [],
    ignoreFilenamesRegex: [],
    ignoreFilenamesGlob: [],
    ignoreFileExtensionsRegex: [],
    ignoreFileExtensionsGlob: [],
    caseInsensitive: true,
    ...settings,
  }
}
