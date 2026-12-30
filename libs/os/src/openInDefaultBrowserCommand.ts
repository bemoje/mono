import { getDefaultBrowserWindows } from './getDefaultBrowserWindows'
import { getOS } from './getOS'

/**
 * Gets the command to open a URL in the default browser for the current operating system.
 *
 * @remarks It is written for the shell that node runs commands in: cmd.exe on Windows, sh elsewhere, which runs
 * and expands nothing in the URL. With no URL, it is the command to add one to.
 *
 * @throws for a URL that would be read as an option, and for an unknown OS.
 */
export function openInDefaultBrowserCommand(url?: string): string {
  const os = getOS()
  switch (os) {
    case 'windows': {
      // the browsers are not on the PATH, start finds them
      return withUrl(`start "" ${getDefaultBrowserWindows().run}`, url, quotedForCmd)
    }
    case 'osx': {
      return withUrl('open', url, quotedForSh)
    }
    case 'linux': {
      return withUrl('xdg-open', url, quotedForSh)
    }
    default: {
      throw new Error(`Unknown OS: ${os}`)
    }
  }
}

function withUrl(command: string, url: string | undefined, quoted: (url: string) => string): string {
  if (!url) {
    return command
  }
  // neither is part of a URL as it is, each would end the quotes or the line
  const encoded = url.trim().replaceAll(/["\p{Cc}]/gu, encodeURIComponent)
  refuseOption(encoded, '-')
  return `${command} ${quoted(encoded)}`
}

function quotedForSh(url: string): string {
  return `"${url.replaceAll(/[$\\`]/g, String.raw`\$&`)}"`
}

function quotedForCmd(url: string): string {
  // browsers on Windows also take /name as an option
  refuseOption(url, '/')
  // cmd expands %NAME% also between quotes, so each % is put outside them
  const percentsOutside = `"${url.replaceAll('%', '"^%"')}"`
  // a backslash before a quote makes the program read the quote as text
  return percentsOutside.replaceAll(/\\+(?=")/g, '$&$&')
}

function refuseOption(url: string, prefix: string): void {
  if (url.startsWith(prefix)) {
    throw new Error(`Not a URL, it would be read as an option: ${url}`)
  }
}
