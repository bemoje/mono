// Runs devkit from its source, from any folder of the repo: `node ../../apps/devkit/dev.mjs <command>`. The build and
// npmPublish scripts of each workspace start it in the workspace's own folder. There tsx would read only that
// folder's tsconfig, and only for the files in that folder: the source of devkit and of the libs would be read
// without the settings of the repo (decorators), so the tsconfig of the repo root is named here.
import { fileURLToPath } from 'node:url'
import { register } from 'tsx/esm/api'

register({ tsconfig: fileURLToPath(new URL('../../tsconfig.json', import.meta.url)) })
await import('./src/main.ts')
