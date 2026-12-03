import type { RepoConfig } from './types/RepoConfig'

/**
 * Types the default export of a repo.config.ts, and gives it back as it is: the names of its tags are the keys of
 * `tags`, and a definition, a query or a `configuredBy` that names a tag that is neither one of them nor one devkit
 * provides (`RepoProvidedTag`) does not compile. It imports nothing when it runs, so a config file of a tool can import
 * repo.config.ts for nothing, and node can load it by stripping its types (devkit's built bundle does,
 * `findRepoConfig`). A query's `or` is written `{ or: [...] }`, which needs no import.
 */
export function defineRepoConfig<const Tag extends string>(config: RepoConfig<Tag>): RepoConfig<Tag> {
  return config
}
