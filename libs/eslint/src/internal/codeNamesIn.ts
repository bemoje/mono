import { WEB_ADDRESS } from './WEB_ADDRESS'
import { codeNameOf } from './codeNameOf'
import { isIP } from 'node:net'
import { isOfLanguage } from './isOfLanguage'
import { pathKindOf } from './pathKindOf'

const LINK = /\{@(?:link|linkcode|linkplain|inheritDoc)\s+([^}]*)\}/g
const SEE_NAME = /^\s*@see\s+([\w$.#]+)\s*$/gm
const FENCED_CODE = /```.*?(?:```|$)/gs
const CODE_SPAN = /(`+)((?:(?!\1)[^\n]|\n(?!\s*\n))+?)\1/g
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
const IP_ADDRESS = /(?<![\w.:])[\da-f:.]*[\da-f](?:::)?(?![\w:])/gi
const TOKEN = /[^\s'"()[\]<>,;`|=]+/g

const IDENTIFIER = String.raw`#?[A-Za-z_$][\w$]*`
const WORD = new RegExp(
  String.raw`(?<![\w$@\\.]|(?:^|[^\w-])--?)(${IDENTIFIER}(?:\.${IDENTIFIER})*)(\((?!e?s\)))?`,
  'g'
)

const SHAPED_LIKE_A_NAME = /[a-z][A-Z]|[A-Za-z\d]_[A-Za-z\d]/
const UNIT = /^(?:[kKMGTPE]i?B|k?Hz|kW|dB|pH|mA|mV)$/
const ABBREVIATION = /^(?:e\.g|i\.e|a\.m|p\.m|n\.b|a\.k\.a|u\.s(?:\.a)?|ph\.d|v\d+(?:\.x)+)$/i
const DOMAIN = /\.(?:com|org|net|edu|gov|io)$/

type Allowed = { parameters: ReadonlySet<string>; words: ReadonlySet<string> }

/**
 * The names of code, files and addresses in the text of a comment, each once. A
 * parameter may be named as code, in backticks, and an allowed word anywhere.
 */
export function codeNamesIn(text: string, { parameters, words }: Allowed): string[] {
  const links = [...matchesOf(LINK, text), ...matchesOf(SEE_NAME, text)].filter((target) => {
    return target.search(WEB_ADDRESS) < 0
  })
  const unlinked = text.replaceAll(LINK, ' ').replaceAll(SEE_NAME, ' ').replaceAll(FENCED_CODE, ' ')
  const spans = matchesOf(CODE_SPAN, unlinked, 2).flatMap((span) => {
    return namesInSpan(span.replaceAll(/\s+/g, ' ').trim(), parameters)
  })
  const names = [...links, ...spans, ...namesInProse(unlinked.replaceAll(CODE_SPAN, ' '))]
  return [...new Set(names)].filter((name) => {
    return !words.has(name) && !words.has(name.replace(/[/\\]$/, ''))
  })
}

function matchesOf(pattern: RegExp, text: string, group = 1): string[] {
  return [...text.matchAll(pattern)].map((match) => {
    return match[group]!.trim()
  })
}

function namesInSpan(span: string, parameters: ReadonlySet<string>): string[] {
  const isWord = !/[\s'"()[\]]/.test(span)
  if (isWord && (isIP(span) || pathKindOf(span) === 'project')) {
    return [span]
  }
  const { name, isCalled = false } = codeNameOf(span) ?? {}
  return name === undefined || parameters.has(name) || isOfLanguage(name, isCalled) ? [] : [name]
}

function namesInProse(text: string): string[] {
  const prose = text.replaceAll(WEB_ADDRESS, ' ').replaceAll(EMAIL, ' ')
  const addresses = matchesOf(IP_ADDRESS, prose, 0).filter(isIP)
  const paths = matchesOf(TOKEN, prose, 0)
    .map(withoutPunctuation)
    .filter((token) => {
      return pathKindOf(token) === 'project'
    })
  const words = prose.replaceAll(TOKEN, (token) => {
    return pathKindOf(withoutPunctuation(token)) ? ' ' : token
  })
  return [...addresses, ...paths, ...namesShapedLikeCode(words)]
}

function withoutPunctuation(token: string): string {
  return token.replace(/[.,:!?]+$/, '').replace(/:\d+(?::\d+)?$/, '')
}

function namesShapedLikeCode(text: string): string[] {
  return [...text.matchAll(WORD)].flatMap(([, name = '', bracket]) => {
    // One letter with a bracket is mathematics: a function, an order of growth
    const isCalled = bracket !== undefined && name.length > 1
    const isDotted = name.includes('.') && !ABBREVIATION.test(name) && !DOMAIN.test(name)
    const isShaped = SHAPED_LIKE_A_NAME.test(name) && !UNIT.test(name)
    return (isCalled || isDotted || isShaped) && !isOfLanguage(name, isCalled) ? [name] : []
  })
}
