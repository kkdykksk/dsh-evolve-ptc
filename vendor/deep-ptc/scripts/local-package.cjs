// Test the checkout through its published exports, even when the importing
// module belongs to an external DSH installation or the separate TUI package.
const { pathToFileURL } = require('node:url');
const { name, exports: entries } = require('../package.json');
const paths = new Map(Object.keys(entries).filter(key => !key.includes('*')).map(key => {
  const specifier = name + key.slice(1);
  return [specifier, pathToFileURL(require.resolve(specifier)).href];
}));

function localPackage(specifier) {
  return paths.get(specifier);
}

module.exports = localPackage;
