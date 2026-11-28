import { app } from './index'
import { fileURLToPath } from 'url'
import fs from 'fs-extra'
import { generateSpecs } from 'hono-openapi'
import path from 'path'
import yaml from 'js-yaml'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const specs = await generateSpecs(app, {
  documentation: {},
})

fs.writeFileSync(path.join(dirname, 'openapi.json'), JSON.stringify(specs, null, 2))
fs.writeFileSync(path.join(dirname, 'openapi.yaml'), yaml.dump(specs))
