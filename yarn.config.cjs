// Yarn reads only this file name, and no TypeScript: node strips the types of
// the file it loads.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- yarn loads this file as CommonJS
module.exports = require('./yarn.config.ts').default
