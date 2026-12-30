/**
 * The tags that devkit provides, by what it knows of the repo, each with what it means: the repo config does not
 * write them, and names each as any tag. Each is globs, made when the config is read: the ignored files from the
 * .gitignore of the root (so a tool leaves them out by a tag, and git is not asked), the workspaces from the list in
 * the root package.json. Whether git holds a file is no tag: it is a list of files.
 */
export const RepoProvidedTag = {
  ignored: 'left out by the ignore file of git in the root',
  workspace: 'in a workspace: in a directory that the `workspaces` of the root manifest name',
  lib: 'in a lib (`<lib>`)',
  app: 'in an app (`<app>`)',
  dev: 'in a dev workspace (`<dev>`): run from its source, never built or published',
} as const
export type RepoProvidedTag = keyof typeof RepoProvidedTag
