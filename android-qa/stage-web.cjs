const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const postcss = require('postcss');
const tailwind = require('tailwindcss');
const qa = __dirname, root = path.dirname(qa);
const destination = process.argv[2] && path.resolve(process.argv[2]);
const flags = process.argv.slice(3);
assert.ok(flags.length === 0 || (flags.length === 1 && flags[0] === '--banner-preview'), 'Unknown staging option');
const bannerPreview = flags.includes('--banner-preview');
if (!destination || fs.existsSync(destination)) throw Error('Pass a fresh output directory');

function copy(source, relative) {
    const out = path.join(destination, relative);
    fs.mkdirSync(path.dirname(out), {recursive:true});
    fs.cpSync(source, out, {recursive:true});
}
function write(relative, data) {
    fs.mkdirSync(path.dirname(path.join(destination, relative)), {recursive:true});
    fs.writeFileSync(path.join(destination, relative), data);
}
(async () => {
    const entry = fs.readdirSync(root).filter(name =>
        /\.(html|js|css|svg)$/.test(name) && fs.statSync(path.join(root,name)).isFile());
    for (const dir of ['assets','data']) copy(path.join(root,dir),dir);
    for (const name of entry) if (name !== 'index.html') copy(path.join(root,name),name);
    const content = [...entry.filter(f => /\.(html|js)$/.test(f)), 'data/**/*.js']
        .map(name => path.join(root,name));
    const css = await postcss([tailwind({
        darkMode:'class',
        content,
        safelist: [{pattern:/^(bg|border|text)-(red|amber|emerald|cyan|violet|slate|blue|orange|yellow|green|purple|teal|indigo|sky|pink|rose|lime|fuchsia)-(300|400|500|600|800|900|950)$/, variants:['hover','focus']}]
    })]).process('@tailwind base;@tailwind components;@tailwind utilities;', {from:undefined});
    write('qa/vendor/tailwind.css', css.css);
    copy(path.join(qa,'node_modules/tailwindcss/LICENSE'), 'qa/licenses/tailwind.txt');
    const fa = path.join(qa,'node_modules/@fortawesome/fontawesome-free');
    copy(path.join(fa,'css/all.min.css'),'qa/vendor/icons/css/all.min.css');
    copy(path.join(fa,'webfonts'),'qa/vendor/icons/webfonts');
    copy(path.join(fa,'LICENSE.txt'),'qa/licenses/font-awesome.txt');
    const fontRules = [];
    for (const [family,weights] of [['inter',[400,500,600,700]],['rajdhani',[500,600,700]]]) {
        const folder = path.join(qa,'node_modules/@fontsource',family);
        copy(path.join(folder,'LICENSE'), `qa/licenses/${family}.txt`);
        for (const weight of weights) for (const subset of ['latin','latin-ext']) {
            const rule = fs.readFileSync(path.join(folder,`${subset}-${weight}.css`),'utf8')
                .replace(/, url\(\.\/files\/[^)]+\.woff\) format\('woff'\)/g,'');
            assert.match(rule, /\.woff2/);
            fontRules.push(rule);
            copy(path.join(folder,'files',`${family}-${subset}-${weight}-normal.woff2`),
                `qa/vendor/files/${family}-${subset}-${weight}-normal.woff2`);
        }
    }
    write('qa/vendor/fonts.css',fontRules.join('\n'));
    copy(path.join(qa,'offline.css'),'qa/offline.css');
    copy(path.join(qa,'offline.js'),'qa/offline.js');
    let index = fs.readFileSync(path.join(root,'index.html'),'utf8');
    const external = /    <script src="https:\/\/cdn\.tailwindcss\.com"[\s\S]*?firebase-firestore-compat\.js"><\/script>/;
    assert.match(index,external,'Web dependencies changed; review the offline allowlist');
    index = index.replace(external, `    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; frame-src 'self'; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'">
    <link rel="stylesheet" href="qa/vendor/tailwind.css">
    <link rel="stylesheet" href="qa/vendor/fonts.css">
    <link rel="stylesheet" href="qa/vendor/icons/css/all.min.css">
    <link rel="stylesheet" href="qa/offline.css">`);
    assert.match(index, /<nav class="mode-menu-tools"/);
    index = index.replace(/(<div class="mode-menu-footer">)[\s\S]*?(<\/div>)/,
        '$1<span id="offline-qa-status" aria-label="Test version. Saves stay on this device.">ANDROID QA · ÇEVRİMDIŞI TEST · KAYITLAR BU CİHAZDA</span>$2');
    // Source includes inline listeners; the shell script attaches lifecycle hooks after the engine.
    assert.equal(index.split('</body>').length,2);
    index = index.replace('</body>','<script src="qa/offline.js"></script>\n</body>');
    if (bannerPreview) {
        copy(path.join(qa,'banner-preview.css'),'qa/banner-preview.css');
        copy(path.join(qa,'banner-preview.js'),'qa/banner-preview.js');
        index = index.replace('</head>','<link rel="stylesheet" href="qa/banner-preview.css">\n</head>');
        index = index.replace('</body>','<script src="qa/banner-preview.js"></script>\n</body>');
    }
    assert.doesNotMatch(index, /<(?:script|link)[^>]+(?:src|href)="https?:/i);
    write('index.html',index);
})().catch(error => { console.error(error); process.exitCode = 1; });
