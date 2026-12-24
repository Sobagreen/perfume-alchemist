const fs = require('fs');
let html = fs.readFileSync('parfume.html', 'utf8');
let ui = fs.readFileSync('_ui_v2.html', 'utf8');
const m = ui.match(/<style>[\s\S]*?<\/style>/);
if (!m) { console.error('no style in ui_v2'); process.exit(1); }
let css = m[0];
// add missing #main flex row rule
css = css.replace('#app{display:flex;flex-direction:column;height:100%;}',
  '#app{display:flex;flex-direction:column;height:100%;}\n#main{flex:1;display:flex;min-height:0;}');
// replace first <style>...</style> in parfume.html
const before = html;
html = html.replace(/<style>[\s\S]*?<\/style>/, () => css);
if (html === before) { console.error('style block not replaced'); process.exit(1); }
fs.writeFileSync('parfume.html', html);
console.log('OK style replaced, length', html.length);
