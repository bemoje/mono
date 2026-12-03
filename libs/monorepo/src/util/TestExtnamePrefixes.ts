import { SemanticExtnamePrefix } from './SemanticExtnamePrefix'

/**
 * The semantic extname prefixes that mark a test suite: `x.test.ts` and `x.spec.ts` alike. The one place that says
 * which prefixes those are: `isTestFile` and the `includeTests` of `createDependencyGraph` ask it.
 */
export const TestExtnamePrefixes = [SemanticExtnamePrefix.test, SemanticExtnamePrefix.spec] as const
