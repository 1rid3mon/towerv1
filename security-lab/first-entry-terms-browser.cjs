'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium,webkit} = require('playwright');
const root = path.resolve(process.argv[2] || '.');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml'};
const origin = 'https://appassets.androidplatform.net';
const staged = process.env.QA_FIRST_ENTRY_TERMS_PREVIEW === '1';
const out = process.env.TERMS_SCREENSHOTS;
(async () => {
  const browser = await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined});
  try {
    for (const [width,height] of [[568,320],[390,780]]) {
      const page = await browser.newPage({viewport:{width,height},hasTouch:true});
      await page.route('**/*',route => {
        const u = new URL(route.request().url()), file = path.resolve(root,'.'+u.pathname);
        return u.origin === origin && file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()
          ? route.fulfill({path:file,contentType:types[path.extname(file)] || 'application/octet-stream'}) : route.abort();
      });
      await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
      const $ = id=>page.locator('#'+id);
      await page.goto(origin+'/index.html'+(staged?'':'?termsPreview=1'));
      await $('ls-terms-dialog').waitFor();
      const box = await $('ls-terms-dialog').boundingBox();
      assert(box.x >= 0 && box.y >= 0 && box.x+box.width <= width+1 && box.y+box.height <= height+1);
      assert.equal(await $('kf-welcome').isVisible(),false);
      if(out) {fs.mkdirSync(out,{recursive:true}); await page.screenshot({path:path.join(out,engine+'-'+width+'-terms.png')});}
      await page.keyboard.press('Escape');
      assert.equal(await $('ls-terms-dialog').isVisible(),true);
      const read = async (button,title) => {
        await button.tap();
        assert.equal(await $('ls-terms-heading').textContent(),title);
        assert((await $('ls-terms-copy').textContent()).length > 100);
        await $('ls-terms-back').tap();
      };
      await read(page.locator('#ls-terms-intro [data-terms-page="terms"]'),'Kullanım Koşulları');
      await read(page.locator('#ls-terms-intro [data-terms-page="privacy"]'),'Gizlilik Politikası');
      const wallet=()=>page.evaluate(()=>[game.wave,game.gold,game.crystals,JSON.stringify(game.upgrades),JSON.stringify(MetaRuntime.getState().equipment)]);
      const before=await wallet();
      await $('ls-terms-accept').tap();
      await $('kf-welcome').waitFor();
      assert.equal(await $('ls-terms-dialog').isVisible(),false);
      assert.deepEqual(await wallet(),before);
      assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('lostSignal:acceptedTerms'),localStorage.getItem('lostSignal:fieldTutorial:v1')]),['preview-tr-1',null]);
      await page.reload();
      assert.equal(await $('ls-terms-dialog').isVisible(),false);
      await $('mode-menu-settings').tap();
      await read($('settings-terms'),'Kullanım Koşulları');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'settings-terms');
      await read($('settings-privacy'),'Gizlilik Politikası');
      assert.equal(await $('settings-modal').isVisible(),true);
      await page.evaluate(()=>localStorage.setItem('lostSignal:acceptedTerms','old'));
      await page.reload();
      await $('ls-terms-dialog').waitFor();
      if(!staged) {
        await page.goto(origin+'/index.html');
        assert.equal(await $('ls-terms-dialog').isVisible(),false);
        await $('kf-welcome').waitFor();
      }
      await page.close();
      console.log('PASS',engine,width,height,'gate, both documents, versioning, tutorial order, settings',staged?'packaged preview':'and default-off');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
