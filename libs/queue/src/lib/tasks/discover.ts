import type { AnyTask } from './task'
import { fileURLToPath } from 'node:url'
/**
 * The task files of the folders a runner is given, and a task loaded from its file: imported by file URL, its export
 * named as the file looked up (P4), and refused when it is no task or says it is declared elsewhere.
 */
import fs from 'node:fs'
import { isTask } from './task'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { taskNameOfFile } from './task'

/** The extensions a task file may have. */
const TASK_FILE = /\.(?:ts|mts|js|mjs)$/
const NOT_A_TASK_FILE = /\.(?:d|test|spec)\.[cm]?[jt]s$/

/** A path in one form, to compare: absolute, forward slashes, and on Windows in lower case. */
export function normalizePathForComparison(file: string): string {
  const absolute = path.resolve(file).replaceAll('\\', '/')
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute
}

/**
 * A task file's URL in the one form that identifies it in an invocation's id and in the run record: its path as
 * `normalizePathForComparison` gives it. A file URL keeps the drive letter as the shell gave it (PowerShell says `C:`,
 * Git Bash may say `c:`), so the same task file would otherwise be two tasks to two shells. A URL that is not of a file
 * on this machine stays as it is.
 */
export function taskFileIdentity(fileUrl: string): string {
  if (!fileUrl.startsWith('file:')) {
    return fileUrl
  }
  try {
    return normalizePathForComparison(fileURLToPath(fileUrl))
  } catch {
    return fileUrl
  }
}

/**
 * Every task file under `taskFolders` (relative to `rootFolder`), by its file name (`deploy.ts`), each with its
 * absolute path. A name found in two places is given with both, so that using it can be refused.
 */
export function findTaskFiles(taskFolders: readonly string[], rootFolder: string): Map<string, string[]> {
  const taskFilesByName = new Map<string, string[]>()
  const visit = (dir: string) => {
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && !entry.name.startsWith('.')) {
          visit(fullPath)
        }
      } else if (TASK_FILE.test(entry.name) && !NOT_A_TASK_FILE.test(entry.name)) {
        taskFilesByName.set(entry.name, [...(taskFilesByName.get(entry.name) ?? []), fullPath])
      }
    }
  }
  for (const folder of taskFolders) {
    visit(path.resolve(rootFolder, folder))
  }
  return taskFilesByName
}

/** Loads the task of a task file, or says why it cannot be loaded. */
export async function loadTask(file: string): Promise<{ task: AnyTask } | { error: string }> {
  const taskName = taskNameOfFile(file)
  const displayName = path.basename(file)
  let taskModule: unknown
  try {
    taskModule = await import(pathToFileURL(file).href)
  } catch (error) {
    return {
      error: `${displayName} could not be loaded: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
  if (typeof taskModule !== 'object' || taskModule === null || !Object.hasOwn(taskModule, taskName)) {
    return {
      error: `${displayName} has no export named ${taskName}: a task is exported under its file's name (P4)`,
    }
  }
  const exported: unknown = Reflect.get(taskModule, taskName)
  if (!isTask(exported)) {
    return { error: `${displayName} exports ${taskName}, which is not a task: declare it with defineTask` }
  }
  const declaredIn = exported.fileUrl.startsWith('file:') ? fileURLToPath(exported.fileUrl) : exported.fileUrl
  if (normalizePathForComparison(declaredIn) !== normalizePathForComparison(file)) {
    return {
      error: `${displayName}: its task says it is declared in ${declaredIn}: give defineTask import.meta.url`,
    }
  }
  return { task: exported }
}
