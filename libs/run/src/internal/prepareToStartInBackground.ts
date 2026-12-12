import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import fs from 'node:fs'
import path from 'node:path'

/** What does not keep this process waiting for the child: no stream between them. */
const isApart = (value: unknown) => {
  return value === 'ignore' || value === 'inherit' || typeof value === 'number'
}

/**
 * The options for a child that goes on when this process ends (`background`), and what to do once it is started: it
 * is `detached`, not ended with this process (`killDescendants: false`), does not reject unless `reject` says so, and
 * is unref'd. Its stdout and stderr are `'ignore'` unless given: a `{ file }` is opened here, and the child gets it
 * by its descriptor, so this process does not write it, and does not wait.
 *
 * @throws {TypeError} For what keeps this process waiting for the child: a piped stream, `onLine`, an IPC channel.
 */
export default function prepareToStartInBackground(
  options: Options,
  onLine: unknown
): { options: Options; afterStart: (subprocess?: Pick<ResultPromise, 'nodeChildProcess'>) => void } {
  const waits = (what: string) => {
    return new TypeError(`A child in the background has no ${what}: it would keep this process waiting for it.`)
  }
  if (onLine) {
    throw waits('onLine')
  }
  if (options.ipc || options.ipcInput !== undefined || options.gracefulCancel) {
    throw waits('IPC channel')
  }
  if (options.stdio !== undefined && ![options.stdio].flat().every(isApart)) {
    throw waits('piped stdio')
  }
  const descriptors = new Map<string, number>()
  const output = (name: 'stdout' | 'stderr') => {
    const value = options[name] ?? (options.stdio === undefined ? 'ignore' : undefined)
    if (value === undefined || isApart(value)) {
      return value
    }
    if (typeof value === 'object' && 'file' in value) {
      const file = path.resolve(String(options.cwd ?? '.'), value.file)
      const flags = value.append ? 'a' : 'w'
      const key = `${flags} ${file}`
      if (!descriptors.has(key)) {
        descriptors.set(key, fs.openSync(file, flags))
      }
      return descriptors.get(key)
    }
    throw waits(`piped ${name}`)
  }
  const stdout = output('stdout')
  const stderr = output('stderr')
  return {
    options: {
      ...options,
      ...(stdout === undefined ? {} : { stdout: stdout as 'ignore' }),
      ...(stderr === undefined ? {} : { stderr: stderr as 'ignore' }),
      detached: true,
      killDescendants: options.killDescendants ?? false,
      reject: options.reject ?? false,
    },
    afterStart: (subprocess) => {
      subprocess?.nodeChildProcess.unref()
      for (const descriptor of descriptors.values()) {
        fs.closeSync(descriptor)
      }
    },
  }
}
