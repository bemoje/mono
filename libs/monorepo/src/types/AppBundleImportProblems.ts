/** What `getAppBundleImportProblems` returns. Both lists are empty when the bundle can be published. */
export interface AppBundleImportProblems {
  /** Workspaces of the repo that the bundle imports, where it should carry them. */
  notBundled: string[]
  /** Packages that the bundle imports and that the published package.json does not list. */
  unlisted: string[]
}
