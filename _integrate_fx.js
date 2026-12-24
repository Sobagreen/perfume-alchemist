const fs = require('fs');
let html = fs.readFileSync('parfume.html', 'utf8');
const fx = fs.readFileSync('_fx_v2.js', 'utf8');

function extractFn(src, name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\(');
  const idx = src.search(re);
  if (idx < 0) return null;
  let i = src.indexOf('{', idx);
  let depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(idx, i + 1); }
  }
  return null;
}

// 1) Replace existing functions with v2 versions
const REPLACE = ['makeDropMesh','syncDrops','spawnSteam','makeSteamSprite','syncFx','updateFx'];
for (const name of REPLACE) {
  const newFn = extractFn(fx, name);
  const cur = extractFn(html, name);
  if (!newFn || !cur) { console.error('MISSING', name, !!newFn, !!cur); process.exit(1); }
  html = html.replace(cur, newFn);
  console.log('replaced', name);
}

// 2) Build the new-functions block (let vignette + 8 functions) from v2
const letDecl = 'let vignetteEl=null, vignetteFlash=0;';
const NEW = ['initVignette','flashVignette','updateVignette','hideDropTrail','updateDropTrail','ambientSteam','comboPop','updateFlaskVisuals'];
let block = letDecl + '\n';
for (const name of NEW) {
  const fn = extractFn(fx, name);
  if (!fn) { console.error('MISSING NEW', name); process.exit(1); }
  block += fn + '\n';
}

// Insert before the "ПЕРЕГОНКА" section marker
const MARKER = '/* ============ ПЕРЕГОНКА ============ */';
const mi = html.indexOf(MARKER);
if (mi < 0) { console.error('marker not found'); process.exit(1); }
html = html.slice(0, mi) + block + '\n' + html.slice(mi);

fs.writeFileSync('parfume.html', html);
console.log('OK fx integrated, length', html.length);
