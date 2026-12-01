// Loads the game engine straight out of index.html, for scripts in tools/.
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('module.exports'));
const mod = { exports: {} };
vm.runInNewContext(src, { module: mod, Math, Date, JSON, Object, Array, Set, Error, String, Number });
module.exports = mod.exports;
