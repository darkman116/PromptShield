// Produce a single offline file with hashes pinning the bundled scripts and stylesheet.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = file => fs.readFileSync(path.join(__dirname,'../extension',file),'utf8').replace(/\r\n/g,'\n');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const css = read('style.css'), engine = read('engine.js'), ui = read('ui.js');
const html = read('index.html')
  .replace("style-src 'self'", 'style-src ' + hash(css))
  .replace("script-src 'self'", 'script-src ' + hash(engine) + ' ' + hash(ui))
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('<script src="engine.js"></script>', () => '<script>' + engine + '</script>')
  .replace('<script src="ui.js"></script>', () => '<script>' + ui + '</script>');
fs.writeFileSync(path.join(__dirname,'../PromptShield.html'), html);
