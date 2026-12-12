import { SemanticExtnamePrefix } from '../SemanticExtnamePrefix'

/**
 * The semantic extname prefixes of the files in a lib's src that no build publishes: tests, example files, benchmarks,
 * configs and temp files. Every prefix but `d`: a declaration file in src is part of the types that are built.
 */
export const NOT_PUBLISHED_PREFIXES = Object.values(SemanticExtnamePrefix).filter(
  (prefix) => {return prefix !== SemanticExtnamePrefix.d}
)
