import type { Stats } from 'node:fs'
import type { WalkDirectoryOptions } from './types/WalkDirectoryOptions'
import type { WalkDirectoryOptionsWithStats } from './types/WalkDirectoryOptionsWithStats'
import type { WalkDirectoryOptionsWithoutStats } from './types/WalkDirectoryOptionsWithoutStats'
import { createLoopDetector } from './createLoopDetector'
import fs from 'node:fs'
import { ifReadable } from './internal/ifReadable'
import path from 'node:path'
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

type Place = { realpath: string; depth: number }

// Each path with its stats, a directory before what is in it
function pathsBelow(root: string, options: WalkDirectoryOptions): Map<string, Stats> {
  const { maxDepth, filter, followSymlinks } = options
  const found = new Map<string, Stats>()
  // the depth each directory was listed at: links lead to one more than once
  const listedAt = new Map<string, number>()
  const isLoop = createLoopDetector(root)
  const rootStats = fs.lstatSync(root)
  const realpathOf = (fspath: string) => {
    return ifReadable(() => {
      return fs.realpathSync.native(fspath)
    })
  }
  const realRoot = (followSymlinks && rootStats.isDirectory() && realpathOf(root)) || root
  const asGiven = (realpath: string) => {
    return isWithin(realRoot, realpath) ? path.join(root, realpath.slice(realRoot.length)) : realpath
  }

  const placesIn = ({ realpath, depth }: Place, stats: Stats): Place[] => {
    const before = listedAt.get(realpath)
    const isTooDeep = maxDepth && depth >= maxDepth
    // again only where a depth limit let less of it be walked the last time
    const isListed = before !== undefined && (!maxDepth || before <= depth)
    const dirpath = asGiven(realpath)
    if (isTooDeep || isListed || isLoop(dirpath, stats)) {
      return []
    }
    listedAt.set(realpath, depth)
    const read = () => {
      return fs.readdirSync(dirpath)
    }
    // the directory itself, unlike one below it, is not left out in silence
    const names = depth ? ifReadable(read) : read()
    if (!names?.length || (filter && !filter(upath.normalizeSafe(dirpath), upath.basename(dirpath)))) {
      return []
    }
    return names.map((name) => {
      return { realpath: path.join(realpath, name), depth: depth + 1 }
    })
  }

  const placesFrom = (place: Place, stats: Stats): Place[] => {
    if (stats.isDirectory()) {
      return placesIn(place, stats)
    }
    const target = followSymlinks && stats.isSymbolicLink() && realpathOf(place.realpath)
    return target ? [{ realpath: target, depth: place.depth }] : []
  }

  if (!rootStats.isDirectory()) {
    found.set(root, rootStats)
  }
  // not by recursion, which a deep tree would overflow
  const pending = placesFrom({ realpath: realRoot, depth: 0 }, rootStats).reverse()
  while (pending.length) {
    const place = pending.pop()!
    const fspath = asGiven(place.realpath)
    const stats = ifReadable(() => {
      return fs.lstatSync(fspath)
    })
    if (stats) {
      found.set(fspath, stats)
      for (const next of placesFrom(place, stats).reverse()) {
        pending.push(next)
      }
    }
  }
  return found
}

function isWithin(dirpath: string, fspath: string): boolean {
  const below = dirpath.endsWith(path.sep) ? dirpath : dirpath + path.sep
  return fspath === dirpath || fspath.startsWith(below)
}
