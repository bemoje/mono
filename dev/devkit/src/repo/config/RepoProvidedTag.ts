/**
 * The tags that devkit provides, by what it knows of the repo, each with what it means: repo.config.ts does not
 * write them, and names each as any tag (`getRepoTags`). Each is globs,
 * made when the config is read from the files it is read from: `ignored` from the .gitignore of the root (so a tool says
 * `'!ignored'`, and planning a task asks git nothing), the workspaces from the `workspaces` of the root package.json and
 * the package.json of each. Whether git holds a file is no tag: it is a list of files (`listRepoFiles`).
 */
export const RepoProvidedTag = {
  ignored: 'what the .gitignore of the root leaves out',
  root: 'in no workspace',
  workspace: 'in a workspace: in a folder that the `workspaces` of the root package.json name',
  lib: 'in a lib (`<lib>`)',
  app: 'in an app (`<app>`)',
  dev: 'in a dev workspace (`<dev>`): run from its source, never built or published',
  private: 'in a workspace whose package.json says `"private": true`, which is not published',
  published: 'in a workspace that is published: its package.json does not say `"private": true`',
} as const
export type RepoProvidedTag = keyof typeof RepoProvidedTag
