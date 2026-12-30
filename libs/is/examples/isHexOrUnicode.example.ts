import { isHexOrUnicode } from '../src/isHexOrUnicode'

isHexOrUnicode('e6') // true
isHexOrUnicode('0xe6') // true
isHexOrUnicode('\\u00e6') // true
