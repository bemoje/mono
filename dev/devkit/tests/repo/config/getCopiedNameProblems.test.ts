import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCopiedNameProblems } from '../../../src/repo/config/getCopiedNameProblems'
import { getRepoTags } from '../../../src/repo/config/getRepoTags'
import { it } from 'vitest'

describe(getCopiedNameProblems.name, () => {
  it('should find no file that writes a name of repo.config.ts otherwise, in this repo', () => {
    expect(getCopiedNameProblems(getRepoTags().tags)).toEqual([])
  })

  it.todo(
    'should name .vscode/settings.json when its search does not leave out the builds, the cache or node_modules'
  )
  it.todo('should name .vscode/settings.json when its pattern of folders does not name every kind')
  it.todo('should name package.json when its postinstall sets another folder of git hooks')
  it.todo('should name package.json when a gate is handed another folder of scripts')
  it.todo('should name .gitignore when it does not ignore .env')
})
