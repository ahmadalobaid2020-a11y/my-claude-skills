// shared helpers (page identity: navy radial background, yellow accent, Cairo)
window.SK = {
  bg(ctx, lt) {
    const X = ctx.X, g = X.createRadialGradient(324, -40, 60, 324, 200, 1900);
    g.addColorStop(0, '#1e3a5f'); g.addColorStop(.55, '#0b1220'); g.addColorStop(1, '#05080f');
    X.fillStyle = g; X.fillRect(0, 0, 1080, 1920);
    X.globalAlpha = .07; X.strokeStyle = '#94a3b8'; X.lineWidth = 2;
    const off = (lt * 26) % 90;
    for (let y = -90 + off; y < 1920; y += 90) { X.beginPath(); X.moveTo(0, y); X.lineTo(1080, y); X.stroke(); }
    for (let x = 45; x < 1080; x += 90) { X.beginPath(); X.moveTo(x, 0); X.lineTo(x, 1920); X.stroke(); }
    X.globalAlpha = 1;
  },
  card(X, x, y, w, h, r, fill, stroke, lw) {
    X.beginPath(); X.roundRect(x, y, w, h, r); if (fill) { X.fillStyle = fill; X.fill(); }
    if (stroke) { X.strokeStyle = stroke; X.lineWidth = lw || 3; X.stroke(); }
  },
  // LTR code revealed left to right, k 0..1
  code(ctx, str, x, y, size, k, color) {
    const X = ctx.X; X.save(); X.font = ctx.font('Inter', 600, size); const w = X.measureText(str).width;
    X.beginPath(); X.rect(x - 4, y - size * 1.2, (w + 8) * k, size * 1.7); X.clip();
    ctx.text(X, str, x, y, { family: 'Inter', weight: 600, size, color: color || '#facc15', align: 'left', dir: 'ltr' });
    X.restore();
    if (k > 0 && k < 1) { X.fillStyle = '#f8fafc'; X.fillRect(x + w * k + 4, y - size * .85, 5, size * 1.05); }
  }
};
