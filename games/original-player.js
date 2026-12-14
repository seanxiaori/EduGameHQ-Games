// Versioned games stay byte-for-byte identical to the reviewed single-file builds.
(() => {
  const frame = document.querySelector('iframe');
  const site = 'https://www.edugamehq.com';
  const slug = document.body.dataset.game;
  const tide = slug === 'tideport-locks';
  const codes = tide ? ['en','zh','ja','ko','pt-BR','es','fr','de','hi','ru','ar','he'] : ['en','zh','ja'];
  const locale = s => codes.find(code => code.toLowerCase() === String(s).toLowerCase());
  let lang = locale(new URLSearchParams(location.search).get('lang'));
  let doc;
  function sync() {
    if (!doc || !lang) return;
    const picker = doc.getElementById(tide ? 'locale' : 'lang');
    if (!picker) return;
    if (picker.tagName === 'SELECT') {
      if (picker.value !== lang) {
        picker.value = lang;
        picker.dispatchEvent(new frame.contentWindow.Event('change'));
      }
    } else {
      for (let n=0; n<3 && doc.documentElement.lang!==lang; n++) picker.click();
    }
  }
  window.addEventListener('message', e => {
    if (e.source !== parent || e.origin !== site || e.data?.type !== 'edugamehq-locale') return;
    const next = locale(e.data.lang);
    if (next) { lang = next; sync(); }
  });
  frame.addEventListener('load', () => {
    doc = frame.contentDocument;
    if (!doc?.getElementById('boot')) return;
    sync();
    let home;
    if (tide) {
      const label = doc.querySelector('header small');
      home = doc.createElement('a');
      home.textContent = 'EduGameHQ ↗';
      home.target = '_blank';
      home.rel = 'noopener noreferrer';
      home.style.color = 'inherit';
      label.replaceChildren(home);
      home.id = 'home';
    }
    function update() {
      const code = locale(doc.documentElement.lang) || 'en';
      document.documentElement.lang = code;
      document.title = frame.title = doc.title;
      if (home) home.href = site + (code==='en'?'':'/'+code.toLowerCase()) + '/games/' + slug + '/';
    }
    update();
    new MutationObserver(update).observe(doc.documentElement, {attributes:true,attributeFilter:['lang']});
    if (tide && parent !== window) {
      let level = 0;
      const sent = new Set();
      const emit = type => {
        if (!level || sent.has(type + level)) return;
        sent.add(type + level);
        parent.postMessage({source:'edugamehq-progress',gameSlug:slug,type,level},site);
      };
      function track() {
        if (!doc.body.classList.contains('fleet')) {level=0; return}
        level = Number(doc.getElementById('chart').textContent.match(/(\d+)\/24/)?.[1]);
        if (doc.querySelector('#controls .go')) emit('level_complete');
      }
      track();
      new MutationObserver(track).observe(doc.body,{childList:true,subtree:true});
      // A pour can be a tap, a drag or a keystroke. Count accepted moves only.
      new MutationObserver(changes => {
        if (changes.some(change => change.target.matches('.jar.used') &&
            !(change.oldValue || '').split(' ').includes('used'))) emit('level_start');
      }).observe(doc.getElementById('controls'), {
        attributes:true, attributeFilter:['class'], attributeOldValue:true, subtree:true
      });
    }
    frame.style.visibility = 'visible';
    document.querySelector('p').hidden = true;
    frame.focus({preventScroll:true});
  });
  frame.src = frame.dataset.file + (lang ? '?lang='+lang : '');
})();
