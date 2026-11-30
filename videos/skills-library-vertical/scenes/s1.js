import './_lib.js';
MOTION.scene({ id: 's1',
  draw(t, lt, ctx) {
    const { X, at } = ctx, S = window.SK; S.bg(ctx, lt);
    const wt = i => ctx.wordTime('l1', i);
    // headline: «الطلب بجملة»
    const L = ctx.text.layout(X, 'تعطيه الطلب بجملة', { family: 'Cairo', weight: 900, size: 96 });
    const map = [0, 2, 3];
    ctx.text.drawLayout(X, L, 540, 400, { color: '#f8fafc', perWord: i => {
      const w = wt(map[i]), k = at(t, w.s - .08, w.s + .22, 'expoOut');
      return { clipUp: 1, dy: (1 - k) * 110, alpha: k > 0 ? 1 : 0, color: i === 2 ? '#facc15' : '#f8fafc' }; } });
    // chat input with the page's own example request
    const kc = at(lt, .15, .6, 'expoOut');
    X.save(); X.translate(540, 660); X.scale(.94 + .06 * kc, .94 + .06 * kc); X.globalAlpha = kc; X.translate(-540, -660);
    S.card(X, 90, 570, 900, 180, 40, '#111827', '#334155', 4);
    X.fillStyle = '#facc15'; X.beginPath(); X.arc(180, 660, 46, 0, 6.283); X.fill();
    ctx.drawPath(X, [[180, 686], [180, 636]], 1, { width: 9, color: '#111827' });
    ctx.drawPath(X, [[158, 656], [180, 634], [202, 656]], 1, { width: 9, color: '#111827' });
    const R = ctx.text.layout(X, 'حط ترجمة عربي على هالفيديو', { family: 'Cairo', weight: 700, size: 50 });
    const a = wt(2).s - .1, b = wt(3).e + .15;
    X.save(); X.translate(940 - R.width, 0);
    ctx.text.drawLayout(X, R, R.width / 2, 676, { color: '#f8fafc', perWord: i => ({ reveal: at(t, a + (b - a) * i / 5, a + (b - a) * (i + 1) / 5, 'linear') }) });
    X.restore(); X.restore();
    // send pulse → instruction sheet
    const ks = at(t, wt(4).s - .1, wt(4).s + .45, 'expoOut');
    if (ks > 0) {
      ctx.drawPath(X, [[540, 770], [540, 905]], ks, { width: 8, color: '#facc15', tip: { r: 10, color: '#facc15' } });
      const y0 = 880 + (1 - ks) * 160;
      X.save(); X.globalAlpha = ks; X.translate(540, y0 + 250); X.rotate((1 - ks) * -.05); X.translate(-540, -(y0 + 250));
      S.card(X, 150, y0, 780, 520, 36, '#111827', '#334155', 4);
      S.card(X, 150, y0, 780, 96, 36, '#1f2937');
      ctx.text(X, 'SKILL.md', 190, y0 + 64, { family: 'Inter', weight: 700, size: 44, color: '#facc15', align: 'left', dir: 'ltr' });
      for (let i = 0; i < 4; i++) {
        const w = wt(Math.min(9, 5 + i)), k = at(t, w.s - .05, w.s + .35, 'expoOut'), yy = y0 + 170 + i * 88;
        const len = [560, 470, 600, 380][i];
        X.fillStyle = '#334155'; X.globalAlpha = ks * k; X.beginPath(); X.roundRect(870 - len * k - 80, yy - 14, len * k, 28, 14); X.fill();
        X.globalAlpha = ks;
        X.strokeStyle = '#facc15'; X.lineWidth = 5; X.beginPath(); X.roundRect(816, yy - 24, 48, 48, 12); X.stroke();
        ctx.drawPath(X, [[826, yy], [838, yy + 12], [856, yy - 12]], at(t, w.s + .2, w.s + .45, 'cubicOut'), { width: 7, color: '#facc15' });
      }
      X.restore();
      const w7 = wt(7), kl = at(t, w7.s - .05, w7.s + .3, 'expoOut');
      if (kl > 0) {
        X.save(); X.translate(540, 1440); X.rotate(-.026); X.scale(.9 + .1 * kl, .9 + .1 * kl); X.globalAlpha = kl;
        S.card(X, -330, -70, 660, 112, 22, '#facc15');
        ctx.text(X, 'تعليمات مكتوبة له', 0, 8, { family: 'Cairo', weight: 900, size: 68, color: '#111111' });
        X.restore();
      }
    }
  } });
