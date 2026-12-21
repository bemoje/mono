/** What `yarn dk build` selects besides the workspaces it is given: every lib and app, every lib, every app. */
export interface BuildKindOptions {
  all?: boolean
  allLibs?: boolean
  allApps?: boolean
}
