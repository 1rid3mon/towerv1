/* Presentation settings reuse existing controls and preserve the battle's pause state. */
(function () {
    'use strict';
    let modal, panel, returnFocus, resume = false, pushing = false, closing = false;
    const t = key => window.MetaStrings[key] || key;
    function node(tag, cls, label) {
        const el = document.createElement(tag); el.className = cls;
        if (label) el.textContent = label;
        return el;
    }
    function section(key, open = false) {
        const details = node('details', 'signal-settings-section'); details.open = open;
        details.append(node('summary', '', t(key)));
        details.addEventListener('toggle', () => {
            if (details.open) panel.querySelectorAll('details').forEach(other => { if (other !== details) other.open = false; });
        });
        panel.append(details); return details;
    }
    function toggle(host, key, read, action) {
        const row = node('div', 'signal-settings-row'), label = node('span', '', t(key));
        const button = node('button', 'signal-switch'); button.type = 'button';
        button.setAttribute('role', 'switch'); button.setAttribute('aria-label', t(key));
        const sync = () => { button.setAttribute('aria-checked', String(read())); button.textContent = read() ? t('on') : t('off'); };
        button.onclick = () => { action(); sync(); }; button.sync = sync; sync();
        row.append(label, button); host.append(row);
    }
    function select(host, key, values, read, action) {
        const row = node('label', 'signal-settings-row', t(key)), input = node('select', '');
        for (const [value,label] of values) { const option = node('option', '', label); option.value = value; input.append(option); }
        input.value = read(); input.onchange = () => action(input.value); row.append(input); host.append(row);
    }
    function preference(patch) {
        // Story keeps its save isolation; presentation preferences still work in its realm.
        if(window.GameModeRuntime?.isStoryActive()||document.body.dataset.gameMode==='story') {
            Fx.configure(patch);
        } else {
            const result=MetaRuntime.action('fxPreference',patch);
            if(!result.ok){window.MetaUI?.notify(result.message||t('failed'));return;}
        }
        document.documentElement.dataset.metaReduced=String(Fx.settings().reduced);
    }
    function mount() {
        modal = document.getElementById('settings-modal'); if (!modal) return;
        const language = document.getElementById('language-select');
        // Move the radio control rather than duplicate its event listener/state.
        const radio = document.getElementById('ls-sound-toggle');
        const consoleButton = document.getElementById('ls-sound-optin');
        modal.replaceChildren(); modal.className = 'hidden signal-settings';
        modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'signal-settings-title');
        const shell = node('div', 'signal-settings-shell');
        const header = node('header', 'signal-settings-header');
        const title = node('h2', '', t('settings')); title.id = 'signal-settings-title';
        const closeButton = node('button', '', '×'); closeButton.type = 'button'; closeButton.setAttribute('aria-label', t('close')); closeButton.onclick = () => close();
        header.append(title,closeButton); panel = node('div', 'signal-settings-scroll'); shell.append(header,panel); modal.append(shell);
        const sound = section('soundSection',true);
        toggle(sound,'effects',()=>battleSfxEnabled,()=>toggleBattleSfx());
        const supplementalSound = node('div', 'signal-sound-pair');
        if (radio) { radio.className = 'signal-existing-toggle'; supplementalSound.append(radio); }
        if (consoleButton) {
            consoleButton.className = 'signal-existing-toggle'; supplementalSound.append(consoleButton);
            let enabled = false; try { enabled = localStorage.getItem('lostSignal:console') === 'on'; } catch {}
            TowerCommandSounds.setEnabled(enabled); consoleButton.setAttribute('aria-pressed',String(enabled));
            consoleButton.textContent = t('consoleSound')+' · '+t(enabled?'on':'off');
            consoleButton.addEventListener('click',()=> { try { localStorage.setItem('lostSignal:console',TowerCommandSounds.isEnabled()?'on':'off'); } catch {} });
        }
        if (supplementalSound.childElementCount) sound.append(supplementalSound);
        const camp = node('button','signal-settings-camp'); camp.type = 'button'; camp.id = 'settings-afk-mode';
        camp.setAttribute('aria-haspopup','dialog');
        camp.onclick = () => close(false, () => window.MetaRuntime?.route('camp'));
        panel.append(camp);
        const lesson = node('button','signal-settings-camp','Öğreticiyi tekrar oyna');
        lesson.type='button';lesson.id='settings-lesson-replay';lesson.setAttribute('aria-haspopup','dialog');
        lesson.setAttribute('data-no-i18n','');
        // Keep Settings open underneath. It already owns the paused state.
        lesson.onclick=()=>window.KumFeneriTutorial?.open(lesson);
        panel.append(lesson);
        if (window.LostSignalTerms?.enabled) {
            for (const [name,id,label] of [['terms','settings-terms','Kullanım Koşulları'],['privacy','settings-privacy','Gizlilik Politikası']]) {
                const button = node('button','signal-settings-camp',label);
                button.type = 'button'; button.id = id; button.lang = 'tr';
                button.setAttribute('aria-haspopup','dialog');
                button.setAttribute('data-no-i18n','');
                button.onclick = () => window.LostSignalTerms?.openPage(name, button);
                panel.append(button);
            }
        }
        const feel = section('feelSection');
        toggle(feel,'vibration',()=>Fx.settings().vibration,()=>preference({vibration:!Fx.settings().vibration}));
        toggle(feel,'reduceMotion',()=>Fx.settings().reducedMotion,()=>preference({reducedMotion:!Fx.settings().reducedMotion}));
        select(feel,'intensity',['auto','low','medium','high'].map(k=>[k,t(k==='auto'?'automatic':k)]),()=>Fx.settings().intensity,value=>preference({intensity:value}));
        const device = section('deviceSection');
        try { const saved=localStorage.getItem('lostSignal:device');if(['auto','phone','tablet','pc'].includes(saved))game.deviceMode=saved; } catch {}
        if (language) { for (const option of language.options) option.textContent = ({tr:'TR · Türkçe',en:'EN · English',es:'ES · Español',de:'DE · Deutsch'})[option.value] || option.value; device.append(language); }
        select(device,'deviceMode',['auto','phone','tablet','pc'].map(k=>[k,t(k==='auto'?'automatic':k)]),()=>game.deviceMode||'auto',setDeviceMode);
        const space = document.getElementById('ls-space-setting');
        if (space) { space.className = 'signal-settings-row'; device.append(space); }
        const account = section('accountSection');
        const signIn = node('button','signal-existing-toggle',t('accountOpen')); signIn.onclick=()=>close(false,()=>{if(typeof openAuthModal==='function')openAuthModal();});account.append(signIn);
        const reset = node('button','signal-existing-toggle',t('resetGame')); reset.onclick=()=>close(false,openHardResetConfirm);account.append(reset);
        const stats = section('statsSection');
        for (const [key,id] of [['totalKills','stat-total-kills'],['bossKills','stat-boss-kills'],['highestWave','stat-max-wave']]) { const row=node('div','signal-settings-row',t(key)), value=node('strong','');value.id=id;row.append(value);stats.append(row); }
        panel.append(node('small','signal-settings-version','LOST SIGNAL'));
        modal.addEventListener('click', e=> { if(e.target===modal)close(); });
        let startX=0,startY=0;
        shell.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;},{passive:true});
        shell.addEventListener('pointerup',e=>{if(e.clientX-startX>80&&Math.abs(e.clientY-startY)<45&&!e.target.closest('select,input'))close();},{passive:true});
        modal.addEventListener('keydown',e=>{
            if(e.key==='Escape'){e.preventDefault();close();}
            if(e.key!=='Tab')return;
            const focus=[...modal.querySelectorAll('button,select,summary')].filter(el=>el.getClientRects().length),first=focus[0],last=focus.at(-1);
            if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
            if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
        });
        addEventListener('popstate',()=>{if(!modal.classList.contains('hidden'))close(true);});
        addEventListener('resize',()=>{if(game.deviceMode==='auto')applyBodyClasses();});
    }
    function open(opener) {
        if(!modal)mount(); if(!modal||!modal.classList.contains('hidden'))return;
        // Opening from a native meta dialog must wait until its history unwind completes.
        if(history.state?.metaUI){setTimeout(()=>open(opener),60);return;}
        returnFocus=opener?.isConnected ? opener : document.activeElement; resume=!isPaused; if(resume)togglePause();
        setElText('stat-total-kills',formatNumber(game.stats.totalKills));setElText('stat-boss-kills',formatNumber(game.stats.bossKills));setElText('stat-max-wave',game.highestWave);
        const camp = modal.querySelector('#settings-afk-mode');
        if (camp) {
            const lang = typeof getGameLanguage === 'function' ? getGameLanguage() : 'tr';
            const [title, hint] = ({
                tr:['AFK Modu','Ara ver. Oyundan çıkınca ikmal birikir.'],
                en:['AFK Mode','Take a break. Supply builds up when you leave.'],
                de:['AFK-Modus','Mach eine Pause. Vorräte sammeln sich bei Abwesenheit.'],
                es:['Modo AFK','Haz una pausa. Los suministros se acumulan al salir.']
            })[lang] || ['AFK Mode','Take a break. Supply builds up when you leave.'];
            camp.setAttribute('aria-label',title);
            const art=node('img','signal-camp-art');
            art.src='assets/station/workshop-visuals/season-parts-matte.webp';art.alt='';art.width=44;art.height=44;
            art.addEventListener('error',()=>{art.hidden=true;},{once:true});
            const copy=node('span','signal-camp-copy');copy.append(node('strong','',title),node('small','',hint));
            const arrow=node('span','signal-camp-arrow','›');arrow.setAttribute('aria-hidden','true');
            camp.replaceChildren(art,copy,arrow);
            camp.hidden = Boolean(window.GameModeRuntime?.isStoryActive() || document.body.dataset.gameMode==='story');
        }
        const lesson=modal.querySelector('#settings-lesson-replay');
        if(lesson)lesson.hidden=!window.KumFeneriTutorial||Boolean(window.GameModeRuntime?.isStoryActive()||document.body.dataset.gameMode==='story');
        window.KumFeneriTutorial?.refreshCopy();
        modal.classList.remove('hidden'); document.body.classList.add('signal-settings-open');
        modal.querySelectorAll('.signal-switch').forEach(button=>button.sync());
        history.pushState({...history.state,signalSettings:true},'');pushing=true;
        modal.querySelector('header button').focus();
    }
    function close(fromHistory=false,after) {
        if(!modal||closing||modal.classList.contains('hidden'))return;
        // Dismiss synchronously; a decorative exit must not hold focus or
        // consume the next tap. History navigation still owns its callback.
        closing=true;
        modal.classList.add('hidden');document.body.classList.remove('signal-settings-open');
        if(resume&&isPaused&&!isDefeated&&document.getElementById('mode-main-menu')?.classList.contains('menu-hidden'))togglePause();
        resume=false;
        const unwind=pushing&&!fromHistory&&history.state?.signalSettings;
        pushing=false;closing=false;
        if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
        if(unwind){
            if(after)addEventListener('popstate',after,{once:true});
            history.back();
        }else if(after)after();
    }
    window.SignalSettings={open,close};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
