import { LINT_CACHE_FILE } from './LINT_CACHE_FILE'
import type { LintCache } from './LintCache'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import upath from 'upath'

/**
 * The lint cache of devkit: an empty one when the file is not there, cannot be read, is no JSON or is not of the shape
 * this code writes, so that every file is linted.
 */
export function readLintCache(): LintCache {
  const path = upath.join(getRepoRootDirpath(), LINT_CACHE_FILE)
  const empty: LintCache = { stamps: {} }
  try {
    const cache: unknown = fs.readJsonSync(path)
    return isLintCache(cache) ? cache : empty
  } catch {
    return empty
  }
}

function isLintCache(value: unknown): value is LintCache {
  return (
    isPlainObject(value) &&
    isRecordOf(value.stamps, isString) &&
    (value.imports === undefined || isLintImports(value.imports))
  )
}

function isLintImports(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    isRecordOf(value.imports, isStrings) &&
    isStrings(value.unknown) &&
    isRecordOf(value.hashes, isString)
  )
}

function isRecordOf(value: unknown, isEntry: (entry: unknown) => boolean): boolean {
  return isPlainObject(value) && Object.values(value).every(isEntry)
}

function isStrings(value: unknown): boolean {
  return Array.isArray(value) && value.every(isString)
}

function isString(value: unknown): boolean {
  return typeof value === 'string'
}
