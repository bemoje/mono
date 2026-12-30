import type { Page } from 'puppeteer'

/**
 * Injects a no-op polyfill of the name helper of esbuild into the browser page context.
 *
 * When running under tsx, esbuild keeps names: it wraps named function declarations and const arrow functions in
 * calls of a helper. Puppeteer serializes those calls into the browser with the code it evaluates, and there the
 * helper does not exist.
 *
 * Call this once per page, after navigation and before evaluating anything in the page that contains named functions
 * or named arrow consts.
 */
export async function patchEsbuildHelpers(page: Page): Promise<void> {
  await page.evaluate('globalThis.__name = (fn) => fn')
}
