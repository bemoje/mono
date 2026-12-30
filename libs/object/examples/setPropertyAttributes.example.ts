import { setPropertyAttributes } from '../src/setPropertyAttributes'

const error = Object.assign(new Error('Not found'), { code: 'ENOENT', path: 'a.txt' })

setPropertyAttributes(error, ['code', 'path'], { enumerable: false })

Object.keys(error) // []
