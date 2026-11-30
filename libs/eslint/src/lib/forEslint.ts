/**
 * The types this package's plugin and config entries are offered under. They say what ESLint's own config type
 * (`Linter.Config`) asks for and nothing more, so an entry goes into a typed config with no cast. A rule keeps its
 * full typescript-eslint type where it is declared: that type does not fit ESLint's, which is why presets written
 * with typescript-eslint usually need `as Linter.Config[]` where they are used. ESLint itself is not imported here,
 * so the package does not depend on a version of it.
 */

/** A rule as ESLint's config type asks for it: what `create` is given, and what its listeners take, is ESLint's own. */
export interface RuleForEslint {
  meta?: object
  create: (context: never) => Record<string, ((...args: any[]) => void) | undefined>
}

/** A plugin as ESLint's config type asks for it. */
export interface PluginForEslint {
  meta: { name: string; version?: string }
  rules: Record<string, RuleForEslint>
}

/** One entry of a flat config that registers a plugin and turns rules of it on. */
export interface ConfigForEslint {
  name?: string
  plugins: Record<string, PluginForEslint>
  rules: Record<string, 'error'>
}

/**
 * A rule written with typescript-eslint, as the type ESLint's config asks for. The one cast of this package: the two
 * rule types differ only in the node types their listeners name (a listener of typescript-eslint takes its own node
 * types, and in 8.57 its catch-all listener takes `never`), never in what runs.
 */
export const ruleForEslint = (rule: { meta?: object; create: (context: never) => object }): RuleForEslint =>
  rule as unknown as RuleForEslint
