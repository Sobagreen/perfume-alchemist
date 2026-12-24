const fs = require('fs');
let html = fs.readFileSync('parfume.html', 'utf8');
let v2 = fs.readFileSync('_audio_v2.js', 'utf8');

// strip leading comment block
v2 = v2.replace(/\/\*[\s\S]*?\*\/\s*\n/, '');
// strip duplicate clamp
v2 = v2.replace(/const clamp = \(v, a, b\) => \(v < a \? a : v > b \? b : v\);\s*\n\s*\n/, '');
// strip export keywords
v2 = v2.replace(/export function /g, 'function ');
// trim trailing whitespace/newlines
v2 = v2.trimEnd();

const START = 'let AC=null, master=null, noiseBuf=null;';
const END = '/* ============ КАТАЛОГ МОДУЛЕЙ ============ */';
const s = html.indexOf(START);
const e = html.indexOf(END);
if (s < 0 || e < 0 || e < s) { console.error('audio boundary not found', s, e); process.exit(1); }
html = html.slice(0, s) + v2 + '\n' + html.slice(e);
fs.writeFileSync('parfume.html', html);
console.log('OK audio replaced, length', html.length);
