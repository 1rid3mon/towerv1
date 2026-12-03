/* Native preview settings are regenerated from the locked Capacitor template. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const cap=path.join(__dirname,'node_modules','@capacitor','cli','bin','capacitor');
const run=(...args)=>execFileSync(process.execPath,[cap,...args],{cwd:__dirname,stdio:'inherit'});
const manifest=path.join(__dirname,'android','app','src','main','AndroidManifest.xml');
if(!fs.existsSync(manifest))run('add','android');
const source=fs.readFileSync(manifest,'utf8');
assert.match(source,/android:name="\.MainActivity"/);
let updated=source.replace(/android:allowBackup="true"/,'android:allowBackup="false"');
if(!updated.includes('android:screenOrientation="sensorLandscape"')){
    updated=updated.replace('android:name=".MainActivity"','android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"');
}
if(updated!==source)fs.writeFileSync(manifest,updated);
run('sync','android');
