import type TypeScript from 'typescript'
import { createRequire } from 'node:module'

let loaded: typeof TypeScript | undefined

/**
 * Loads the typescript package at the first call, and gives the same one after. It takes about 0.4 s to load, and a
 * program that imports a function of this library that parses a file mostly never calls it. It is loaded with
 * `require`, so that the functions that parse stay synchronous. A CommonJS bundle of this library needs
 * `import.meta.url` (tsup: `shims`).
 */
export function loadTypescript(): typeof TypeScript {
  loaded ??= createRequire(import.meta.url)('typescript') as typeof TypeScript
  return loaded
}
