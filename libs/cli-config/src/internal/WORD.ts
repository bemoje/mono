// A word in quotes, which the next same quote before whitespace or the end
// closes, or else one up to whitespace
export const WORD = /(["'])([\s\S]*?)\1(?!\S)|\S+/g
