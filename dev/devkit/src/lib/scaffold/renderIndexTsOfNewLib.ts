import { renderLines } from './renderLines'

/**
 * The index file of a new lib, as the cleanup of the repo writes it for a lib that exports nothing: a module, and not an
 * empty file, which the cleanup would delete.
 */
export function renderIndexTsOfNewLib(): string {
  return renderLines(['export {}'])
}
