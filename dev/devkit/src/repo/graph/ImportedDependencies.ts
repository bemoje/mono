/**
 * What a set of files depends on.
 */
export interface ImportedDependencies {
  /** Packages in node_modules, mapped to a caret range of the installed version. */
  external: Record<string, string>
  /** Of the external ones, the packages that the files import only for their types (`import type`). */
  typeOnly: string[]
  /** Node built-in modules, without the 'node:' prefix. */
  builtin: string[]
  /** Package names of other workspaces of the repo. */
  internal: string[]
}
