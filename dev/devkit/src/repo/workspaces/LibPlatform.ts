/**
 * Where a lib is meant to run, as its package.json declares for devkit: on node only, or anywhere, in a browser too,
 * where it reaches no node built-in and needs none of node's types.
 */
export type LibPlatform = 'node' | 'neutral'
