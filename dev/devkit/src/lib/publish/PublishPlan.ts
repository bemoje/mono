/** What publishing would do with one workspace, as found before anything is published. */
export type PublishPlan =
  { status: 'private' } | { status: 'already on npm' } | { status: 'publish'; name: string; version: string }
