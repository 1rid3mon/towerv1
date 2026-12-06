/* Device-local acknowledgement of a versioned preview; never an ad/data consent. */
(() => {
  'use strict';
  if (window !== window.top) return;
  const key = 'lostSignal:acceptedTerms';
  // No production gate until the actual release text, links and data practices are approved.
  const version = 'preview-tr-1';
  const enabled = document.documentElement.dataset.termsPreview === '1' || new URLSearchParams(location.search).get('termsPreview') === '1';
  const dialog = document.getElementById('ls-terms-dialog');
  const intro = document.getElementById('ls-terms-intro');
  const reader = document.getElementById('ls-terms-reader');
  const heading = document.getElementById('ls-terms-heading');
  const pages = {
    terms: ['Kullanım Koşulları', [
      'Bu önizleme Lost Signal’ı denemek içindir. Deneme sürümünün özellikleri, oyun dengesi ve ilerleme biçimi değişebilir; yerel kayıt, uygulama verileri temizlendiğinde kaybolabilir.',
      'Oyun içi kaynaklar gerçek para değildir ve nakde çevrilemez. Bu önizlemeyi kabul etmek satın alma işlemi başlatmaz.',
      'Oyunu normal şekilde kullan; başka bir oyuncunun hesabına ya da ilerlemesine müdahale etme. Bu metin kanuni haklarını ortadan kaldırmaz.'
    ]],
    privacy: ['Gizlilik Politikası', [
      'Bu ekrandaki koşul tercihi bu cihaza kaydedilir. Kabul etmek reklam, kişiselleştirme veya kişisel veri erişimine izin vermez.',
      'Çevrimdışı Android deneme sürümü oyun ilerlemesini ve tercihlerini cihazda saklar; bu sürümde giriş, bulut kaydı, reklam ve satın alma yoktur. Uygulama verilerini silmek kayıtlarını ve tercihlerini de siler.',
      'Web sürümü farklıdır: giriş yaparsan hesap ve oyun kaydı bulut hizmetleriyle işlenebilir. Bu önizleme, web politikasının veya gelecekteki reklamlı sürümün nihai gizlilik bildirimi değildir.'
    ]]
  };
  let blocking = false, opener = null, lastLink = null;
  function showIntro() {
    intro.hidden = false; reader.hidden = true;
    heading.textContent = 'Lost Signal’a hoş geldin';
    document.getElementById('ls-terms-accept').focus();
  }
  function openPage(name, source) {
    if (!pages[name]) return;
    lastLink = source;
    if (!dialog.open) { opener = source; dialog.showModal(); }
    intro.hidden = true; reader.hidden = false;
    const [title, paragraphs] = pages[name];
    heading.textContent = title;
    const copy = document.getElementById('ls-terms-copy');
    copy.replaceChildren(...paragraphs.map(text => Object.assign(document.createElement('p'), {textContent:text})));
    heading.focus();
  }
  function back() {
    if (blocking) { showIntro(); lastLink?.focus(); return; }
    dialog.close(); opener?.focus(); opener = lastLink = null;
  }
  document.querySelectorAll('#ls-terms-intro [data-terms-page]').forEach(button => {
    button.addEventListener('click', () => openPage(button.dataset.termsPage, button));
  });
  document.getElementById('ls-terms-back').addEventListener('click', back);
  dialog.addEventListener('cancel', event => { event.preventDefault(); if (!reader.hidden) back(); });
  document.getElementById('ls-terms-accept').addEventListener('click', () => {
    if (!blocking) return;
    try { localStorage.setItem(key, version); } catch (_) { /* allow this session only */ }
    blocking = false;
    dialog.close();
    document.dispatchEvent(new Event('lostsignal:termsAccepted'));
  });
  window.LostSignalTerms = {enabled, isPending: () => blocking, openPage};
  document.addEventListener('DOMContentLoaded', () => {
    if (!enabled) return;
    try { if(localStorage.getItem(key) === version) return; } catch (_) {}
    blocking = true;
    dialog.showModal();
    showIntro();
  }, {once:true});
})();
