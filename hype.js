// 激アツ演出の部品：フラッシュ・揺れ・集中線・カットイン・虹の縦文字・帯・枠・紙吹雪・舞う光・暗転・扉・ランプ・回想
// ゲーム画面の .stage の上に、さわれない層を1枚かさねて描く。
// 「演出ひかえめ」のときは、点滅と揺れを止めて、文字とカットインだけにする。
const HYPE = (() => {
  const KEY = 'mizukiri_calm';
  const saved = localStorage.getItem(KEY);
  let calm = saved === null ? !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) : saved === '1';
  let stage = null, layer = null, frameEl = null, dimEl = null, motesEl = null;
  const add = (cls, html = '', ms = 0) => {
    const d = document.createElement('div'); d.className = 'hy ' + cls; d.innerHTML = html;
    if (ms) { d.style.setProperty('--ms', ms + 'ms'); setTimeout(() => d.remove(), ms); }
    if (layer) layer.append(d); return d;
  };
  const RAIN = ['#FF3B3B', '#FF9F1C', '#FFE53B', '#3BE36A', '#3BC8FF', '#7A5BFF', '#FF4FD8'];
  return {
    get calm() { return calm; },
    set calm(v) { calm = !!v; localStorage.setItem(KEY, calm ? '1' : '0'); },
    attach(st) {
      stage = st; layer = document.createElement('div'); layer.className = 'hylayer' + (calm ? ' calm' : ''); st.append(layer);
      frameEl = dimEl = motesEl = null;
    },
    // 画面ぜんたいが光る（white / gold / red / rainbow …）
    flash(kind = 'white', ms = 380) { add('flash ' + kind, '', ms); },
    shake(px = 8, ms = 420) {
      if (calm || !stage) return;
      stage.style.setProperty('--sh', px + 'px'); stage.style.setProperty('--shms', ms + 'ms');
      stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
      clearTimeout(this._sh); this._sh = setTimeout(() => stage && stage.classList.remove('shake'), ms);
    },
    // 集中線
    lines(ms = 900) { add('lines', '', ms); },
    // 横からすべりこむ帯に、顔と大きな文字
    cutin({ face = '', text, sub = '', kind = 'gold', ms = 1300 }) {
      add('cutin ' + kind, `<div class="band"><div class="face">${face}</div><div class="tx"><b>${text}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`, ms);
    },
    // ドン！と落ちてくる縦の大文字（激熱）
    kanji(text, kind = 'rainbow', ms = 1600) { add('kanji ' + kind, `<b>${text}</b>`, ms); },
    // 画面を横切る帯（確変突入）
    belt(text, sub = '', ms = 1700, low = false) { add('belt' + (low ? ' low' : ''), `<b>${text}</b>${sub ? `<small>${sub}</small>` : ''}`, ms); },
    // ふちが光りつづける。null で消す
    frame(kind) {
      if (!kind) { if (frameEl) frameEl.remove(); frameEl = null; return; }
      if (!frameEl || !frameEl.isConnected) frameEl = add('frame');
      frameEl.className = 'hy frame ' + kind;
    },
    confetti(n = 60, ms = 2600) {
      const box = add('confetti', '', ms + 600);
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        s.style.cssText = `left:${Math.random() * 100}%;background:${RAIN[i % RAIN.length]};--dx:${(Math.random() - .5) * 160}px;--r:${(Math.random() - .5) * 1080}deg;animation-delay:${Math.random() * 500}ms;animation-duration:${ms * (.6 + Math.random() * .4)}ms`;
        box.append(s);
      }
    },
    // ふわっと舞う光（light）や雪（snow）。null で消す
    motes(kind) {
      if (motesEl) { const m = motesEl; motesEl = null; m.classList.add('out'); setTimeout(() => m.remove(), 900); }
      if (!kind) return;
      motesEl = add('motes ' + kind);
      const n = calm ? 14 : 34;
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i'), z = 3 + Math.random() * (kind === 'snow' ? 7 : 9);
        s.style.cssText = `left:${Math.random() * 100}%;width:${z}px;height:${z}px;--dx:${(Math.random() - .5) * 90}px;animation-duration:${5 + Math.random() * 6}s;animation-delay:${-Math.random() * 10}s;opacity:${.5 + Math.random() * .5}`;
        motesEl.append(s);
      }
    },
    dim(on, a = .6) {
      if (!dimEl || !dimEl.isConnected) dimEl = add('dim');
      dimEl.style.setProperty('--a', a);
      requestAnimationFrame(() => dimEl && dimEl.classList.toggle('on', !!on));
    },
    caption(text, ms = 1800) { add('cap', `<span>${text}</span>`, ms); },
    // 金の扉がひらく。ひらき終わったら cb
    doors(cb) {
      const d = add('doors', '<i><span>何十年に</span></i><i><span>一度の石</span></i>');
      setTimeout(() => d.classList.add('open'), 700);
      setTimeout(() => { d.remove(); if (cb) cb(); }, 1700);
      return d;
    },
    // 文字のランプがひとつずつ点く。全部点いたら cb
    lamps(chars, step, onLamp, cb) {
      const d = add('lamps', chars.map(c => `<span>${c}</span>`).join(''));
      [...d.children].forEach((s, i) => setTimeout(() => { s.classList.add('on'); if (onLamp) onLamp(i); }, (i + 1) * step));
      setTimeout(() => { d.classList.add('all'); if (cb) cb(d); }, (chars.length + 1) * step);
      return d;
    },
    // セピアにぼけた回想カットイン
    memory({ face = '', who = '', text, ms = 3400 }) {
      add('mem', `<div class="card"><div class="face">${face}</div><div class="tx"><small>― 回想 ―</small><b>${who}</b><p>${text}</p></div></div>`, ms);
    },
    clear() {
      if (layer) layer.innerHTML = '';
      frameEl = dimEl = motesEl = null;
      if (stage) stage.classList.remove('shake');
    },
  };
})();
