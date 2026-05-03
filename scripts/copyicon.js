// Copies icon.ico into build/ so electron-builder finds it at build/icon.ico
const fs   = require('fs');
const path = require('path');

const src  = path.join(__dirname, '../public/icon.ico');
const dest = path.join(__dirname, '../build/icon.ico');

if (!fs.existsSync(src)) {
  console.error('icon.ico not found in public/ — run npm run build first');
  process.exit(1);
}

fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
console.log('icon.ico copied to build/');
