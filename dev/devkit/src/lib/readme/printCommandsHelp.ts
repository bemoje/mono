import { pathToFileURL } from 'node:url'
import { renderCommandsHelp } from './renderCommandsHelp'

// A process of its own, as an app reads where its data is when it is imported.
// eslint-disable-next-line no-restricted-syntax -- the module of the app is what the process is given
const { cli } = await import(pathToFileURL(process.argv[2]).href)
process.stdout.write(renderCommandsHelp(cli))
