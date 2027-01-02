/**
 * Gives the name of an option for its long flag: `'dry-run'` becomes `'dryRun'`. Capitals in the flag stay as they are,
 * so `'include-PATH'` becomes `'includePATH'`.
 */
export type CamelCase<Long extends string> = Long extends `${infer Word}-${infer Rest}`
  ? `${Word}${Capitalize<CamelCase<Rest>>}`
  : Long
