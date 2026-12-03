/* Build the local, guest-only preview from the same game sources as the website. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname,'..');
const out = path.join(__dirname,'www');
const files = execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(file=>
    /^(?:assets|data)\//.test(file) || /^[^/]+\.(?:html|js|css|svg|png|webp|json)$/i.test(file)
).filter(file=>file!=='firebase.json');
assert(files.includes('index.html'),'game entry point must be packaged');
assert(files.includes('assets/station/relay-keyart.webp'),'menu artwork must be packaged');
fs.rmSync(out,{recursive:true,force:true});
for(const file of files){
    const target=path.join(out,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(path.join(root,file),target);
}
const index=path.join(out,'index.html');
const html=fs.readFileSync(index,'utf8')
    .replace('<script src="https://cdn.tailwindcss.com"></script>','<link rel="stylesheet" href="vendor/tower.css">')
    .replace(/^\s*<link[^\n]*fonts\.googleapis\.com[^\n]*>\r?\n/m,'\n')
    .replace('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css','vendor/fontawesome/css/all.min.css')
    .replace(/^\s*<script src="https:\/\/www\.gstatic\.com\/firebasejs\/[^"]+"><\/script>\r?\n/gm,'\n');
assert(!/<(?:script|link)[^>]+(?:src|href)="https?:/i.test(html),'preview must not need a CDN');
fs.writeFileSync(index,html);
const vendor=path.join(out,'vendor');
const fa=path.join(__dirname,'node_modules','@fortawesome','fontawesome-free');
for(const rel of ['css/all.min.css','webfonts','LICENSE.txt']){
    const dest=path.join(vendor,'fontawesome',rel);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.cpSync(path.join(fa,rel),dest,{recursive:true});
}
const cssInput=path.join(vendor,'tailwind-input.css');
fs.writeFileSync(cssInput,'@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
execFileSync(process.execPath,[require.resolve('tailwindcss/lib/cli.js'),'-i',cssInput,'-o',path.join(vendor,'tower.css'),
    '--content','./www/*.{html,js},./www/data/**/*.js','--minify'],{cwd:__dirname,stdio:'inherit'});
fs.unlinkSync(cssInput);
assert(fs.statSync(path.join(vendor,'tower.css')).size>0);
console.log('Packaged '+files.length+' game files (offline, guest-only).');
