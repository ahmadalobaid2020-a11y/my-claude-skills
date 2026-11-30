import './_lib.js';
MOTION.scene({ id: 's5',
  setup(ctx) { this.bits = ctx.particles2D({ count: 70, seed: 9, spawn: (i, r) => ({ x: 540 + r.gauss() * 220, y: 980, vx: r.gauss() * 420, vy: -r.range(200, 900), r: r.range(5, 13), color: r.pick(['#facc15', '#f8fafc', '#1e3a5f']), delay: .45 + r.range(0, .15), life: 1.3 }), gravity: 900, drag: .6 }); },
  draw(t, lt, ctx) {
    const { X, at } = ctx, S = window.SK; S.bg(ctx, lt);
    const k0 = at(lt, .0, .4, 'expoOut');
    ctx.text(X, 'مكتبة', 540, 560 + (1 - k0) * 70, { family: 'Cairo', weight: 900, size: 150, color: '#f8fafc', alpha: k0 });
    const k1 = at(lt, .15, .5, 'expoOut');
    X.save(); X.translate(540, 740); X.rotate(-.026); X.scale(.9 + .1 * k1, .9 + .1 * k1); X.globalAlpha = k1;
    S.card(X, -360, -110, 720, 176, 30, '#facc15');
    ctx.text(X, 'مهارات Claude', 0, 22, { family: 'Cairo', weight: 900, size: 108, color: '#111111' }); X.restore();
    this.bits.draw(X, lt);
    const k2 = at(lt, .4, .8, 'expoOut'), pulse = 1 + .025 * Math.sin(Math.max(0, lt - .8) * 5);
    X.save(); X.translate(540, 1060 + (1 - k2) * 120); X.scale(pulse, pulse); X.globalAlpha = k2;
    S.card(X, -440, -84, 880, 168, 32, '#facc15');
    ctx.text(X, 'افتح المستودع على GitHub', 0, 24, { family: 'Cairo', weight: 900, size: 66, color: '#111111', maxWidth: 800 }); X.restore();
    const w = ctx.wordTime('l8', 2), k3 = at(t, w.s - .1, w.s + .3, 'expoOut');
    ctx.text(X, 'انسخها لجهازك مرة وحدة', 540, 1290 + (1 - k3) * 40, { family: 'Cairo', weight: 700, size: 60, color: '#cbd5e1', alpha: k3 });
    ctx.text(X, 'github.com/ahmadalobaid2020-a11y/my-claude-skills', 540, 1400, { family: 'Inter', weight: 600, size: 32, color: '#94a3b8', dir: 'ltr', alpha: at(lt, 1.1, 1.5, 'cubicOut') });
  } });
