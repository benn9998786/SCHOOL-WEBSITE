/* Starts the 3D crest scene in the Home page's top section.
 * Waits for the loading screen to finish (so the two never compete), and skips
 * the 3D entirely for visitors with animations turned off or without WebGL:
 * they keep the still crest image. */
(function () {
  const canvas = document.getElementById('hero3d');
  if (!canvas || !window.__load3D) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.__can3D()) return;
  const hero = canvas.closest('.hero');

  function start() {
    window.__load3D()
      .then(() => window.Agnel3D.hero({ canvas, box: hero, anchor: hero.querySelector('.hero-crest'), onSlow: () => hero.classList.remove('has-3d') }))
      .then(() => hero.classList.add('has-3d'))
      .catch(() => { /* keep the still crest */ });
  }
  /* Start right after the loading screen (or once the page has loaded, if there was none) */
  const go = () => setTimeout(start, 60);
  const afterLoad = () => (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }));
  if (document.getElementById('preloader')) document.addEventListener('preloader:done', go, { once: true });
  else afterLoad();
})();
