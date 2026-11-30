import './_lib.js';
MOTION.scene({ id: 's2',
  setup(ctx) {
    const { THREE } = ctx;
    this.st = ctx.stage3D({ fov: 34, camera: [0, 0, 16], env: 'room', tone: 'neutral', exposure: 1 });
    this.tiles = [];
    const r = ctx.rng('tiles');
    for (let i = 0; i < 15; i++) {
      const acc = i % 4 === 1;
      const m = new THREE.Mesh(new ctx.RoundedBoxGeometry(2.1, 2.1, .32, 5, .28),
        new THREE.MeshPhysicalMaterial({ color: acc ? '#facc15' : '#16213a', roughness: .42, clearcoat: .4, envMapIntensity: .35 }));
      m.userData = { x: (i % 3 - 1) * 2.55, y: (2 - Math.floor(i / 3)) * 2.55, d: r.range(0, .5), sx: r.range(-9, 9), sy: r.range(-12, 12), sp: r.range(-2, 2) };
      this.st.add(m); this.tiles.push(m);
    }
  },
  draw(t, lt, ctx) {
    const { X, at } = ctx, S = window.SK; S.bg(ctx, lt);
    for (const m of this.tiles) {
      const u = m.userData, k = at(lt, -.15 + u.d * .5, .65 + u.d * .5, 'expoOut');
      m.position.set(u.x + u.sx * (1 - k), u.y + u.sy * (1 - k), -6 * (1 - k));
      m.rotation.set((1 - k) * u.sp * 2, (1 - k) * u.sp * 3 + Math.sin(lt * 1.3 + u.x) * .1, 0);
    }
    this.st.orbit(-.35 + lt * .16, .16, 19 - 2.5 * at(lt, 0, 1.2, 'expoOut'), [0, .4, 0]);
    this.st.draw(X, { alpha: .9 });
    X.fillStyle = 'rgba(5,8,15,.55)'; X.fillRect(0, 620, 1080, 640);
    const w1 = ctx.wordTime('l2', 1), k1 = at(t, w1.s - .1, w1.s + .25, 'expoOut');
    X.save(); X.globalAlpha = k1;
    ctx.text(X, 'مكتبة', 540, 830 + (1 - k1) * 80, { family: 'Cairo', weight: 900, size: 200, color: '#f8fafc' }); X.restore();
    const w2 = ctx.wordTime('l2', 2), k2 = at(t, w2.s - .08, w2.s + .28, 'expoOut');
    if (k2 > 0) {
      X.save(); X.translate(540, 1070); X.rotate(-.026 - (1 - k2) * .12); X.scale(.9 + .1 * k2, .9 + .1 * k2); X.globalAlpha = k2;
      S.card(X, -430, -130, 860, 210, 34, '#facc15');
      ctx.text(X, 'مهارات Claude', 0, 28, { family: 'Cairo', weight: 900, size: 132, color: '#111111', maxWidth: 800 });
      X.restore();
    }
  } });
