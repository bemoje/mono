/**
 * The names of what a set of modules depends on, each sorted and without duplicates.
 */
export interface DependencySummary {
  /** Node built-in modules, without the 'node:' prefix. */
  builtin: string[]
  /** Package names of dependencies in node_modules. */
  external: string[]
  /** Of the external ones, those that every import of the modules takes only types of (`import type`). */
  typeOnly: string[]
  /** Package names of other workspaces of the repo. */
  internal: string[]
}
