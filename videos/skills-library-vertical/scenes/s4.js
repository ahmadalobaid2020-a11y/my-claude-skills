import './_lib.js';
MOTION.scene({ id: 's4',
  draw(t, lt, ctx) {
    const { X, at } = ctx, S = window.SK; S.bg(ctx, lt);
    const l5 = ctx.lineSpan('l5'), l6 = ctx.lineSpan('l6'), l7 = ctx.lineSpan('l7');
    // header shrinks up once the steps start
    const kh = at(t, l5.s - .35, l5.s + .1, 'expoInOut'), w2 = ctx.wordTime('l4', 2);
    const hy = ctx.lerp(820, 300, kh), hs = ctx.lerp(1, .62, kh);
    X.save(); X.translate(540, hy); X.scale(hs, hs);
    ctx.text(X, 'تنسخها لجهازك', 0, -90, { family: 'Cairo', weight: 700, size: 92, color: '#cbd5e1', alpha: at(lt, .05, .4, 'expoOut') });
    const kb = at(t, w2.s - .1, w2.s + .3, 'expoOut');
    if (kb > 0) { X.save(); X.translate(0, 110); X.rotate(-.026); X.scale(.88 + .12 * kb, .88 + .12 * kb); X.globalAlpha = kb;
      S.card(X, -330, -140, 660, 200, 32, '#facc15');
      ctx.text(X, 'بخطوتين', 0, 14, { family: 'Cairo', weight: 900, size: 150, color: '#111111' }); X.restore(); }
    X.restore();
    const steps = [
      { s: l5.s, e: l5.e, n: '1', title: 'نزّل المستودع', code: ['git clone https://github.com/', 'ahmadalobaid2020-a11y/my-claude-skills.git'] },
      { s: l6.s, e: l6.e, n: '2', title: 'انسخ المهارات لمكان Claude', code: ['mkdir -p ~/.claude/skills && cp -r', 'my-claude-skills/skills/* ~/.claude/skills/'] },
      { s: l7.s, e: l7.e, n: '3', title: 'جرّب واكتب طلبك بالكلام', say: 'حط ترجمة عربي على هالفيديو' } ];
    steps.forEach((st, i) => {
      const k = at(t, st.s - .15, st.s + .3, 'expoOut'); if (k <= 0) return;
      const on = t >= st.s - .15 && (i === 2 || t < steps[i + 1].s - .15), y = 470 + i * 350;
      X.save(); X.globalAlpha = k; X.translate(0, (1 - k) * 140);
      S.card(X, 70, y, 940, 310, 34, '#111827', on ? '#facc15' : '#334155', on ? 6 : 3);
      X.fillStyle = '#facc15'; X.beginPath(); X.arc(920, y + 78, 44, 0, 6.283); X.fill();
      ctx.text(X, st.n, 920, y + 98, { family: 'Inter', weight: 900, size: 56, color: '#111111', dir: 'ltr' });
      ctx.text(X, st.title, 850, y + 96, { family: 'Cairo', weight: 900, size: 54, color: '#f8fafc', align: 'right', maxWidth: 740 });
      S.card(X, 100, y + 150, 880, 132, 20, '#05080f', '#334155', 2);
      if (st.code) {
        const d = st.e - st.s;
        S.code(ctx, st.code[0], 126, y + 204, 31, at(t, st.s + .1, st.s + .1 + d * .45, 'linear'));
        S.code(ctx, st.code[1], 126, y + 254, 31, at(t, st.s + .1 + d * .45, st.e + .1, 'linear'));
      } else {
        const R = ctx.text.layout(X, st.say, { family: 'Cairo', weight: 700, size: 46 });
        X.save(); X.translate(950 - R.width, 0);
        ctx.text.drawLayout(X, R, R.width / 2, y + 234, { color: '#facc15', perWord: j => ({ reveal: at(t, st.s + .5 + j * .28, st.s + .8 + j * .28, 'linear') }) });
        X.restore();
      }
      X.restore();
    });
  } });
