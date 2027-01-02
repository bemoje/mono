/** Matches each code that styles text in a terminal. A code takes no room on the screen. */
// eslint-disable-next-line no-control-regex
export const STYLE_CODE = /\u001b\[\d*(?:;\d*)*m/g
