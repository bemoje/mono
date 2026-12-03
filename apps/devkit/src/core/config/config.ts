import type { DevkitConfig } from '@bemoje/monorepo/defineRepoConfig'
import { findRepoConfig } from '@bemoje/monorepo/findRepoConfig'
import fs from 'node:fs'
import upath from 'upath'

/**
 * devkit's settings for a repo: the devkit part of its repo.config.ts (`DevkitConfig`), and none in a repo without
 * one, so that every setting is the built-in one. It never throws for what the file says: `warn` is given each
 * problem of repo.config.ts (`findRepoConfig`), one line each, and what it cannot take is the built-in one. The
 * devkit.config.json where they were before is not read: when the root has one, `warn` is given one line that says
 * where its settings go now.
 *
 * @param root - The repo root.
 */
export async function loadDevkitConfig(root: string, warn: (line: string) => void): Promise<DevkitConfig> {
  const old = upath.join(root, 'devkit.config.json')
  if (fs.existsSync(old)) {
    warn(
      `${old} is not read any more: devkit's settings are the devkit part of repo.config.ts (defineRepoConfig of @bemoje/monorepo), where its "templates" go as they are.`
    )
  }
  const found = await findRepoConfig(root)
  for (const { message } of found?.problems ?? []) {
    warn(message)
  }
  return found?.config.devkit ?? {}
}
