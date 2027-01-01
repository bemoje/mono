import { Type } from '@sinclair/typebox'

/** open-repo's own settings of the config. */
export const ownSettings = {
  repoGlobs: Type.Array(Type.String(), {
    description:
      'Globs of the repo directories, such as ~/repos/* or C:/Users/me/repos/*: every directory they match is a repo. ~ at the start is the home directory.',
    default: [],
  }),
  ideLaunchCommand: Type.String({
    description:
      'The command that opens a repo, which gets the directory as its last argument. It may have arguments (code -n), and quotes around a path with spaces.',
    default: 'code',
  }),
}
