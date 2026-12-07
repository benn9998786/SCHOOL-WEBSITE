/* 3D crest scenes for the Home page: the loading screen and the top section.
 *
 * Loaded only on the Home page, after assets/vendor/three-r128.min.js.
 * The loading screen (src/partials/preloader-3d.html) calls Agnel3D.intro();
 * the top section is started by Agnel3D.hero() once the loading screen is done.
 * Visitors with animations turned off, or without WebGL, never load this file.
 */
(function () {
  if (!window.THREE) return;
  const T = window.THREE;
  const LOGO = 'images/logo.png';
  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp01 = t => Math.max(0, Math.min(1, t));
  const lerp = (a, b, t) => a + (b - a) * t;

  let logoImg = null;
  function loadLogo() {
    if (logoImg) return logoImg;
    logoImg = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = LOGO; });
    return logoImg;
  }

  /* The crest as a thick shield with a gold edge (same outline as the old loading screen, 160 x 238) */
  function shieldShape() {
    const H = 238, s = new T.Shape(), Y = y => H - y;
    s.moveTo(80, Y(1.5));
    s.bezierCurveTo(58, Y(18), 32, Y(28), 2, Y(31));
    s.lineTo(2, Y(166));
    s.bezierCurveTo(4, Y(212), 40, Y(236.5), 80, Y(236.5));
    s.bezierCurveTo(120, Y(236.5), 156, Y(212), 158, Y(166));
    s.lineTo(158, Y(31));
    s.bezierCurveTo(128, Y(28), 102, Y(18), 80, Y(1.5));
    return s;
  }
  function gold(extra) {
    return new T.MeshStandardMaterial(Object.assign({ color: 0xf4c400, metalness: .85, roughness: .28, emissive: 0x3a2a00 }, extra));
  }
  function makeShield(img, maxAniso) {
    /* Body: extruded outline, navy on both flat sides, gold edge. Picture: a separate front face, so the back is never mirrored. */
    const shape = shieldShape();
    const body = new T.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: true, bevelThickness: 4, bevelSize: 3.5, bevelSegments: 5, curveSegments: 40 });
    body.translate(-80, -119, -7); /* centre: outline spans 0-160 by 0-238, depth -4 to 18 */
    const back = new T.MeshStandardMaterial({ color: new T.Color(0x0b2a55).convertSRGBToLinear(), roughness: .5, metalness: .3 });
    const g = new T.Group();
    g.add(new T.Mesh(body, [back, gold()]));
    const faceGeo = new T.ShapeGeometry(shape, 40);
    faceGeo.translate(-80, -119, 11.2); /* just in front of the front cap */
    const tex = new T.Texture(img); tex.needsUpdate = true;
    tex.repeat.set(1 / 160, 1 / 238); /* picture coordinates come from the 160 x 238 outline */
    tex.anisotropy = maxAniso; tex.encoding = T.sRGBEncoding;
    g.add(new T.Mesh(faceGeo, new T.MeshStandardMaterial({ map: tex, roughness: .5, metalness: .1 })));
    g.userData.unit = 1 / 238; /* scale for a shield 1 unit tall */
    return g;
  }
  /* A complete gold ring that floats behind the crest, with small glowing beads travelling round it.
     Returned as a group; group.userData.setOpacity(x) fades the whole ring. */
  function halo(radius, thick, beads) {
    const g = new T.Group();
    const ringMat = new T.MeshStandardMaterial({ color: new T.Color(0xe3b20a).convertSRGBToLinear(), metalness: .9, roughness: .25, emissive: 0x2a1d00, transparent: true });
    g.add(new T.Mesh(new T.TorusGeometry(radius, thick, 16, 220), ringMat));
    const beadMat = new T.MeshBasicMaterial({ color: 0xfff1b0, transparent: true });
    const glowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,241,176,1)'); grd.addColorStop(.3, 'rgba(244,196,0,.55)'); grd.addColorStop(1, 'rgba(244,196,0,0)');
      x.fillStyle = grd; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
    })();
    const glowMat = new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    for (let i = 0; i < beads; i++) {
      const a = i / beads * Math.PI * 2;
      const bead = new T.Mesh(new T.SphereGeometry(thick * 2.4, 16, 12), beadMat);
      bead.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      const glow = new T.Sprite(glowMat); glow.scale.setScalar(thick * 16); glow.position.copy(bead.position);
      g.add(bead, glow);
    }
    g.userData.setOpacity = o => { ringMat.opacity = o; beadMat.opacity = o; glowMat.opacity = o; };
    return g;
  }
  function addLights(scene) {
    scene.add(new T.AmbientLight(0xffffff, .8));
    const key = new T.DirectionalLight(0xfff1c4, 1.05); key.position.set(3, 4, 6); scene.add(key);
    const warm = new T.PointLight(0xf4c400, 1.6, 22); warm.position.set(-4, 1, 4); scene.add(warm);
    const cool = new T.PointLight(0x5aa9ff, .9, 22); cool.position.set(4, -2, 3); scene.add(cool);
    return warm;
  }
  function dust(n, spread, size) {
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3), sp = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (Math.random() - .5) * spread; p[i * 3 + 1] = (Math.random() - .5) * spread; p[i * 3 + 2] = (Math.random() - .7) * spread * .5;
      sp[i] = .2 + Math.random() * .6;
    }
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), grd = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, 'rgba(255,243,176,1)'); grd.addColorStop(.35, 'rgba(244,196,0,.75)'); grd.addColorStop(1, 'rgba(244,196,0,0)');
    x.fillStyle = grd; x.fillRect(0, 0, 32, 32);
    const pts = new T.Points(g, new T.PointsMaterial({ size, map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .9 }));
    pts.userData.speed = sp; pts.userData.spread = spread;
    return pts;
  }
  function driftDust(pts, dt) {
    const a = pts.geometry.attributes.position, s = pts.userData.speed, half = pts.userData.spread / 2;
    for (let i = 0; i < s.length; i++) {
      let y = a.array[i * 3 + 1] + s[i] * dt * .35;
      if (y > half) y = -half;
      a.array[i * 3 + 1] = y;
    }
    a.needsUpdate = true;
  }
  function renderer(canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.outputEncoding = T.sRGBEncoding;
    return r;
  }
  /* Visible half-height of the view at depth 0 */
  const halfView = cam => cam.position.z * Math.tan(T.MathUtils.degToRad(cam.fov / 2));

  /* Turn a box on the page (DOMRect) into a centre point and height in the 3D view */
  function boxToWorld(cam, r) {
    const hv = halfView(cam);
    return {
      pos: new T.Vector3(((r.left + r.width / 2) / innerWidth * 2 - 1) * hv * cam.aspect, -((r.top + r.height / 2) / innerHeight * 2 - 1) * hv, 0),
      height: r.height / innerHeight * 2 * hv,
    };
  }

  /* ---------------- Loading screen ----------------
     opts: { canvas, anchor() -> DOMRect where the crest goes, minTime, isReady(), stopped(),
             onSettled(), onExit(), onDone(), target() -> DOMRect of the menu logo } */
  async function intro(opts) {
    const img = await loadLogo();
    if (!img) throw new Error('crest image missing');
    const R = renderer(opts.canvas), scene = new T.Scene();
    const cam = new T.PerspectiveCamera(38, 1, .1, 100); cam.position.set(0, 0, 10);
    const warm = addLights(scene);
    const group = new T.Group(); scene.add(group);
    const shield = makeShield(img, R.capabilities.getMaxAnisotropy());
    const ringA = halo(.68, .010, 3), ringB = halo(.77, .006, 2); /* clear of the crest corners (0.6) */
    group.add(shield, ringA, ringB);
    const d = dust(innerWidth < 760 ? 220 : 520, 16, .08); scene.add(d);

    let H = 1, home = new T.Vector3();
    function size() {
      R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
      const w = boxToWorld(cam, opts.anchor());
      H = w.height; home = w.pos;
    }
    size(); addEventListener('resize', size);

    const t0 = performance.now(), MIN = opts.minTime || 2400, OUT = 800;
    let exitAt = 0, settledSent = false, fromPos = null, toPos = null, toScale = .2, last = t0;

    function stop() {
      removeEventListener('resize', size);
      R.dispose(); if (R.forceContextLoss) R.forceContextLoss();
    }

    return new Promise(done => {
      function frame(now) {
        if (opts.stopped && opts.stopped()) { stop(); done(); return; }
        const t = now - t0, dt = Math.min(.05, (now - last) / 1000); last = now;
        /* enter: grows in while turning, then eases to a stop facing the front */
        const grow = easeInOut(clamp01(t / 1000));
        const settle = easeInOut(clamp01(t / (MIN * .85)));
        let s = H * lerp(.5, 1, grow);
        shield.rotation.y = (1 - settle) * Math.PI * 2;
        shield.rotation.x = Math.sin(t * .0016) * .12 * (1 - settle);
        /* gentle tilt so they read as 3D rings; they sit behind the crest, so they never cross its face */
        ringA.rotation.set(.22 + Math.sin(t * .0007) * .06, .18, t * .0009); ringB.rotation.set(-.2, -.16 + Math.sin(t * .0006) * .05, -t * .0006);
        let fade = grow;
        warm.position.set(Math.cos(t * .0014) * 5, 1.5, Math.sin(t * .0014) * 5 + 2);
        d.rotation.z = t * .0001; driftDust(d, dt);
        /* the motto starts rising while the crest is still turning, so it has time to show in full */
        if (!settledSent && settle >= .45) { settledSent = true; opts.onSettled && opts.onSettled(); }

        if (!exitAt && t >= MIN && opts.isReady()) {
          exitAt = now;
          const r = opts.target && opts.target();
          fromPos = home.clone();
          if (r && r.bottom > 0 && r.width > 0) { const w = boxToWorld(cam, r); toPos = w.pos; toScale = w.height / H; }
          else toPos = home.clone();
          opts.onExit && opts.onExit();
        }
        let ra = s, rb = s;
        if (exitAt) {
          /* fly into the menu logo while the rings open out and fade */
          const e = easeInOut(clamp01((now - exitAt) / OUT));
          group.position.lerpVectors(fromPos, toPos, e);
          s *= lerp(1, toScale, e);
          ra = s * (1 + e * 1.4); rb = s * (1 + e * 2);
          fade = 1 - e;
          d.material.opacity = .9 * (1 - e);
          if (now - exitAt > OUT) { stop(); opts.onDone && opts.onDone(); done(); return; }
        } else group.position.copy(home);
        ringA.userData.setOpacity(fade); ringB.userData.setOpacity(fade * .8);
        shield.scale.setScalar(s * shield.userData.unit);
        ringA.scale.setScalar(ra); ringB.scale.setScalar(rb);
        ringA.position.z = ringB.position.z = -s * .25;
        R.render(scene, cam);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------------- Top section of the Home page ---------------- */
  function book(color) {
    const page = new T.MeshStandardMaterial({ color: new T.Color(0xf6f1e3).convertSRGBToLinear(), roughness: .9 });
    const cover = new T.MeshStandardMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness: .55, metalness: .1 });
    const b = new T.Group();
    /* box faces: +x pages, -x spine, +y/-y pages, +z/-z covers */
    const body = new T.Mesh(new T.BoxGeometry(.62, .86, .16), [page, cover, page, page, cover, cover]);
    const band = new T.Mesh(new T.BoxGeometry(.012, .86, .17), gold({ roughness: .3 }));
    band.position.x = -.31;
    const strip = new T.Mesh(new T.BoxGeometry(.5, .06, .005), gold({ roughness: .35 }));
    strip.position.set(0, .22, .083);
    b.add(body, band, strip);
    return b;
  }
  function gradCap() {
    const navy = new T.MeshStandardMaterial({ color: new T.Color(0x0b1f3d).convertSRGBToLinear(), roughness: .55 });
    const cap = new T.Group();
    const board = new T.Mesh(new T.BoxGeometry(1, .05, 1), navy);
    const crown = new T.Mesh(new T.CylinderGeometry(.33, .38, .3, 32), navy); crown.position.y = -.17;
    const button = new T.Mesh(new T.SphereGeometry(.05, 16, 12), gold()); button.position.y = .045;
    const cord = new T.Mesh(new T.CylinderGeometry(.012, .012, .5, 8), gold()); cord.rotation.z = Math.PI / 2; cord.position.set(.25, .05, 0);
    const hang = new T.Mesh(new T.CylinderGeometry(.012, .012, .32, 8), gold()); hang.position.set(.5, -.11, 0);
    const tassel = new T.Mesh(new T.ConeGeometry(.06, .16, 16), gold()); tassel.position.set(.5, -.32, 0); tassel.rotation.x = Math.PI;
    cap.add(board, crown, button, cord, hang, tassel);
    return cap;
  }

  async function hero(opts) {
    const img = await loadLogo();
    if (!img) throw new Error('crest image missing');
    const canvas = opts.canvas, box = opts.box || canvas.parentElement;
    const R = renderer(canvas), scene = new T.Scene();
    const cam = new T.PerspectiveCamera(36, 1, .1, 100);
    const warm = addLights(scene);
    const group = new T.Group(); scene.add(group);

    const shield = makeShield(img, R.capabilities.getMaxAnisotropy());
    shield.scale.setScalar(3.1 * shield.userData.unit);
    const ring = halo(2.1, .02, 3), ring2 = halo(2.36, .011, 2);
    ring.position.z = ring2.position.z = -.7; /* behind the crest */
    group.add(shield, ring, ring2);

    const books = [0x0d3b7a, 0xb3261e, 0x1f6f43].map((c, i) => { const b = book(c); b.userData.a = i * Math.PI * 2 / 3 + .5; group.add(b); return b; });
    const cap = gradCap(); group.add(cap);
    const d = dust(innerWidth < 760 ? 120 : 260, 18, .06); scene.add(d);

    /* The 3D crest takes the place and size of the still crest image (opts.anchor), which CSS positions */
    function place() {
      const bw = box.clientWidth, bh = box.clientHeight, br = box.getBoundingClientRect(), r = opts.anchor.getBoundingClientRect();
      R.setSize(bw, bh, false); cam.aspect = bw / bh; cam.updateProjectionMatrix();
      cam.position.set(0, 0, 11);
      const hv = halfView(cam);
      const cx = (r.left - br.left + r.width / 2) / bw * 2 - 1, cy = -((r.top - br.top + r.height / 2) / bh * 2 - 1);
      group.position.set(cx * hv * cam.aspect, cy * hv, 0);
      group.scale.setScalar((r.height / bh * 2 * hv) / 3.1); /* shield is 3.1 units tall in the group */
    }
    place();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(place) : null;
    ro ? ro.observe(box) : addEventListener('resize', place);

    let mx = 0, my = 0, tx = 0, ty = 0, visible = true, last = performance.now(), stopped = false;
    /* Slowness guard: if frames keep taking too long, switch the 3D off (the still crest comes back) */
    let slowFrames = 0, checked = 0;
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);

    const t0 = performance.now();
    canvas.classList.add('on');
    (function frame(now) {
      if (stopped) return;
      requestAnimationFrame(frame);
      if (!visible || document.hidden) { last = now; return; }
      const gap = now - last;
      if (checked < 90) { checked++; if (gap > 60) slowFrames++; if (checked === 90 && slowFrames > 45) { stopped = true; canvas.classList.remove('on'); R.dispose(); if (opts.onSlow) opts.onSlow(); return; } }
      const t = (now - t0) / 1000, dt = Math.min(.05, gap / 1000); last = now;
      mx += (tx - mx) * .035; my += (ty - my) * .035;
      /* calm float and a gentle turn toward the pointer */
      shield.rotation.y = Math.sin(t * .5) * .28 + mx * .5;
      shield.rotation.x = -my * .25;
      shield.position.y = Math.sin(t * .9) * .08;
      ring.rotation.set(.25 - my * .12, .2 + mx * .18, t * .22);
      ring2.rotation.set(-.22, -.16, -t * .15);
      books.forEach((b, i) => {
        const a = b.userData.a + t * .22;
        b.position.set(Math.cos(a) * 2.75, Math.sin(a) * 2.75 * .9, -.3 + Math.sin(a + i) * .15);
        b.rotation.set(.25 + Math.sin(t * .6 + i) * .15, -.5 + Math.sin(t * .5 + i) * .35, Math.sin(t * .4 + i) * .2);
      });
      cap.position.set(-1.55, 1.95 + Math.sin(t * 1.1) * .06, .4); cap.rotation.set(.32, t * .35, -.12);
      warm.position.set(Math.cos(t * .6) * 5, 1.5, Math.sin(t * .6) * 5 + 2);
      driftDust(d, dt);
      R.render(scene, cam);
    })(t0);
  }

  window.Agnel3D = { intro, hero, loadLogo };
})();
