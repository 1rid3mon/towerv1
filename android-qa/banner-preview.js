/* Offline layout rehearsal, only loaded by stage-web.cjs --banner-preview. */
(() => {
    'use strict';
    const menu = document.getElementById('mode-main-menu');
    const contents = menu?.querySelector('.mode-menu-inner');
    if (!menu || !contents) return;

    const strip = document.createElement('aside');
    strip.id = 'qa-banner-placement';
    strip.hidden = true;
    strip.innerHTML = '<div><span>REKLAM ALANI · TEST</span><small>Canlı reklam yok</small></div>';
    document.body.append(strip);

    const overlaySelector = 'dialog[open], [role="dialog"], [aria-modal="true"], [id$="-modal"], #isolated-story-runtime-overlay';
    let consent = false, available = false, pending = false;
    const visible = node => !node.hidden && node.getAttribute('aria-hidden') !== 'true' &&
        node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
    function update() {
        let show = consent && available && !document.hidden && visible(menu) && !menu.classList.contains('menu-hidden');
        const view = window.visualViewport;
        if (show) {
            const safeHeight = Math.min(innerHeight, view?.height ?? innerHeight);
            // Do not use the keyboard/navigation region or shrink a scrolling menu.
            show = safeHeight >= Math.max(420, Math.ceil(contents.getBoundingClientRect().height) + 140) &&
                Math.min(innerWidth, view?.width ?? innerWidth) >= 360 &&
                !(document.activeElement?.matches('input, textarea, select, [contenteditable]')) &&
                ![...document.querySelectorAll(overlaySelector)].some(node => node !== menu && visible(node));
        }
        if (strip.hidden === show) strip.hidden = !show;
        menu.classList.toggle('qa-banner-reserved', show);
    }
    function queue() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; update(); });
    }
    // Simulated states only; no provider, iframe, requests, persistence or click target.
    Object.defineProperty(window, 'TowerQABannerPreview', {value: Object.freeze({
        setStatus(next = {}) {
            consent = next.consent === true;
            available = next.available === true;
            update();
        }
    })});
    const observer = new MutationObserver(queue);
    observer.observe(document.body, {subtree: true, childList: true, attributes: true,
        attributeFilter: ['open', 'hidden', 'aria-hidden', 'class']});
    window.addEventListener('resize', queue);
    window.visualViewport?.addEventListener('resize', queue);
    document.addEventListener('visibilitychange', update);
    document.addEventListener('focusin', queue);
    document.addEventListener('focusout', queue);
})();
