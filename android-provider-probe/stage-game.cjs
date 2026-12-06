'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.join(__dirname,'..');
const out = path.join(__dirname,'app','build','generated','lostsignal-game');
const java = path.join(out,'java','dev','lostsignal','providerprobe');
const assets = path.join(out,'assets','web');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(java,{recursive:true});
fs.mkdirSync(path.dirname(assets),{recursive:true});
const staging = spawnSync(process.execPath,[path.join(root,'android-qa','stage-web.cjs'),assets],{stdio:'inherit'});
if (staging.status !== 0) process.exit(staging.status || 1);
let index = fs.readFileSync(path.join(assets,'index.html'),'utf8');
assert.match(index,/<\/body>/);
index = index.replace('</body>','<script src="qa/rewarded-probe.js"></script>\n</body>');
index = index.replace('ANDROID QA · ÇEVRİMDIŞI TEST · KAYITLAR BU CİHAZDA','ANDROID REKLAM PROVASI · TEST REKLAMI ÖDÜL VERMEZ');
fs.writeFileSync(path.join(assets,'index.html'),index);
fs.copyFileSync(path.join(__dirname,'rewarded-probe.js'),path.join(assets,'qa','rewarded-probe.js'));
const base = fs.readFileSync(path.join(root,'android-qa','src','dev','lostsignal','towerv1','qa','MainActivity.java'),'utf8');
assert.match(base,/package dev\.lostsignal\.towerv1\.qa;/);
assert.match(base,/public final class MainActivity extends Activity/);
assert.match(base,/        web\.loadUrl\(START\);/);
const shell = base.replace('package dev.lostsignal.towerv1.qa;','package dev.lostsignal.providerprobe;')
  .replace('public final class MainActivity extends Activity','public final class ProbeGameShell extends Activity')
  .replace('        web.loadUrl(START);','        GameAdBridge.bind(this, web, START);\n        web.loadUrl(START);');
fs.writeFileSync(path.join(java,'ProbeGameShell.java'),shell);
