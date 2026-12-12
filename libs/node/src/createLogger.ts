import type { Logger } from './types/Logger'
import colors from 'ansi-colors'
import { isPrimitive } from 'es-toolkit/predicate/isPrimitive'
import { isString } from 'es-toolkit/predicate/isString'

/**
 * Creates a logger instance with colored output and consistent formatting.
 */
export function createLogger(name: string): Logger {
  const NAME = name ? colors.dim.cyan(name) : name

  const START = [NAME, colors.dim.gray('[START]')].filter(Boolean)
  const DEBUG = [NAME, colors.dim.magenta('[DEBUG]')].filter(Boolean)
  const INFO = [NAME, colors.dim.gray('[INFO]')].filter(Boolean)
  const DONE = [NAME, colors.dim.green('[DONE] ')].filter(Boolean)
  const WARN = [NAME, colors.dim.yellow('[WARN] ')].filter(Boolean)
  const ERROR = [NAME, colors.dim.red('[ERROR]')].filter(Boolean)

  const grayArgs = createColoredArgs(colors.gray)
  const cyanArgs = createColoredArgs(colors.cyan)
  const yellowArgs = createColoredArgs(colors.yellow)

  return {
    // status lines, on stderr: on stdout they would end up in what the output of a command is piped into
    start: (...args: unknown[]) => {
      return console.error(...START, ...args)
    },
    done: (...args: unknown[]) => {
      return console.error(...DONE, ...args)
    },
    info: (...args: unknown[]) => {
      return console.info(...INFO, ...grayArgs(args))
    },
    log: (...args: unknown[]) => {
      return console.log(...(NAME ? [NAME, ...args] : args))
    },
    warn: (...args: unknown[]) => {
      return console.warn(...WARN, ...yellowArgs(args))
    },
    debug: (...args: unknown[]) => {
      return console.debug(...DEBUG, ...cyanArgs(args))
    },
    error: (...args: unknown[]) => {
      return args.forEach((arg) => {
        return console.error(...ERROR, arg)
      })
    },
  }
}

/**
 * Creates a function that applies the given color function to string and primitive arguments.
 * Non-string and non-primitive arguments are returned unchanged.
 */
function createColoredArgs(colorFn: (str: string) => string) {
  return (args: unknown[]) => {
    return args.map((arg) => {
      if (isString(arg)) {
        return arg === colors.stripColor(arg) ? colorFn(arg) : arg
      } else if (isPrimitive(arg)) {
        return colorFn(String(arg))
      } else {
        return arg
      }
    })
  }
}
