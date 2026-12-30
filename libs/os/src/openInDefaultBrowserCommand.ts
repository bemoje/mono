import { getDefaultBrowserWindows } from './getDefaultBrowserWindows'
import { getOS } from './getOS'

/**
 * Gets the command to open a URL in the default browser for the current operating system.
 *
 * @remarks It is written for the shell that node runs commands in: cmd.exe on Windows, sh elsewhere, which runs
 * and expands nothing in the URL. It holds the URL in its normalized form, what a browser makes of it, so a bare
 * host gets a slash at its end. With no URL, it is the command to add one to.
 *
 * @throws for anything but an `http:` or `https:` URL, and for an unknown OS.
 */
export function openInDefaultBrowserCommand(url?: string): string {
  const os = getOS()
  switch (os) {
    case 'windows': {
      // start finds the browsers, which are not on the PATH, but would take
      // a program of that name in the cwd first
      const withoutCwd = 'set "NoDefaultCurrentDirectoryInExePath=1"'
      return withUrl(`${withoutCwd}&start "" ${getDefaultBrowserWindows().run}`, url, quotedForCmd)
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
  return url === undefined ? command : `${command} ${quoted(normalizedHttpUrl(url))}`
}

function normalizedHttpUrl(url: string): string {
  const parsed = URL.parse(url)
  if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`Not an http: or https: URL: ${url}`)
  }
  // a host keeps its quotes, and decodes %22 to one, which would end the quotes
  // of the shell
  return parsed.href.replaceAll('"', '%22')
}

function quotedForSh(url: string): string {
  return `"${url.replaceAll(/[$\\`]/g, String.raw`\$&`)}"`
}

function quotedForCmd(url: string): string {
  // cmd expands !NAME! also between quotes, where the registry turns
  // delayed expansion on
  const encoded = url.replaceAll('!', '%21')
  // cmd expands %NAME% also between quotes, so each % is put outside them
  const percentsOutside = `"${encoded.replaceAll('%', '"^%"')}"`
  // a backslash before a quote makes the program read the quote as text
  return percentsOutside.replaceAll(/\\+(?=")/g, '$&$&')
}
