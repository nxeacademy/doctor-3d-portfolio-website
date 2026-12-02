/* ============================================================
   Heart Care Clinic — three-hero.js
   Three.js hero: rotating DNA double helix with a pulsing
   heart core, orbit rings and a particle field.
   - Mouse parallax (eased)
   - Pauses when the hero is off screen (IntersectionObserver)
   - Static single frame for prefers-reduced-motion
   - Quiet fallback: if Three.js or WebGL is unavailable the
     canvas stays hidden and the CSS gradient + portrait carry
     the hero on their own.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  if (typeof THREE === 'undefined') return; // CDN blocked: static fallback

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (err) {
    return; // no WebGL: static fallback
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  scene.add(new THREE.AmbientLight(0x88aaff, 0.7));
  var keyLight = new THREE.PointLight(0x2dd4bf, 60, 60);
  keyLight.position.set(6, 4, 8);
  scene.add(keyLight);
  var rimLight = new THREE.PointLight(0xfb4d6d, 40, 60);
  rimLight.position.set(-7, -3, 6);
  scene.add(rimLight);

  var world = new THREE.Group();
  world.position.x = 3.4; // keep the helix to the right of the headline
  scene.add(world);

  /* ---- DNA double helix ---- */
  var helix = new THREE.Group();
  var strandGeo = new THREE.SphereGeometry(0.17, 14, 14);
  var matA = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.3, metalness: 0.15, emissive: 0x0b3f38 });
  var matB = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.15, emissive: 0x0a2c44 });
  var rungMat = new THREE.MeshStandardMaterial({ color: 0x9db8cc, roughness: 0.5, metalness: 0.3, transparent: true, opacity: 0.55 });
  var TURNS = 34, RADIUS = 1.55, STEP = 0.34;
  for (var i = 0; i < TURNS; i++) {
    var t = i / TURNS;
    var ang = t * Math.PI * 5.2;
    var y = (i - TURNS / 2) * STEP;
    var a = new THREE.Mesh(strandGeo, matA);
    a.position.set(Math.cos(ang) * RADIUS, y, Math.sin(ang) * RADIUS);
    helix.add(a);
    var b = new THREE.Mesh(strandGeo, matB);
    b.position.set(Math.cos(ang + Math.PI) * RADIUS, y, Math.sin(ang + Math.PI) * RADIUS);
    helix.add(b);
    if (i % 2 === 0) {
      var len = RADIUS * 2;
      var rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), rungMat);
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -ang;
      helix.add(rung);
    }
  }
  world.add(helix);

  /* ---- pulsing heart core ---- */
  var core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.85, 1),
    new THREE.MeshStandardMaterial({ color: 0xfb4d6d, roughness: 0.25, metalness: 0.2, emissive: 0x4d0a1a })
  );
  world.add(core);

  /* ---- orbit rings ---- */
  var rings = new THREE.Group();
  [[2.9, 0x2dd4bf], [3.5, 0x38bdf8], [4.1, 0xfb4d6d]].forEach(function (cfg, i) {
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(cfg[0], 0.016, 8, 140),
      new THREE.MeshBasicMaterial({ color: cfg[1], transparent: true, opacity: 0.5 })
    );
    ring.rotation.x = Math.PI / 2.6 + i * 0.35;
    ring.rotation.y = i * 0.5;
    rings.add(ring);
  });
  world.add(rings);

  /* ---- particle field ---- */
  var pCount = 420;
  var pGeo = new THREE.BufferGeometry();
  var pos = new Float32Array(pCount * 3);
  for (var p = 0; p < pCount; p++) {
    pos[p * 3] = (Math.random() - 0.5) * 26;
    pos[p * 3 + 1] = (Math.random() - 0.5) * 15;
    pos[p * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0x7fd8ff, size: 0.055, transparent: true, opacity: 0.75, sizeAttenuation: true
  }));
  scene.add(particles);

  /* ---- sizing ---- */
  function resize() {
    var w = canvas.clientWidth || canvas.parentElement.clientWidth;
    var h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    world.position.x = w < 880 ? 0 : 3.4;
    world.position.y = w < 880 ? 2.6 : 0;
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---- interaction + loop ---- */
  var mouseX = 0, mouseY = 0, easeX = 0, easeY = 0;
  var hero = document.getElementById('home');
  if (hero && window.matchMedia('(hover:hover)').matches) {
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      mouseX = (e.clientX - r.left) / r.width - 0.5;
      mouseY = (e.clientY - r.top) / r.height - 0.5;
    });
    hero.addEventListener('mouseleave', function () { mouseX = 0; mouseY = 0; });
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var visible = true;
  var rafId = null;
  var clock = new THREE.Clock();

  function frame() {
    var t = clock.getElapsedTime();
    helix.rotation.y = t * 0.35;
    rings.rotation.y = t * 0.12;
    rings.rotation.z = t * 0.05;
    particles.rotation.y = t * 0.02;
    var beat = Math.pow(Math.max(0, Math.sin(t * 2.6)), 3) * 0.16 + Math.max(0, Math.sin(t * 2.6 + 0.55)) * 0.05;
    core.scale.setScalar(1 + beat);
    core.rotation.y = t * 0.5;
    core.rotation.x = t * 0.22;
    easeX += (mouseX - easeX) * 0.045;
    easeY += (mouseY - easeY) * 0.045;
    world.rotation.y = easeX * 0.55;
    world.rotation.x = easeY * 0.35;
    camera.position.x = easeX * 1.1;
    camera.position.y = -easeY * 0.7;
    camera.lookAt(1.2, 0, 0);
    renderer.render(scene, camera);
  }
  function loop() {
    frame();
    rafId = window.requestAnimationFrame(loop);
  }
  function start() {
    if (rafId === null && !reduced) rafId = window.requestAnimationFrame(loop);
  }
  function stop() {
    if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; }
  }
  if (reduced) {
    frame(); // one static frame, no animation
  } else if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0.02 }).observe(hero);
    start();
  } else {
    start();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (visible) start();
  });
})();
