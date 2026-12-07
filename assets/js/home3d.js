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
      .then(() => window.Agnel3D.hero({ canvas, box: hero, anchor: hero.querySelector('.hero-crest') }))
      .then(() => hero.classList.add('has-3d'))
      .catch(() => { /* keep the still crest */ });
  }
  if (document.getElementById('preloader')) document.addEventListener('preloader:done', () => setTimeout(start, 60), { once: true });
  else if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
})();
