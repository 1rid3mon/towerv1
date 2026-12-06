(() => {
    'use strict';
    if (window !== window.top || typeof window.LostSignalRewardedProbe?.postMessage !== 'function') return;
    const menu = document.querySelector('.mode-menu-tools');
    if (!menu || document.getElementById('ls-rewarded-probe')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'ls-rewarded-probe';
    button.className = 'mode-menu-tool';
    button.setAttribute('data-no-i18n','');
    button.textContent = 'Test reklamı · ödül yok';
    button.addEventListener('click', event => {
        if (event.isTrusted) window.LostSignalRewardedProbe.postMessage('open-demo');
    });
    menu.append(button);
})();
