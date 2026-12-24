const fs = require('fs');
let html = fs.readFileSync('parfume.html', 'utf8');
let v2 = fs.readFileSync('_models_v2.js', 'utf8');
const start = v2.indexOf('function buildModule(type){');
if (start < 0) { console.error('no buildModule in models_v2'); process.exit(1); }
const fnText = v2.slice(start).trimEnd(); // up to final '}'
// find current buildModule ... templateOf boundary
const bIdx = html.indexOf('function buildModule(type){');
const tIdx = html.indexOf('function templateOf(');
if (bIdx < 0 || tIdx < 0 || tIdx < bIdx) { console.error('boundary not found', bIdx, tIdx); process.exit(1); }
html = html.slice(0, bIdx) + fnText + '\n' + html.slice(tIdx);
fs.writeFileSync('parfume.html', html);
console.log('OK buildModule replaced, length', html.length);
