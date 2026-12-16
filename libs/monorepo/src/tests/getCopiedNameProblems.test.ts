import { describe } from 'vitest'
import { getCopiedNameProblems } from '../getCopiedNameProblems'
import { it } from 'vitest'

describe(getCopiedNameProblems.name, () => {
  it.todo('should find no problem in this repo')
  it.todo(
    'should name package.json when its workspaces are not the folders of kinds, and not when they are, in any order'
  )
  it.todo(
    'should name tsconfig.json when it extends another file than tsconfig.paths.json, and not when it extends that'
  )
  it.todo(
    'should name tsconfig.json when its tsBuildInfoFile is outside the cache, or not there, and not when it is in it'
  )
  it.todo(
    'should name tsconfig.json for each build folder that its exclude leaves in, and not when it leaves both out'
  )
  it.todo('should name each path of tsconfig.paths.json that is not the entry file of a lib, and not one that is')
  it.todo(
    'should name the tsconfig.json of a workspace that extends another file than that of the root, and not one that extends it'
  )
  it.todo('should leave out the tsconfig.json of a workspace that extends nothing, or is not there')
  it.todo(
    'should name .gitignore for each of the builds, the cache and the installed packages that git does not ignore, and not when it ignores them'
  )
  it.todo('should say in each problem the file, the key, what the file writes and what repo.config.ts says')
})
