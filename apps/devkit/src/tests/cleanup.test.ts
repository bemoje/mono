import { cleanupAction } from '../commands/cleanup'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(cleanupAction.name, () => {
  it.todo('should delete the empty files, replace the em dashes, and only then write the lib indexes')
  it.todo('should write no index that exports a file the same run deleted')
  it.todo('should delete the empty files of the workspaces only, not one outside them, in node_modules or in dist')
  it.todo('should replace the em dash with a hyphen in every file git lists, also outside the workspaces')
  it.todo('should skip a file that git lists and that is not on disk, and a folder')
  it.todo('should fail on any other error than a file that is not there')
  it.todo('should handle a path with a character outside ASCII, as git lists it with -z')
  it.todo('should leave a file that is not UTF-8 text unchanged')
  it.todo('should leave a file with no em dash unchanged and name only the files it edited or deleted')
})
