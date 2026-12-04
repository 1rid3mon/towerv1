const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, webkit} = require('playwright');
const root = path.resolve(process.argv[2]);
const origin = 'https://appassets.androidplatform.net';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};

(async () => {
 const engine = process.env.BROWSER_ENGINE || 'chromium';
 const browser = await (engine === 'webkit' ? webkit : chromium).launch({
  executablePath:engine === 'webkit' ? undefined : process.env.CHROMIUM_PATH
 });
 try {
  for (const [width,height] of [[568,320],[390,780],[1180,820]]) {
   const page = await browser.newPage({viewport:{width,height},hasTouch:true});
   page.setDefaultTimeout(10000);
   const errors = [];
   page.on('pageerror', e => errors.push(e.message));
   await page.route('**/*', route => {
    const url = new URL(route.request().url()),file = path.resolve(root,'.'+url.pathname);
    if (url.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
    return route.fulfill({path:file,contentType:types[path.extname(file)] || 'application/octet-stream'});
   });
   await page.addInitScript(() => {
    const Original = window.AudioContext || window.webkitAudioContext;
    window.seasonTrace = [];
    window.seasonDelayResume = false;
    class Traced extends Original {
     constructor() {
      super();
      this.record = {oscillators:0,closed:0};
      seasonTrace.push(this.record);
     }
     get state() {
      if (seasonDelayResume && !this.record?.closed) return 'suspended';
      return super.state;
     }
     resume() {
      if (seasonDelayResume) return new Promise(resolve => { window.releasePendingSeasonResume = resolve; });
      return super.resume();
     }
     close() {
      this.record.closed++;
      return super.close();
     }
     createOscillator() {
      this.record.oscillators++;
      return super.createOscillator();
     }
    }
    window.AudioContext = Traced;
   });
   await page.goto(origin+'/index.html');
   const button = page.locator('#btn-season-music');
   assert.equal(await button.getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(() => seasonTrace.length),0,'no audio contexts at startup');
   await page.evaluate(() => openAchievementsModal());
   const profile = page.locator('#achievements-modal .achievement-profile');
   if (await profile.getAttribute('open') === null) await profile.locator('summary').tap();
   await button.tap();
   await page.waitForFunction(() => seasonMusicContext?.state === 'running' && seasonMusicOn);
   const activeSeason = () => page.evaluate(() => seasonMusicOn && seasonMusicContext.state === 'running');
   assert.equal(await activeSeason(),true);
   assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(() => seasonTrace.filter(x => x.oscillators===4).length),1);
   await page.evaluate(() => { closeAchievementsModal(); MetaUI.open('camp'); });
   await page.locator('#meta-center [data-afk-dim]').tap();
   assert.equal(await button.getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(() => seasonTrace.filter(x => x.oscillators===4 && x.closed===1).length),1);
   await page.locator('#meta-overlay[open] [data-afk-dim-wake]').tap();
   assert.equal(await activeSeason(),false);
   await page.evaluate(() => MetaUI.close());
   await page.waitForFunction(() => !history.state?.metaUI);
   await page.evaluate(() => openAchievementsModal());
   await button.tap();
   await page.waitForFunction(() => seasonMusicOn);
   await page.evaluate(() => {
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
    document.dispatchEvent(new Event('visibilitychange'));
   });
   assert.equal(await button.getAttribute('aria-pressed'),'false');
   await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
   });
   assert.equal(await activeSeason(),false,'visible again but no autoplay');
   const raced = await page.evaluate(async () => {
    seasonDelayResume = true;
    const oldStart = toggleSeasonMusic();
    if (!releasePendingSeasonResume || !seasonMusicContext) throw new Error('resume not held');
    await toggleSeasonMusic();
    releasePendingSeasonResume();
    await oldStart;
    seasonDelayResume = false;
    return {active:seasonMusicOn, detached:!seasonMusicContext,oscillators:seasonTrace.at(-1).oscillators,closed:seasonTrace.at(-1).closed};
   });
   assert.deepEqual(raced,{active:false,detached:true,oscillators:0,closed:1},'rapid toggle cancels a pending resume');
   await button.tap();
   await page.waitForFunction(() => seasonMusicOn);
   assert.equal(await activeSeason(),true,'music can start again on demand');
   await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
   assert.equal(await button.getAttribute('aria-pressed'),'false');
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS season music lifecycle',engine,width,height);
  }
 } finally { await browser.close(); }
})().catch(e => { console.error(e);process.exitCode=1; });
