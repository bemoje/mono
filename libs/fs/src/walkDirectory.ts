import type { Stats } from 'fs-extra'
import type { WalkDirectoryOptions } from './types/WalkDirectoryOptions'
import type { WalkDirectoryOptionsWithStats } from './types/WalkDirectoryOptionsWithStats'
import type { WalkDirectoryOptionsWithoutStats } from './types/WalkDirectoryOptionsWithoutStats'
import type { WalkOptions } from 'walkdir'
import fs from 'fs-extra'
import upath from 'upath'
import walkdir from 'walkdir'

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
 * Walk a directory recursively.
 */
export function walkDirectory(
  dirpath: string,
  options: WalkDirectoryOptions
): string[] | [path: string, stats: Stats][] {
  dirpath = upath.normalizeSafe(dirpath)
  if (!options.stats && !options.only) {
    return walkdir
      .sync(dirpath, {
        ...convertToWalkdirOptions(options), //
        return_object: false,
      })
      .map((fspath) => {
        return upath.normalizeSafe(fspath)
      })
  }

  let entries = Object.entries(walkdir.sync(dirpath, convertToWalkdirOptions(options)))

  if (options.only === 'files') {
    entries = entries.filter(([_, stats]) => {
      return stats.isFile()
    })
  } else if (options.only === 'directories') {
    entries = entries.filter(([_, stats]) => {
      return stats.isDirectory()
    })
  }

  entries = entries.map(([fspath, stats]) => {
    return [upath.normalizeSafe(fspath), stats]
  })

  return options.stats
    ? entries
    : entries.map(([fspath]) => {
        return fspath
      })
}

function convertToWalkdirOptions(options: WalkDirectoryOptions): WalkOptions {
  const result: WalkOptions = { fs: fs, sync: true, return_object: true }
  if (options.maxDepth !== undefined) {
    result.max_depth = options.maxDepth
  }
  if (options.followSymlinks !== undefined) {
    result.follow_symlinks = options.followSymlinks
  }
  if (options.ignoreInodes !== undefined) {
    result.track_inodes = !options.ignoreInodes
  }
  if (options.filter) {
    const filter = options.filter!
    result.filter = (dirpath: string, files: string[]) => {
      return filter(upath.normalizeSafe(dirpath), upath.basename(dirpath)) ? files : []
    }
  }
  return result
}
