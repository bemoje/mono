import { toPathArray } from '../src/toPathArray'

toPathArray('/usr//lib/../bin/') // ['', 'usr', 'bin']
toPathArray(['src', 'a\\b']) // ['src', 'a', 'b']
toPathArray('C:\\Users\\') // ['C:', 'Users']
toPathArray('//server/share') // ['', '', 'server', 'share']
