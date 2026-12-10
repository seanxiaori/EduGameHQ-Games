(() => {
  if (window.parent === window || !document.referrer) return;

  const parentOrigin = new URL(document.referrer).origin;
  const gameSlug = document.documentElement.dataset.eduGame;
  if (!gameSlug) return;

  const reported = new Set();
  window.reportEduGameProgress = (type, level) => {
    if (!Number.isInteger(level) || level < 1 || level > 100) return;
    const key = `${type}:${level}`;
    if (reported.has(key)) return;
    reported.add(key);
    window.parent.postMessage({ source: 'edugamehq-progress', gameSlug, type, level }, parentOrigin);
  };
})();
