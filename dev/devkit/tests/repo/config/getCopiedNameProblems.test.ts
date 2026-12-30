import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCopiedNameProblems } from '../../../src/repo/config/getCopiedNameProblems'
import { getRepoTags } from '../../../src/repo/config/getRepoTags'
import { it } from 'vitest'

describe(getCopiedNameProblems.name, () => {
  it('should find no file that writes a name of repo.config.ts otherwise, in this repo', () => {
    expect(getCopiedNameProblems(getRepoTags().tags)).toEqual([])
  })

  it.todo('should name .vscode/settings.json when its search does not leave out what a tool writes, as yarn.lock')
  it.todo('should name .vscode/settings.json when its pattern of folders does not name every kind')
  it.todo('should name package.json when its postinstall sets another folder of git hooks')
  it.todo('should name package.json when its work script starts another file')
  it.todo('should name .gitignore when it does not ignore .env')
  it.todo('should name .gitignore when it does not ignore the source of the playground, .work or the worktrees')
  it.todo('should name .vscode/settings.json when its schemas do not name a tsconfig file or package.json')
  it.todo('should name .yarnrc.yml when it loads another plugin')
  it.todo('should name tsconfig.json when it does not leave out the playground or the temp files')
})
