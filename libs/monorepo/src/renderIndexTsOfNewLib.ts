import { renderLines } from './internal/renderLines'

/**
 * The src/index.ts of a new lib, as `dk cleanup` writes it for a lib that exports nothing: a module, and not an empty
 * file, which `dk cleanup` would delete.
 */
export function renderIndexTsOfNewLib(): string {
  return renderLines(['export {}'])
}
