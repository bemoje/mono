/** What styles text in a terminal: it takes no place on the screen. */
// eslint-disable-next-line no-control-regex
export const STYLE_CODE = /\u001b\[\d*(?:;\d*)*m/g
