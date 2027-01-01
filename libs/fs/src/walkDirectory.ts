import type { Stats } from 'node:fs'
import type { WalkDirectoryOptions } from './types/WalkDirectoryOptions'
import type { WalkDirectoryOptionsWithStats } from './types/WalkDirectoryOptionsWithStats'
import type { WalkDirectoryOptionsWithoutStats } from './types/WalkDirectoryOptionsWithoutStats'
import fs from 'node:fs'
import { isDeadPathError } from './isDeadPathError'
import { isUnreadableError } from './isUnreadableError'
import { isWithinItself } from './isWithinItself'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

/**
 * Walk a directory recursively and return an array of paths.
 */
export function walkDirectory(dirpath: string, options: WalkDirectoryOptionsWithoutStats): string[]

/**
 * Walk a directory recursively and return an array of [path: string, stats: Stats] tuples.
 */
export function walkDirectory(
  dirpath: string,
  options: WalkDirectoryOptionsWithStats
): [path: string, stats: Stats][]

/**
 * Walk a directory recursively: every path below it, each once. What cannot be read below it is left out, and one that
 * cannot be read itself throws. A path that is no directory gives itself.
 */
export function walkDirectory(
  dirpath: string,
  options: WalkDirectoryOptions
): string[] | [path: string, stats: Stats][] {
  const found = [...pathsBelow(path.resolve(upath.normalizeSafe(dirpath)), options)]
  const entries = found
    .filter(([_, stats]) => {
      return isOfKind(stats, options.only)
    })
    .map(([fspath, stats]): [string, Stats] => {
      return [upath.normalizeSafe(fspath), stats]
    })

  return options.stats
    ? entries
    : entries.map(([fspath]) => {
        return fspath
      })
}

function isOfKind(stats: Stats, only: WalkDirectoryOptions['only']): boolean {
  if (!only) {
    return true
  }
  return only === 'files' ? stats.isFile() : stats.isDirectory()
}

// Each path with its stats, a directory before what is in it
function pathsBelow(root: string, options: WalkDirectoryOptions): Map<string, Stats> {
  const { maxDepth, filter, followSymlinks } = options
  const found = new Map<string, Stats>()
  // the depth each directory was listed at: links lead to one more than once
  const listedAt = new Map<string, number>()

  const visit = (fspath: string, stats: Stats, depth: number): void => {
    if (stats.isDirectory()) {
      if (!maxDepth || depth < maxDepth) {
        list(fspath, depth)
      }
    } else if (followSymlinks && stats.isSymbolicLink()) {
      const target = ifThere(() => {
        return fs.realpathSync.native(fspath)
      })
      reach(target, depth)
    }
  }

  const reach = (fspath: string | undefined, depth: number): void => {
    const stats =
      fspath &&
      ifThere(() => {
        return fs.lstatSync(fspath)
      })
    if (stats) {
      found.set(fspath, stats)
      visit(fspath, stats, depth)
    }
  }

  const list = (dirpath: string, depth: number): void => {
    const before = listedAt.get(dirpath)
    // again only where a depth limit let less of it be walked the last time
    if ((before !== undefined && (!maxDepth || before <= depth)) || isWithinItself(dirpath)) {
      return
    }
    listedAt.set(dirpath, depth)
    const read = () => {
      return fs.readdirSync(dirpath)
    }
    // the directory itself, unlike one below it, is not left out in silence
    const names = depth ? ifThere(read) : read()
    if (!names?.length || (filter && !filter(upath.normalizeSafe(dirpath), upath.basename(dirpath)))) {
      return
    }
    for (const name of names) {
      reach(path.join(dirpath, name), depth + 1)
    }
  }

  const rootStats = fs.lstatSync(root)
  if (!rootStats.isDirectory()) {
    found.set(root, rootStats)
  }
  visit(root, rootStats, 0)
  return found
}

// What a call gives, nothing where its path leads nowhere or cannot be read
function ifThere<T>(call: () => T): T | undefined {
  try {
    return call()
  } catch (error) {
    const failure = toError(error)
    if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return undefined
  }
}
