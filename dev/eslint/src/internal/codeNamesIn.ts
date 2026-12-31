import { WEB_ADDRESS } from './WEB_ADDRESS'
import { codeNameOf } from './codeNameOf'
import { isIP } from 'node:net'
import { isOfLanguage } from './isOfLanguage'
import { isShapedLikeName } from './isShapedLikeName'
import { pathKindOf } from './pathKindOf'

const LINK = /\{@(?:link|linkcode|linkplain|inheritDoc)\s+([^}]*)\}/g
const SEE_NAME = /(?<!\S)@see\s+([\w$.#]+)\s*$/gm
const FENCED_CODE = /```.*?(?:```|$)/gs
const CODE_SPAN = /(`+)((?:(?!\1)[^\n]|\n(?!\s*\n))+?)\1/g
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
const IP_ADDRESS = /(?<![\w.:])[\da-f:.]*[\da-f](?:::)?(?![\w:])/gi
const PART_OF_IP_ADDRESS = /\d\.\d|:[\da-f]*:/i
const TOKEN = /[^\s'"()[\]<>,;`|=]+/g

// Every name that starts or ends so
const PATTERN_OF_NAMES = /^(?:\*([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*)\*)$/

const IDENTIFIER = String.raw`#?[A-Za-z_$][\w$]*`
const WORD = new RegExp(
  String.raw`(?<![\w$@\\.]|(?:^|[^\w-])--?)(${IDENTIFIER}(?:\.${IDENTIFIER})*)(\((?!e?s\)))?`,
  'g'
)

const UNIT = /^(?:[kKMGTPE]i?B|k?Hz|kW|dB|pH|mA|mV)$/
const ABBREVIATION = /^(?:e\.g|i\.e|a\.m|p\.m|n\.b|a\.k\.a|u\.s(?:\.a)?|ph\.d|v\d+(?:\.x)+)$/i
const DOMAIN = /\.(?:com|org|net|edu|gov|io)$/

type Known = {
  parameters: ReadonlySet<string>
  words: ReadonlySet<string>
  isOwnPath: (word: string) => boolean
  commands: readonly string[]
}

/**
 * The names of code, files and addresses in the text of a comment, each once. A
 * parameter may be named as code, in backticks, and an allowed word anywhere.
 */
export function codeNamesIn(text: string, { parameters, words, isOwnPath, commands }: Known): string[] {
  const seen = matchesOf(SEE_NAME, text).map(withoutPunctuation)
  const links = [...matchesOf(LINK, text), ...seen].filter((target) => {
    return target.search(WEB_ADDRESS) < 0
  })
  const unlinked = text.replaceAll(LINK, ' ').replaceAll(SEE_NAME, ' ').replaceAll(FENCED_CODE, ' ')
  const spans = matchesOf(CODE_SPAN, unlinked, 2).flatMap((span) => {
    return namesInSpan(span.replaceAll(/\s+/g, ' ').trim(), { parameters, isOwnPath, commands })
  })
  const names = [...links, ...spans, ...namesInProse(unlinked.replaceAll(CODE_SPAN, ' '), isOwnPath)]
  return [...new Set(names)].filter((name) => {
    return !words.has(name) && !words.has(name.replace(/[/\\]$/, ''))
  })
}

function matchesOf(pattern: RegExp, text: string, group = 1): string[] {
  return [...text.matchAll(pattern)].map((match) => {
    return match[group]!.trim()
  })
}

function namesInSpan(span: string, { parameters, isOwnPath, commands }: Omit<Known, 'words'>): string[] {
  const isWord = !/[\s'"()[\]]/.test(span)
  if (isCommand(span, commands) || (isWord && (isIP(span) || pathKindOf(span, isOwnPath) === 'project'))) {
    return [span]
  }
  const [, end, start] = PATTERN_OF_NAMES.exec(span) ?? []
  const part = end ?? start
  if (part !== undefined) {
    return isOfLanguage(part, { isCalled: false }) ? [] : [span]
  }
  const { name, isCalled = false } = codeNameOf(span) ?? {}
  return name === undefined || parameters.has(name) || isOfLanguage(name, { isCalled }) ? [] : [name]
}

function isCommand(span: string, commands: readonly string[]): boolean {
  return commands.some((command) => {
    return span === command || span.startsWith(`${command} `)
  })
}

function namesInProse(text: string, isOwnPath: Known['isOwnPath']): string[] {
  const prose = text.replaceAll(WEB_ADDRESS, ' ').replaceAll(EMAIL, ' ')
  const addresses = PART_OF_IP_ADDRESS.test(prose) ? matchesOf(IP_ADDRESS, prose, 0).filter(isIP) : []
  const paths: string[] = []
  const words = prose.replaceAll(TOKEN, (token) => {
    const word = withoutPunctuation(token)
    const kind = pathKindOf(word, isOwnPath)
    if (kind === 'project') {
      paths.push(word)
    }
    return kind ? ' ' : token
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
    const isShaped = isShapedLikeName(name) && !UNIT.test(name)
    return (isCalled || isDotted || isShaped) && !isOfLanguage(name, { isCalled }) ? [name] : []
  })
}
