import './_lib.js';
MOTION.scene({ id: 's3',
  draw(t, lt, ctx) {
    const { X, at } = ctx, S = window.SK; S.bg(ctx, lt);
    ctx.text(X, 'أمثلة من المهارات', 540, 300, { family: 'Cairo', weight: 900, size: 78, color: '#f8fafc', alpha: at(lt, 0, .35, 'expoOut') });
    ctx.drawPath(X, [[330, 336], [750, 336]], at(lt, .15, .6, 'expoOut'), { width: 10, color: '#facc15' });
    const items = [['subtitles', 'ترجمة للفيديو وتثبيتها عليه', 0], ['video-shorts', 'مقاطع عمودية قصيرة من فيديو طويل', 2], ['thumbnail', 'صورة مصغّرة ليوتيوب بخط عربي', 4], ['youtube-seo', 'عنوان ووصف ووسوم من نص الفيديو', 6]];
    items.forEach((it, i) => {
      const w = ctx.wordTime('l3', it[2]), nx = i < 3 ? ctx.wordTime('l3', items[i + 1][2]).s : 1e9;
      const k = at(t, w.s - .12, w.s + .3, 'expoOut'); if (k <= 0) return;
      const on = t >= w.s - .12 && t < nx - .12, y = 400 + i * 278, dx = (1 - k) * (i % 2 ? -1 : 1) * 700;
      X.save(); X.translate(dx, 0); X.globalAlpha = Math.min(1, k * 1.4);
      X.translate(540, y + 115); X.scale(on ? 1.03 : .97, on ? 1.03 : .97); X.translate(-540, -(y + 115));
      S.card(X, 80, y, 920, 230, 34, '#111827', on ? '#facc15' : '#334155', on ? 6 : 3);
      X.fillStyle = on ? '#facc15' : '#1f2937'; X.beginPath(); X.arc(900, y + 115, 58, 0, 6.283); X.fill();
      const c = on ? '#111111' : '#facc15', cx = 900, cy = y + 115, d = at(t, w.s, w.s + .4, 'cubicOut');
      if (i === 0) { ctx.drawPath(X, [[cx - 28, cy - 8], [cx + 28, cy - 8]], d, { width: 8, color: c }); ctx.drawPath(X, [[cx - 18, cy + 14], [cx + 18, cy + 14]], d, { width: 8, color: c }); }
      if (i === 1) { X.strokeStyle = c; X.lineWidth = 7; X.beginPath(); X.roundRect(cx - 17, cy - 30, 34, 60, 8); X.stroke(); ctx.drawPath(X, [[cx - 5, cy - 9], [cx + 8, cy], [cx - 5, cy + 9]], d, { width: 6, color: c }); }
      if (i === 2) { X.strokeStyle = c; X.lineWidth = 7; X.beginPath(); X.roundRect(cx - 30, cy - 22, 60, 44, 8); X.stroke(); ctx.drawPath(X, [[cx - 22, cy + 12], [cx - 6, cy - 4], [cx + 6, cy + 6], [cx + 22, cy - 10]], d, { width: 6, color: c }); }
      if (i === 3) { ctx.drawPath(X, [[cx - 26, cy - 14], [cx + 26, cy - 14]], d, { width: 8, color: c }); ctx.drawPath(X, [[cx - 26, cy + 4], [cx + 12, cy + 4]], d, { width: 6, color: c }); ctx.drawPath(X, [[cx - 26, cy + 20], [cx, cy + 20]], d, { width: 6, color: c }); }
      ctx.text(X, it[0], 800, y + 98, { family: 'Inter', weight: 700, size: 62, color: '#facc15', align: 'right', dir: 'ltr' });
      ctx.text(X, it[1], 800, y + 174, { family: 'Cairo', weight: 700, size: 44, color: '#cbd5e1', align: 'right', maxWidth: 690 });
      X.restore();
    });
  } });
