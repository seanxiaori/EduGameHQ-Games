// Fetch reviewed builds as inert text. Never navigate to an unadapted game.
(() => {
  const frame = document.querySelector('iframe');
  const site = 'https://www.edugamehq.com';
  const slug = document.body.dataset.game;
  const builds = {
    'tideport-locks': ['r3.html', 'sha256-r+J5brWLFWviKblMpxkalUdz38LbaR5dyPk2aelx2Xk='],
    'mirror-harbor': ['r4.html', 'sha256-p5mEwZj4nsCaUWNl5llbyze235OlhJ0GOLSOuBGHYfE='],
    'cloud-jam': ['r5.html', 'sha256-rm3t+S0wHbPolPgX49e4B0wvgjOKq6zubkUr0eWaLFY=']
  };
  if (!Object.hasOwn(builds, slug)) return;
  const [file, integrity] = builds[slug];
  const tide = slug === 'tideport-locks';
  const codes = tide ? ['en','zh','ja','ko','pt-BR','es','fr','de','hi','ru','ar','he'] : ['en','zh','ja'];
  const locale = s => codes.find(code => code.toLowerCase() === s?.toLowerCase());
  const requested = new URLSearchParams(location.search).get('lang');
  const path = '/games/' + slug + '/';
  const official = window.origin === 'https://games.edugamehq.com' &&
    (location.pathname === path || location.pathname === path + 'index.html');
  const directSiteCandidate = official && parent !== window && parent === top;
  let lang = requested === null ? undefined : locale(requested) || 'en';
  let reportProgress = false;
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

  // OriginalDetail sends {type, lang} to this particular player on iframe load.
  // Decide once, before any game code runs. Late locale changes cannot grant access.
  const persistent = new Promise(resolve => {
    if (!directSiteCandidate) {
      resolve(official && window === top);
      return;
    }
    window.addEventListener('message', e => {
      if (!e.isTrusted || e.source !== parent || e.origin !== site) return;
      const data = e.data;
      if (!data || Object.getPrototypeOf(data) !== Object.prototype ||
          Object.keys(data).length !== 2 || data.type !== 'edugamehq-locale' ||
          !codes.includes(data.lang)) return;
      lang = data.lang;
      resolve(true);
      sync();
    });
    window.addEventListener('load', () => setTimeout(() => resolve(false), 400), {once:true});
  });

  // The pinned builds each have one executable inline script. Bind its storage
  // lexically so even the very first restore uses this instance's private Map.
  function isolate(html) {
    const start = '<script>';
    const at = html.indexOf(start);
    const end = html.indexOf('</script>', at);
    if (at < 0 || end < 0 || at !== html.lastIndexOf(start)) throw Error('Unexpected build');
    const memory = `{
      const entries = new Map();
      const localStorage = {
        getItem: key => entries.get(key) ?? null,
        setItem: (key, value) => entries.set(key, String(value))
      };
    `;
    return html.slice(0, at + start.length) + memory +
      html.slice(at + start.length, end) + '\n}' + html.slice(end);
  }

  function destination(code) {
    return site + (code === 'en' ? '' : '/' + code.toLowerCase()) + path;
  }
  const fallback = document.querySelector('p a');
  fallback.href = destination(lang || 'en');

  frame.addEventListener('load', () => {
    doc = frame.contentDocument;
    if (!doc?.getElementById('boot')?.hidden) return;
    sync();
    const home = doc.createElement('a');
    home.id = 'home';
    home.textContent = 'EduGameHQ ↗';
    home.target = '_blank';
    home.rel = 'noopener noreferrer';
    home.style.cssText = 'color:inherit;display:inline-block;font:800 13px/1.65 system-ui;letter-spacing:0;text-transform:none;white-space:nowrap';
    if (tide) {
      doc.querySelector('header small').replaceChildren(home);
    } else if (slug === 'cloud-jam') {
      const label = doc.querySelector('.mark i');
      label.style.display = 'block';
      label.replaceChildren(home);
    } else {
      doc.querySelector('header').before(home);
    }
    function update() {
      const code = locale(doc.documentElement.lang) || 'en';
      document.documentElement.lang = code;
      document.title = frame.title = doc.title;
      home.href = destination(code);
    }
    update();
    new MutationObserver(update).observe(doc.documentElement, {attributes:true,attributeFilter:['lang']});
    if (reportProgress) {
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

  async function launch() {
    const response = await fetch('./' + file, {
      integrity, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'
    });
    if (!response.ok) return;
    const html = await response.text();
    const trusted = await persistent;
    reportProgress = trusted && directSiteCandidate && tide;
    frame.srcdoc = trusted ? html : isolate(html);
  }
  launch().catch(() => { /* Leave only the fixed, new-tab site link available. */ });
})();
