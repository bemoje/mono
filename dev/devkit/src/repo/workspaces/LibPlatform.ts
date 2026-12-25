/**
 * Where a lib is meant to run, as it declares in its package.json (`"devkit": { "platform": "node" }`, see
 * `Workspace.platform`).
 * - `node`: on node only.
 * - `neutral`: anywhere, in a browser too: it reaches no node built-in and needs none of node's types
 *   (`getLibNodeTies`).
 */
export type LibPlatform = 'node' | 'neutral'
