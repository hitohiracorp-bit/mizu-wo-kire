// 伝説の一投：川 → 田んぼ → 町 → 海 → 雲 → 天の川 → 月
const LEGEND = (() => {
  const STAGES = [
    { k: 'bank',  d: 3.4, c1: 60,     hz: 4,  label: '向こう岸を、こえた',     face: 'shock', line: '……は？' },
    { k: 'paddy', d: 3.8, c1: 420,    hz: 6,  label: '田んぼを切っている',     face: 'look',  line: '待て待て待て。田んぼは切るとこじゃない。' },
    { k: 'town',  d: 3.8, c1: 2400,   hz: 8,  label: '町の水たまりを切っている', face: 'shock', line: 'あとで町内会に謝っとく。' },
    { k: 'sea',   d: 4.6, c1: 15000,  hz: 9,  label: '海に出た',             face: 'shock', line: '海じゃと！？' },
    { k: 'sky',   d: 3.8, c1: 64000,  hz: 7,  label: '雲を切っている',        face: 'cry',   line: 'わし、夢を見とるんか……。' },
    { k: 'space', d: 4.4, c1: 384000, hz: 11, label: '天の川を切っている',     face: 'smug',  line: '天の川も……まあ、川じゃな。' },
    { k: 'moon',  d: 6.0, c1: 384400, hz: 0,  label: '月に着いた',           face: 'happy', line: '月の「海」には、水はないんじゃがのう。' },
    { k: 'night', d: 6.5, c1: 384400, hz: 0,  label: '',                    face: 'smug',  line: '……今の、見たか。わしの最高は、384,401段じゃ。' },
  ];
  const TOTAL = 384400;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = u => u * u * (3 - 2 * u);
  // 星（毎回同じ並び）
  const STARS = Array.from({ length: 140 }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, ((i * 31) % 5) / 5]);

  function create(c0) {
    const L = { t: 0, i: 0, st: 0, c: c0, c0, sx: 0, phase: 0, trail: [], rip: [], y: 0, ev: [], done: false, landed: false, flash: 0, sy: 0 };
    STAGES.forEach((s, i) => { s.c0 = i ? STAGES[i - 1].c1 : c0; });
    L.ev.push({ k: 'stage', s: STAGES[0] });
    return L;
  }

  function update(L, dt, W, H) {
    if (L.done) return;
    L.t += dt; L.st += dt;
    let S = STAGES[L.i];
    if (L.st >= S.d) {
      L.st -= S.d; L.i++; L.flash = .35;
      if (L.i >= STAGES.length) { L.done = true; L.ev.push({ k: 'end' }); return; }
      S = STAGES[L.i]; L.trail = []; L.rip = [];
      L.ev.push({ k: 'stage', s: S });
    }
    L.flash = Math.max(0, L.flash - dt);
    const u = clamp(L.st / S.d, 0, 1);
    // 段数（だんだん速く数える）
    if (S.k !== 'night') L.c = Math.round(S.c0 * Math.pow(S.c1 / Math.max(1, S.c0), S.k === 'moon' ? Math.min(1, u * 3) : ease(u)));
    // 横に流れる速さ
    const sp = { bank: 360, paddy: 520, town: 700, sea: 900, sky: 800, space: 1300, moon: 300, night: 0 }[S.k] * (W / 700 + .3);
    L.sx += sp * dt;
    // 石の上下
    const gy = H * .68;
    if (S.hz) {
      const prev = Math.floor(L.phase);
      L.phase += S.hz * dt;
      const amp = Math.min(H * .18, 120) / (1 + S.hz * .12);
      L.y = gy - Math.abs(Math.sin(Math.PI * L.phase)) * amp - 4;
      // 海のさいご：クジラの潮で空へ
      if (S.k === 'sea' && u > .82) { const k = (u - .82) / .18; L.y = gy - k * k * H * 1.2; }
      if (Math.floor(L.phase) !== prev && !(S.k === 'sea' && u > .82)) { L.rip.push({ x: W * .4, t: 0 }); L.ev.push({ k: 'skip' }); }
    } else if (S.k === 'moon') {
      // ふわっと落ちて、臼にぽすっ
      const k = clamp(u / .45, 0, 1);
      L.y = -40 + (gy - 30 + 40) * (1 - (1 - k) * (1 - k));
      if (k >= 1 && !L.landed) { L.landed = true; L.ev.push({ k: 'land' }); }
    }
    for (const r of L.rip) { r.t += dt; r.x -= sp * dt; }
    L.rip = L.rip.filter(r => r.t < 1.4);
    if (S.k !== 'night') { L.trail.push([W * .4, L.y]); for (const p of L.trail) p[0] -= sp * dt; if (L.trail.length > 30) L.trail.shift(); }
  }

  // ---------- 描画 ----------
  function draw(ctx, W, H, L, time) {
    const S = STAGES[Math.min(L.i, STAGES.length - 1)], u = clamp(L.st / S.d, 0, 1), gy = H * .68;
    const sc = Math.min(W, H * 1.2) / 700;               // 絵の大きさ
    const spr = (o, x, y, h, flip) => {
      if (!o.im.complete) return;
      const w = o.w * h / o.h;
      ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
      ctx.drawImage(o.im, -w / 2, -h, w, h); ctx.restore();
    };
    const loopX = (base, gap) => ((base - L.sx) % gap + gap) % gap;
    const grad = (a, b, y0 = 0, y1 = gy) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    const stars = (a) => { ctx.fillStyle = `rgba(255,255,255,${a})`; for (const s of STARS) { ctx.globalAlpha = a * (.4 + s[2] * .6); ctx.fillRect(((s[0] * W - L.sx * .05) % W + W) % W, s[1] * H * .9, 1.6, 1.6); } ctx.globalAlpha = 1; };

    if (S.k === 'bank' || S.k === 'paddy') {
      ctx.fillStyle = grad('#7C6C9A', '#F4A26B'); ctx.fillRect(0, 0, W, gy);
      ctx.fillStyle = '#FFC27A'; ctx.beginPath(); ctx.arc(W * .8, gy * .72, 34 * sc + 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#8E6F78';
      ctx.beginPath(); ctx.moveTo(0, gy); for (let i = 0; i <= 10; i++) { const x = i * W / 10; ctx.lineTo(x, gy - 40 * sc - 30 * sc * Math.abs(Math.sin(i * 1.3 + L.sx * .001))); } ctx.lineTo(W, gy); ctx.fill();
    }
    if (S.k === 'bank') {
      ctx.fillStyle = '#7E9A4E'; ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = '#6C8842'; for (let i = 0; i < 30; i++) { const x = loopX(i * 53, W + 60) - 30; ctx.fillRect(x, gy + 10 + (i * 37 % 70), 18, 3); }
      // 見物の子どもたち（すれちがう）
      const kids = [['mina', 120], ['jhs', 340], ['pochi', 520], ['fisher', 760]];
      for (const [id, x0] of kids) { const x = W * .9 + x0 * sc * 1.6 - L.sx * .9; if (x > -60 && x < W + 60) spr(ART.fan(id, 'cheer'), x, gy + 4, (id === 'pochi' ? 40 : id === 'fisher' ? 110 : 82) * sc + 10); }
      ctx.strokeStyle = '#5E7A3A'; ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) { const x = loopX(i * 90, W + 100) - 50; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + 4, gy - 30 * sc - 14); ctx.stroke(); }
    }
    if (S.k === 'paddy') {
      ctx.fillStyle = '#8C7A5A'; ctx.fillRect(0, gy, W, H - gy);
      const gap = 220 * sc + 60;
      for (let i = -1; i < W / gap + 2; i++) {
        const x = loopX(i * gap, gap) + i * 0 - gap + (Math.floor(L.sx / gap) * 0);
        const xx = x + i * gap;
        ctx.fillStyle = grad('#F4B27B', '#9DB7C4', gy, H); ctx.fillRect(xx + 8, gy + 4, gap - 16, H - gy);
        ctx.strokeStyle = '#7FA34A'; ctx.lineWidth = 2;
        for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const px = xx + 20 + c * (gap - 40) / 5, py = gy + 16 + r * (H - gy) / 6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 3, py - 10); ctx.moveTo(px, py); ctx.lineTo(px + 3, py - 10); ctx.stroke(); }
      }
      const fx = W * 1.1 - (L.st * 520 * (W / 700 + .3)) * .55;
      spr(ART.prop('frog'), fx, gy + 2, 30 * sc + 8);
      const bx = W * 1.3 - L.st * 360 * (W / 700 + .3) * .6;
      spr(ART.fan('baa', 'cheer'), bx, gy + 2, 110 * sc + 20);
      if (bx < W && bx > 0) bubble(ctx, bx + 30, gy - 130 * sc - 30, 'あれまあ', sc);
      // かかし
      const kx = loopX(900, W + 400) - 100;
      ctx.strokeStyle = '#5A4A38'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(kx, gy); ctx.lineTo(kx, gy - 110 * sc - 30); ctx.moveTo(kx - 40 * sc - 10, gy - 80 * sc - 20); ctx.lineTo(kx + 40 * sc + 10, gy - 80 * sc - 20); ctx.stroke();
      ctx.fillStyle = '#F4F1E8'; ctx.beginPath(); ctx.arc(kx, gy - 120 * sc - 30, 16 * sc + 5, 0, 7); ctx.fill(); ctx.stroke();
    }
    if (S.k === 'town') {
      ctx.fillStyle = grad('#4B3F6B', '#E88A5A'); ctx.fillRect(0, 0, W, gy);
      const gap = 170 * sc + 50;
      for (let i = -1; i < W / gap + 2; i++) {
        const x = loopX(0, gap) + i * gap, idx = i + Math.ceil(L.sx / gap), h = (120 + (Math.abs(idx * 37) % 60)) * sc + 40;
        ctx.fillStyle = '#3C3346'; ctx.fillRect(x + 6, gy - h, gap - 22, h);
        ctx.fillStyle = '#6E4E4A'; ctx.beginPath(); ctx.moveTo(x - 4, gy - h); ctx.lineTo(x + gap / 2 - 8, gy - h - 34 * sc - 10); ctx.lineTo(x + gap - 12, gy - h); ctx.fill();
        ctx.fillStyle = '#FFD27A'; for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) ctx.fillRect(x + 22 + c * (gap - 70) / 1.4, gy - h + 18 + r * h / 2.4, 18 * sc + 6, 16 * sc + 6);
        // 電柱
        ctx.fillStyle = '#5A5048'; ctx.fillRect(x + gap - 14, gy - h - 70 * sc - 20, 6, h + 70 * sc + 20);
      }
      ctx.strokeStyle = 'rgba(40,30,40,.7)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, gy - 260 * sc - 50); ctx.quadraticCurveTo(W / 2, gy - 230 * sc - 40, W, gy - 260 * sc - 50); ctx.stroke();
      ctx.fillStyle = '#5A5A62'; ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = '#E8E4D8'; for (let i = 0; i < 12; i++) ctx.fillRect(loopX(i * 140, W + 140) - 70, gy + (H - gy) * .55, 60, 5);
      // ブロック塀のねこ
      const cx = W * 1.05 - L.st * 700 * (W / 700 + .3) * .35;
      ctx.fillStyle = '#9A9488'; ctx.fillRect(cx - 50, gy - 46 * sc - 16, 120, 46 * sc + 16);
      spr(ART.prop('cat'), cx, gy - 46 * sc - 16, 40 * sc + 12);
      if (cx < W && cx > 0 && u > .2) bubble(ctx, cx + 20, gy - 110 * sc - 30, 'ニャッ！？', sc);
    }
    if (S.k === 'sea') {
      ctx.fillStyle = grad('#6A4E7E', '#F7A35C'); ctx.fillRect(0, 0, W, gy);
      ctx.fillStyle = '#FFB35C'; ctx.beginPath(); ctx.arc(W * .72, gy, 60 * sc + 20, Math.PI, 0); ctx.fill();
      ctx.fillStyle = grad('#E98B5B', '#2E4A6E', gy, H); ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = 'rgba(255,210,140,.5)'; for (let i = 0; i < 8; i++) ctx.fillRect(W * .72 - 50 + Math.sin(time * 3 + i) * 10, gy + 6 + i * 10, 100 - i * 10, 3);
      // カモメ
      ctx.strokeStyle = '#3A3040'; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const x = loopX(i * 230 + 80, W + 200) - 100, y = gy * (.25 + (i % 3) * .12) + Math.sin(time * 4 + i) * 6; ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.quadraticCurveTo(x - 6, y - 8, x, y); ctx.quadraticCurveTo(x + 6, y - 8, x + 12, y); ctx.stroke(); }
      // 漁船（二度見）
      const bx = W * 1.2 - L.st * 380 * (W / 700 + .3);
      spr(ART.prop('boat'), bx, gy + 14 * sc + 6, 80 * sc + 24);
      if (bx > 0 && bx < W) bubble(ctx, bx - 10, gy - 90 * sc - 30, '！？', sc);
      // クジラが下から
      if (u > .62) {
        const k = clamp((u - .62) / .2, 0, 1), wx = W * .4;
        spr(ART.prop('whale'), wx - 20, gy + (1 - k) * 80 + 40 * sc, 90 * sc + 30);
        if (u > .8) { // 潮
          const k2 = clamp((u - .8) / .2, 0, 1);
          ctx.fillStyle = 'rgba(220,240,255,.85)';
          for (let i = 0; i < 14; i++) { const yy = gy - k2 * H * (i / 14); ctx.beginPath(); ctx.arc(W * .4 + Math.sin(i + time * 8) * 8, yy, 10 + i, 0, 7); ctx.fill(); }
        }
      }
    }
    if (S.k === 'sky') {
      ctx.fillStyle = grad('#1E1A3C', '#C46A6A', 0, H); ctx.fillRect(0, 0, W, H);
      stars(u * .6);
      // 飛行機
      const px = W * 1.2 - L.st * 520 * (W / 700 + .3);
      spr(ART.prop('plane'), px, gy * .45, 60 * sc + 20, true);
      if (px > 0 && px < W) bubble(ctx, px, gy * .45 - 70 * sc - 26, '（二度見）', sc);
      // 雲
      for (let i = 0; i < 8; i++) {
        const x = loopX(i * 210, W + 260) - 130, y = gy + 10 + (i % 2) * 20;
        ctx.fillStyle = i % 2 ? '#F2C6C2' : '#FBE3DE';
        for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(x + j * 34 * sc + j * 10, y - (j % 2) * 14, 30 * sc + 16, 0, 7); ctx.fill(); }
      }
    }
    if (S.k === 'space' || S.k === 'moon') {
      ctx.fillStyle = '#07081A'; ctx.fillRect(0, 0, W, H); stars(1);
    }
    if (S.k === 'space') {
      // 地球
      const R = Math.max(W, H) * 1.1, ex = W * .5, ey = H + R - (H - gy) * .7 - u * 30;
      const eg = ctx.createRadialGradient(ex, ey, R * .9, ex, ey, R * 1.04);
      eg.addColorStop(0, 'rgba(90,170,255,.0)'); eg.addColorStop(.85, 'rgba(120,190,255,.6)'); eg.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, R * 1.04, 0, 7); ctx.fill();
      ctx.fillStyle = '#2F6FB8'; ctx.beginPath(); ctx.arc(ex, ey, R, 0, 7); ctx.fill();
      ctx.fillStyle = '#5E9E4E'; ctx.beginPath(); ctx.ellipse(ex - W * .18, ey - R + (H - gy) * .45, W * .12, (H - gy) * .12, -.05, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(ex + W * .25, ey - R + (H - gy) * .6, W * .07, (H - gy) * .08, .1, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(((i * 271 - L.sx * .1) % W + W) % W, ey - R + (H - gy) * (.3 + (i % 3) * .2), W * .06, 5, 0, 0, 7); ctx.fill(); }
      // 天の川（ここを切る）
      const band = ctx.createLinearGradient(0, gy - 40, 0, gy + 30);
      band.addColorStop(0, 'rgba(200,190,255,0)'); band.addColorStop(.5, 'rgba(220,210,255,.45)'); band.addColorStop(1, 'rgba(200,190,255,0)');
      ctx.fillStyle = band; ctx.fillRect(0, gy - 40, W, 70);
      ctx.fillStyle = '#fff'; for (let i = 0; i < 90; i++) ctx.fillRect(loopX(i * 37, W + 40) - 20, gy - 24 + (i * 13 % 44), 1.4, 1.4);
      const sx = W * 1.1 - L.st * 300;
      spr(ART.prop('sat'), sx, gy * .58, 40 * sc + 16);
    }
    if (S.k === 'moon') {
      // 小さな地球と、大きな月面
      ctx.fillStyle = '#2F6FB8'; ctx.beginPath(); ctx.arc(W * .16, H * .18, 26 * sc + 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#5E9E4E'; ctx.beginPath(); ctx.ellipse(W * .16 - 6, H * .18 - 4, 10 * sc + 4, 6 * sc + 3, .4, 0, 7); ctx.fill();
      const rise = clamp(u / .3, 0, 1), top = H - (H - gy) * rise;
      ctx.fillStyle = '#B9B6AE'; ctx.beginPath(); ctx.ellipse(W / 2, top + W * 1.2, W * 1.4, W * 1.2, 0, Math.PI, 0); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      ctx.fillStyle = '#9C998F';
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(((i * 173) % W), top + 20 + (i * 47) % Math.max(20, H - top), 30 * sc + 8, 8 * sc + 3, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = `${Math.round(12 * sc + 8)}px sans-serif`; ctx.textAlign = 'left';
      if (rise >= 1) ctx.fillText('静かの海', 14, top + 30 * sc + 20);
      if (rise >= 1) {
        const ux = W * .4;
        spr(ART.prop('rabbit', !L.landed && Math.floor(time * 3) % 2 === 0), ux - 62 * sc - 30, gy + 6, 80 * sc + 24);
        spr(ART.prop('rabbit', !L.landed && Math.floor(time * 3 + 1) % 2 === 0), ux + 62 * sc + 30, gy + 6, 80 * sc + 24, true);
        spr(ART.prop('usu'), ux, gy + 4, 40 * sc + 14);
        if (L.landed) { bubble(ctx, ux - 62 * sc - 10, gy - 100 * sc - 30, '……石？', sc); bubble(ctx, ux + 62 * sc + 50, gy - 100 * sc - 30, '……石だね', sc); }
      }
    }
    if (S.k === 'night') {
      ctx.fillStyle = grad('#0E1430', '#2A3560'); ctx.fillRect(0, 0, W, gy);
      stars(.7);
      const mr = Math.min(W, H) * .13;
      ctx.fillStyle = 'rgba(255,240,190,.18)'; ctx.beginPath(); ctx.arc(W * .72, H * .22, mr * 1.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFF2C4'; ctx.beginPath(); ctx.arc(W * .72, H * .22, mr, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(200,180,130,.45)'; ctx.beginPath(); ctx.arc(W * .72 - mr * .3, H * .22 - mr * .1, mr * .3, 0, 7); ctx.arc(W * .72 + mr * .3, H * .22 + mr * .35, mr * .2, 0, 7); ctx.fill();
      // 月にきらり
      if (Math.floor(time * 2) % 2) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W * .72 + mr * .2, H * .22 - mr * .2, 3, 0, 7); ctx.fill(); }
      ctx.fillStyle = grad('#263257', '#141A33', gy, H); ctx.fillRect(0, gy, W, H - gy);
      ctx.fillStyle = 'rgba(255,240,190,.35)'; for (let i = 0; i < 6; i++) ctx.fillRect(W * .72 - 30 + Math.sin(time * 2 + i) * 6, gy + 8 + i * 9, 60 - i * 8, 3);
      ctx.fillStyle = '#3B3A44'; ctx.beginPath(); ctx.moveTo(0, gy - 10); ctx.lineTo(W * .52, gy - 10); ctx.lineTo(W * .6, gy + 14); ctx.lineTo(W * .6, H); ctx.lineTo(0, H); ctx.fill();
      ctx.fillStyle = '#4A4956'; for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse((i * 67) % (W * .5), gy + 4 + (i * 29) % (H - gy - 8), 6, 2.5, 0, 0, 7); ctx.fill(); }
      const h = Math.min(H * .3, 150 * sc + 40);
      spr(ART.gen('stand'), W * .14, gy - 8, h * 1.05);
      spr(ART.sora('look'), W * .34, gy - 8, h);
      const fans = ['mina', 'pochi', 'jhs'];
      fans.forEach((id, i) => spr(ART.fan(id, 'cheer'), W * (.42 + i * .05), gy - 8, (id === 'pochi' ? .3 : .6) * h));
    }

    // 波紋
    for (const r of L.rip) {
      const a = 1 - r.t / 1.4;
      ctx.strokeStyle = S.k === 'space' ? `rgba(230,220,255,${a})` : `rgba(235,248,255,${a})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, gy + 2, 10 + r.t * 60, 3 + r.t * 9, 0, 0, 7); ctx.stroke();
    }
    // 光る石
    if (S.k !== 'night' && !(S.k === 'moon' && L.landed)) {
      ctx.fillStyle = 'rgba(255,240,180,.55)';
      for (const p of L.trail) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, 7); ctx.fill(); }
      const x = W * .4, y = L.y, g = ctx.createRadialGradient(x, y, 2, x, y, 30);
      g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
      ctx.fillStyle = '#7D786E'; ctx.beginPath(); ctx.ellipse(x, y, 9, 3.6, Math.sin(time * 20) * .2, 0, 7); ctx.fill();
    }
    if (L.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${L.flash / .35})`; ctx.fillRect(0, 0, W, H); }
  }
  function bubble(ctx, x, y, t, sc) {
    ctx.font = `700 ${Math.round(12 * sc + 8)}px sans-serif`;
    const w = ctx.measureText(t).width + 16, h = 14 * sc + 16;
    ctx.fillStyle = '#FFFBF2'; ctx.strokeStyle = '#2B2620'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h, w, h, 8) : ctx.rect(x - w / 2, y - h, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B2620'; ctx.textAlign = 'center'; ctx.fillText(t, x, y - h / 2 + 5 * sc + 2);
  }
  return { STAGES, TOTAL, create, update, draw };
})();
