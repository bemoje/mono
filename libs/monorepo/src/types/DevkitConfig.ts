import type { DevkitFileTemplates } from './DevkitFileTemplates'

/**
 * devkit's own settings for a repo: what it does there differently from what it has built in. Each template that is
 * named takes the place of the built-in one, whole; one that is left out is the built-in one. A repo without a
 * repo.config.ts, or without this part, gets the built-in ones. How a program is started is no setting of devkit's
 * but of the repo (`programs`).
 */
export type DevkitConfig = {
  readonly templates?: {
    readonly files?: Partial<DevkitFileTemplates>
  }
}
