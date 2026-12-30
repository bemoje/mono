import fs from 'node:fs'
import path from 'node:path'
import { unlessGone } from './unlessGone'

/**
 * The files at any depth under `directory`, outside directories named `skipped`. A directory that is gone when it is read, as one
 * moved since it was listed, has none.
 */
export function filesUnder(directory: string, skipped?: string): string[] {
  const entries = unlessGone(() => {
    return fs.readdirSync(directory, { withFileTypes: true })
  })
  return (entries ?? []).flatMap((entry) => {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      return entry.name === skipped ? [] : filesUnder(file, skipped)
    }
    return entry.isFile() ? [file] : []
  })
}
