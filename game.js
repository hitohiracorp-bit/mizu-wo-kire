// チャイムが鳴るまで水を切れ — 川原の水切り
(() => {
  // アプリ版の広告と買い切り。ウェブには window.APP_STORE が無いので、どれも何もしない。
  const INAPP = () => !!window.APP_STORE;
  const adBreak = () => window.APP_STORE ? window.APP_STORE.next() : Promise.resolve(false);
  const adShop = () => { if (window.APP_STORE) window.APP_STORE.open(); };
  // アプリ版（Android）だけ：Google Play Games のランキング。ウェブには window.APP_GAMES が無い
  const RANKING = () => !!window.APP_GAMES;
  const showRanking = async b => {
    SFX.tap(); if (b) { b.disabled = true; b.textContent = 'ひらいています……'; }
    const ok = await window.APP_GAMES.show();
    if (b) { b.disabled = false; b.textContent = ok ? 'ランキングを見る' : 'Play Games にログインすると見られます'; }
  };

  // ---- 定数 ----
  const G = 9.8;
  const THROWS = 10;           // 16:30〜17:00、1投＝3分
  const BANK = 52;             // 向こう岸までの距離(m)
  const HAND = { x: -0.35, y: 1.25 };
  const T = { plane: .1, glideK: .4, floor: .15, v0: 3, vp: 10, q: .6, ideal: .65 }; // floor：これより弱く跳ねたら沈む
  const KEY = 'mizukiri_best';
  // 月へ行けるのは「せんべい石」だけ。最初の着水がこの角度の ±tol 度以内なら光る（運の要素はなし）
  const MOON = { stone: 'senbei', angle: 22.6, tol: .05, minPower: .75 };
  // せんべい石が足もとに出る確率。広告を見て「よく探す」と上がる（1回の勝負で ADS_MAX 回まで）
  const RATE = { base: .02, boost: .3 }, ADS_MAX = 3;
  const FAN_X = [-2.2, -4.3, -1.6, -2.8, -4.0, -1.25]; // 見物人の立つ場所（こちらの川原）

  const STONES = {
    flat:  { n: '平たい石',       ht: 'うすくて手になじむ', crit: 30, e: .88, k: .95, minV: 2.4, w: 2 },
    thin:  { n: 'まあまあ平たい石', ht: 'ふつうの石',       crit: 25, e: .84, k: .94, minV: 2.8, w: 3 },
    tri:   { n: '三角の石',       ht: 'くせがある',       crit: 28, e: .87, k: .94, minV: 2.6, w: 2, wob: 9 },
    round: { n: '丸い石',         ht: 'ころっとしている',   crit: 14, e: .62, k: .85, minV: 4,   w: 3 },
    big:   { n: 'でかい石',       ht: '両手で持つ',       crit: 5,  e: .3,  k: .5,  minV: 9,   w: 1, big: true },
    heart: { n: 'ハートの形の石',  ht: '……きれい',        crit: 27, e: .86, k: .94, minV: 2.6, w: 0, heart: true },
    senbei: { n: 'せんべいみたいな石', ht: 'うすい。向こうが透けそう', crit: 31, e: .9, k: .955, minV: 2.3, w: 0, legend: true },
    // ---- おもしろ石（たまに落ちている。それぞれ跳ね方にくせがある）----
    nihon:  { n: '日本列島の形の石', ht: '細長い。北海道がでかい', crit: 27, e: .86, k: .94, minV: 2.6, w: .5, wob: 12, col: '#7E8A6E',
              say: ['日本列島じゃからな。ゆれやすいんじゃ。地震大国じゃ。', '九州のあたりで水をはじいたな。'] },
    onigiri: { n: 'おにぎりみたいな石', ht: 'のりの所だけ黒い', crit: 22, e: .8, k: .92, minV: 2.8, w: .5, col: '#B7B2A6',
              say: ['のりの所で水をはじいたな。……いや、のりじゃない。石じゃ。', '腹がへってきた。チャイムが鳴ったら帰って飯じゃ。'] },
    ishi:   { n: '意志の強い石', ht: '石だけに、意志が強い', crit: 27, e: .85, k: .94, minV: 2.6, w: .5, nowind: true, col: '#5E5A54',
              say: ['さすが意志の強い石。風にも流されん。', '石だけに、意志が強い。……今の、わしが考えたことにしといてくれ。'] },
    sumaho: { n: 'スマホみたいな石', ht: 'うすくて四角い。圏外', crit: 29, e: .87, k: .95, minV: 2.5, w: .5, col: '#4C5560',
              say: ['スマホなら防水じゃ。……石じゃけどな。', '通知は来とらんかったか？ ……石じゃった。'] },
    sannen: { n: '石の上にも三年石', ht: 'がまん強い。三が好き', crit: 28, e: .9, k: .96, minV: 2.4, w: .4, maxSkips: 3, col: '#8E8578',
              say: ['石の上にも三年。……三段で満足しおった。', '三でやめるとは、がまん強いのか弱いのか。'] },
    suberanai: { n: 'すべらない石', ht: '話はおもしろいらしい', crit: 30, e: .85, k: .94, minV: 2.4, w: .3, nosuberi: true, col: '#9A7F6A',
              say: ['すべらない石じゃからな。水の上も、すべらんかった。', 'すべらんのは話だけにしてほしかった。'] },
    ichien: { n: '1円玉みたいな石', ht: 'かるい。風に弱い', crit: 32, e: .9, k: .95, minV: 2, w: .4, windx: 4, col: '#C4C6C8',
              say: ['かるい石は風に持っていかれる。1円を笑う者は、1円に泣く。', '風の日に投げるもんじゃない。1円玉と同じじゃ。'] },
  };
  // 精神統一しきって（9割以上）強く投げると、石によっては姿が変わる
  const FORM = { round: 'fire', big: 'fire', tri: 'fire', onigiri: 'fire', ishi: 'fire', flat: 'arrow', thin: 'arrow', nihon: 'arrow', sumaho: 'arrow' };
  const ZATSU = ['晩ごはん、なにかな', '宿題やったっけ', 'ゲンさんの鼻毛……', 'チャイムまだかな', 'かゆい', 'さっきのカモ……', 'おなかすいた', '明日、体育だ'];
  const FUNNY = ['nihon', 'onigiri', 'ishi', 'sumaho', 'sannen', 'suberanai', 'ichien'];

  const LINES = {
    form: {
      fire: ['石が……燃えとる！？', '火の玉じゃ！ 川で火の玉を投げるな！', '気合いで石が燃えた。わし、40年で初めて見た。'],
      arrow: ['矢になった！？', 'アローじゃ！ 弓もないのに！', '気合いが細く、まっすぐになっとる。'],
    },
    fireOut: '……消えた。ただの石にもどった。',
    open: 'おう、{n}か。わしはゲンさん。この川原で40年、水を切っとる。5時のチャイムが鳴るまで、付きおうてやる。',
    sink: ['ドボンじゃな。', '石が泣いとる。', '今のは「投げた」じゃなくて「落とした」じゃ。'],
    sinkHigh: ['角度がつきすぎじゃ。水面をなでるように、低く。', '上に投げてどうする。石は鳥じゃない。'],
    sinkWeak: ['力が足りん。もっと思いきり引け。', 'そっと置いてどうする。'],
    low: ['まあ、切れたな。', '3段までは誰でもいける。わしは犬がやるのを見たことがある。', '悪くない。良くもない。'],
    mid: ['おっ。', 'なかなか。わしの若いころの、半分くらいじゃ。', '今のはいい音がした。'],
    high: ['ほう……。', 'やるのう。わしの最高は{g}段じゃがな。', '向こうの釣り人がこっち見とるぞ。'],
    top: ['……。（ゲンさんが黙った）', 'わしの最高は{g}段……いや、もっとあった気がしてきた。', '{n}、弟子にしてやってもええ。', '{n}……おまえ、何者じゃ。'],
    bank: ['向こう岸じゃ！ 川を渡ったぞ！', '向こう岸の子どもが拾って、ポケットに入れた。', 'わしは見とらんかった。もう一回やってくれ。'],
    koi: ['鯉に食われた。', '鯉も腹がへっとるんじゃ。', '記録は「鯉」じゃな。'],
    hit: {
      duck: ['カモに当たった。カモは目を回しとる。……しばらくしたら起きて、怒って帰った。', '鳥を落とすのは水切りじゃない。「鳥落とし」じゃ。カモに謝っとけ。', '空のカモに当てるとは……。腕はええが、方向がちがう。'],
      plane: ['飛行機に当たった！？ ……みんなパラシュートで降りてきた。よかった。', 'あれは夕方の便じゃな。乗っとった人は全員無事じゃ。わしは何も見とらん。', '空港から電話が来る前に帰るぞ。……いや、チャイムまではおる。'],
      gulp: ['カモが石を飲んだ。……あいつ、今夜は胃が重いぞ。', '記録は「カモの腹の中」じゃ。測りようがない。', 'カモはな、小石を飲んで歯のかわりにするんじゃ。……それにしても大きすぎる。'],
      rocket: ['ロケットじゃと！？ ……宇宙飛行士が手をふりながら降りてきおった。', '打ち上げ中止じゃ。原因は「小学生の石」。新聞に載るぞ。', '月に行くはずのロケットを、石が止めた。……石のほうが月に行きたかったんかのう。'],
    },
    big: ['でかい石はな、「切る」もんじゃない。', 'しぶきがわしにかかったんじゃが。', 'ドッボーン、じゃな。気持ちはわかる。'],
    heartThrow: ['……それ、投げるか。', 'いい石じゃったのにのう。', '（ゲンさんが遠い目をしている）'],
    heartKeep: 'それでええ。そういう石は、投げるもんじゃない。',
    duck: 'カモがもぐってよけた。カモに謝っとけ。',
    lastOne: '{n}、次で最後じゃ。もうすぐチャイムが鳴る。',
    close: ['……今、せんべい石がちょっと光らんかったか？', '惜しい。せんべい石はな、{a}度あたりで入ると化けるんじゃ。……もっとぴったりに。', '昔、{a}度ちょっとで入ったせんべい石が、帰ってこんかった。'],
    senbei: 'そ、その石は……！ 何十年に一度の「せんべい石」じゃ。投げ方しだいで、とんでもないことになる。',
    senbeiLost: 'せんべい石が……。まあ、また何十年か待つか。',
    found: '川原をよく探した。',
    m8: 'お？', m12: 'お、おい、{n}……。', m16: 'わ、わしの帽子が！',
    awake: '石が……光っとる。', accel: '加速しとる！？ そんな水切りがあるか！',
    fan: '見物人がふえた：',
  };

  const RANKS = [
    [0, 'ドボン係', '石を川に返す係。それも大事な仕事。'],
    [15, '川原の見学者', 'まずは見て覚えるところから。'],
    [35, '週末の水切り人', '石を拾う目が、少しずつ育ってきた。'],
    [60, 'ゲンさんの弟子（自称）', 'ゲンさんはまだ認めていない。'],
    [100, '水切り名人', '川原の子どもたちが、まねをし始めた。'],
    [140, '川向こうの伝説', '明日から、この川原はあなたの名前で呼ばれる（かもしれない）。'],
    [185, '水面に住む人', '石のほうが、あなたの手をおぼえている。ゲンさんが帽子をとった。'],
  ];
  const MOON_RANK = [0, '月の水切り人', '人類ではじめて、水切りで月まで届いた。'];

  // ---- 小道具 ----
  const $app = document.getElementById('app');
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // 主人公の名前（タイトル画面で入れる。空なら「ソラ」）
  const NAME_KEY = 'mizukiri_name', NAME_MAX = 8;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cleanName = t => [...String(t).replace(/[\u0000-\u001f<>]/g, '').trim()].slice(0, NAME_MAX).join('');
  const heroName = () => cleanName(localStorage.getItem(NAME_KEY) || '') || 'ソラ';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const lerp = (a, b, t) => a + (b - a) * t;
  const best = () => +(localStorage.getItem(KEY) || 0);

  // ---- 音（WebAudio、ファイルなし）----
  let AC = null, OUT = null, muted = localStorage.getItem('mizukiri_mute') === '1', adHush = false;
  window.onAdSound = v => { adHush = v; };
  // 指がふれた瞬間に音の口をあける。スマホは「さわった直後」でないと音を出させてくれない。
  // iPhone はマナーモードだと WebAudio が無音になるので、再生用の音として扱ってもらう。
  function unlock() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
      if (!AC) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        AC = new A();
        const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
        OUT = AC.createGain(); OUT.gain.value = 3.2; OUT.connect(comp).connect(AC.destination);
        // 無音を1つ鳴らして、iOS の音の口を確実にあける
        const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0);
      }
      if (AC.state !== 'running') AC.resume();
    } catch (e) { /* 音が出なくても遊べる */ }
  }
  ['pointerdown', 'touchend', 'mousedown', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state !== 'running') AC.resume().catch(() => {}); });
  function tone(f, d = .1, type = 'sine', v = .08, when = 0, slide = 0) {
    if (muted || adHush) return;
    try {
      if (!AC) unlock();
      if (!AC) return;
      if (AC.state !== 'running') AC.resume().catch(() => {});
      const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(OUT); o.start(t); o.stop(t + d);
    } catch (e) { /* 音が出なくても遊べる */ }
  }
  const SFX = {
    tap: () => tone(660, .05, 'triangle', .05),
    grab: () => tone(330, .06, 'triangle', .07, 0, 1.3),
    pull: n => tone(300 + n * 70, .035, 'square', .03),
    mushin: () => { tone(1320, .5, 'sine', .05); tone(1980, .7, 'sine', .03, .08); },
    // ---- 激アツ用 ----
    kyuin: () => { tone(380, .38, 'sawtooth', .05, 0, 6); tone(760, .38, 'square', .025, .03, 5); },
    charge: () => { tone(140, .46, 'sawtooth', .06, 0, 7); tone(280, .46, 'square', .03, 0, 7); tone(70, .46, 'sine', .08, 0, 3); },
    release: () => { tone(90, .9, 'sawtooth', .09, 0, .35); tone(55, 1.1, 'sine', .1, 0, .5); tone(1800, .45, 'square', .035, 0, .25);
      [523, 659, 784, 1047].forEach((f, i) => tone(f, .55, 'square', .03, .03 + i * .015)); },
    tierUp: l => { tone(420 + l * 140, .1, 'square', .05); tone(630 + l * 210, .22, 'square', .045, .07); if (l >= 4) tone(1260 + l * 100, .4, 'triangle', .04, .16); },
    beat: () => { tone(72, .13, 'sine', .14); tone(60, .16, 'sine', .11, .17); },
    lamp: i => { tone(620 + i * 130, .16, 'square', .05); tone(1240 + i * 260, .1, 'triangle', .02, .02); },
    door: () => { tone(85, 1.1, 'sawtooth', .06, 0, .6); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .5, 'sine', .035, .7 + i * .07)); },
    fanfare: () => [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .6], [1047, .72], [1319, .84]].forEach(([f, w], i) => {
      tone(f, i === 6 ? 1.2 : .3, 'square', .045, w); tone(f / 2, i === 6 ? 1.2 : .3, 'triangle', .04, w); }),
    // 切ない旋律（このゲームのための、オリジナルの短いフレーズ）
    piano: () => {
      const N = m => 440 * Math.pow(2, (m - 69) / 12);
      [[69, 0], [76, .55], [72, 1.1], [71, 1.65], [72, 2.2], [74, 2.75], [76, 3.3], [77, 4.0], [76, 4.6], [72, 5.3], [71, 6.0], [69, 6.8]]
        .forEach(([m, w]) => { tone(N(m), 1.9, 'triangle', .06, w); tone(N(m) * 2, .9, 'sine', .012, w); });
      [[45, 0], [41, 2.2], [43, 4.0], [40, 5.3], [45, 6.8]].forEach(([m, w]) => { tone(N(m), 2.4, 'sine', .07, w); tone(N(m + 7), 2.0, 'triangle', .025, w + .2); });
    },
    fire: () => { tone(110, .6, 'sawtooth', .05, 0, 2.2); tone(220, .4, 'square', .03, .05, 1.8); },
    arrow: () => { tone(2400, .22, 'sine', .05, 0, .25); tone(1800, .1, 'triangle', .03, .04, .5); },
    jyu: () => { tone(3000, .25, 'sawtooth', .02, 0, .3); },
    zatsu: () => tone(300, .15, 'triangle', .04, 0, .6),
    swish: () => tone(900, .18, 'sine', .04, 0, .4),
    skip: n => tone(520 + Math.min(n, 20) * 35, .07, 'triangle', .07, 0, 1.4),
    sink: () => { tone(300, .25, 'sine', .08, 0, .3); tone(160, .3, 'sine', .06, .05, .5); },
    big: () => { tone(120, .5, 'sawtooth', .07, 0, .3); tone(80, .6, 'sine', .08, .05, .5); },
    bank: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .07, i * .1)),
    duck: () => { tone(420, .08, 'square', .04); tone(380, .1, 'square', .04, .1); },
    awake: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .3, 'sine', .05, i * .06)),
    gulp: () => { tone(260, .12, 'sine', .07, 0, .6); tone(180, .18, 'sine', .07, .14, .5); },
    burp: () => { tone(140, .22, 'sawtooth', .04, 0, .7); },
    hit: k => { tone(k === 'duck' ? 700 : 1200, .08, 'square', .06); tone(k === 'duck' ? 500 : 900, .25, 'triangle', .06, .06, .5); if (k !== 'duck') tone(200, .9, 'sawtooth', .04, .2, .3); },
    chime: () => [523, 587, 659, 784, 659, 587, 523, 392].forEach((f, i) => tone(f, .7, 'sine', .06, i * .45)),
  };
  // 激アツ演出のための状態：stopT＝一瞬止める秒数、beatH＝鼓動、skipFx＝長い演出をタップでとばす
  let stopT = 0, beatH = 0, skipFx = null;
  const startBeat = () => { if (!beatH) { SFX.beat(); beatH = setInterval(SFX.beat, 640); } };
  const stopBeat = () => { clearInterval(beatH); beatH = 0; };
  const TIER = [null, 'blue', 'green', 'red', 'gold', 'rainbow'];
  const tierOf = n => n >= 20 ? 5 : n >= 15 ? 4 : n >= 10 ? 3 : n >= 8 ? 2 : n >= 5 ? 1 : 0;

  // ---- 物理（描画なしでも回せる）----
  function launch(key, elevDeg, power, wind, focus = 0) {
    const st = STONES[key];
    const form = focus >= .9 && power >= .7 ? FORM[key] || null : null;
    const sp = (st.big ? 3 + 6 * power : T.v0 + T.vp * power) * (form === 'fire' ? 1.06 : 1);
    // 力みすぎ（9割をこえる）と手もとがぶれる。精神統一していると力んでもぶれにくい（ふだんの小さなぶれは消えない）
    // 意志の強い石はぶれない、風も効かない。矢はまっすぐ飛ぶ
    const jit = st.nowind ? 0 : form === 'arrow' ? .6 : 2 + Math.max(0, power - .88) * 90 * (1 - .8 * focus);
    wind = st.nowind || form === 'arrow' ? 0 : wind * (st.windx || 1);
    const a = rad(elevDeg + (Math.random() - .5) * jit);
    return {
      key, st, x: HAND.x, y: HAND.y, vx: sp * Math.cos(a), vy: sp * Math.sin(a), wind,
      skips: 0, done: false, result: '', spin: 0, t: 0, elev: elevDeg, power, focus, form, flame: form === 'fire' ? 1 : 0,
      koiAt: Math.random() < .06 ? 2 + Math.floor(Math.random() * 4) : 0,
      duck: null, ev: [], trail: [], tk: 0,
    };
  }
  const bankH = x => (x - BANK) * .35;
  function step(F, dt) {
    if (F.done) return;
    F.t += dt;
    F.vy -= G * dt;
    F.vx += (F.wind * .25 - .03 * F.vx) * dt;
    F.x += F.vx * dt; F.y += F.vy * dt; F.spin += dt * 30;
    if ((F.tk += dt) > .03) { F.tk = 0; F.trail.push([F.x, Math.max(F.y, 0)]); if (F.trail.length > 40) F.trail.shift(); }
    if (F.duck && !F.duck.dived && Math.abs(F.x - F.duck.x) < 1.4 && F.y < 1.2) {
      F.duck.dived = true; F.duck.dt = 0; F.ev.push({ k: 'duck' });
    }
    if (F.sky && F.vy <= 0 && F.y > 2) { F.done = true; F.result = 'hit'; F.ev.push({ k: 'hit' }); return; }
    if (F.awake && (F.skips >= 14 || F.x >= BANK - 3)) { F.done = true; F.result = 'legend'; F.ev.push({ k: 'legend' }); return; }
    if (F.x >= BANK && F.y <= bankH(F.x)) { F.done = true; F.result = 'bank'; F.y = bankH(F.x); F.ev.push({ k: 'bank' }); return; }
    if (F.y <= 0 && F.vy < 0 && F.x < BANK) {
      const th = deg(Math.atan2(-F.vy, F.vx));
      const crit = F.st.crit + (F.st.wob ? (Math.random() - .5) * F.st.wob * 2 : 0);
      if (F.st.nosuberi && F.q0 === undefined) { F.q0 = 1; F.th0 = th; sink(F, 'peta'); return; }
      if (F.vx > F.st.minV && th < crit) {
        // 入る角度が「ちょうどいい角度」（だいたい20度）に近いほど元気よく跳ねる
        // 最初の着水で決まる（2回目以降はその勢いのまま）
        if (F.q0 === undefined) {
          F.q0 = clamp(Math.abs(th - F.st.crit * T.ideal) / (F.st.crit * T.ideal), 0, 1); F.th0 = th;
          if (F.key === MOON.stone) {
            F.miss = Math.abs(th - MOON.angle);
            if (F.miss <= MOON.tol && F.power >= MOON.minPower) { F.awake = true; F.ev.push({ k: 'awake' }); }
          }
        }
        if (F.awake) {   // 光った石は勢いが落ちない
          F.skips++; F.vy = Math.max(.9, -F.vy * .78); F.vx = Math.min(F.vx * 1.03, 16); F.y = 0;
          F.ev.push({ k: 'skip', x: F.x, n: F.skips }); return;
        }
        const q = F.q0;
        let vy = -F.vy * F.st.e * (1 - T.q * q) * (.95 + Math.random() * .1);
        // 6段目からは、速さが残っているかぎり水面をすべるように小刻みにはねる（いい投げほど長く続く）
        let glide = false;
        if (F.skips >= 6) { const lift = T.plane * (F.vx - F.st.minV) * (1 - q); if (lift > vy) { vy = lift; glide = true; } }
        if (vy < T.floor) { sink(F, 'peta'); return; }
        F.skips++; F.vy = vy; F.vx *= glide ? 1 - (1 - F.st.k + .08 * q) * T.glideK : F.st.k - .08 * q; F.y = 0; // すべっている間は、速さが落ちにくい
        F.ev.push({ k: 'skip', x: F.x, n: F.skips });
        if (F.st.maxSkips && F.skips >= F.st.maxSkips) { sink(F, 'sannen'); return; }
        if (F.koiAt && F.skips === F.koiAt) { F.done = true; F.result = 'koi'; F.ev.push({ k: 'koi', x: F.x }); }
      } else sink(F, th >= crit ? 'steep' : 'slow');
    }
  }
  function sink(F, why) {
    F.done = true; F.result = F.st.big ? 'big' : 'sink'; F.why = why; F.y = 0;
    F.ev.push({ k: 'sink', x: F.x, big: !!F.st.big });
  }
  function simulate(key, elevDeg, power, wind = 0, focus = 0) {
    const F = launch(key, elevDeg, power, wind, focus); F.koiAt = 0;
    for (let i = 0; i < 6000 && !F.done; i++) step(F, 1 / 240);
    return { skips: F.skips, dist: +F.x.toFixed(1), result: F.result, th0: F.th0, q0: F.q0, miss: F.miss, why: F.why, vx: +F.vx.toFixed(2) };
  }

  // ---- ゲームの状態 ----
  let S = null;        // 1回の勝負
  let mode = 'title';  // title / pick / aim / fly / result / end
  let steam = [];
  let F = null, aim = null, cam = { x: -4.6 }, fx = [], ripples = [], hold = null, L = null;
  let pose = { me: 'idle', meT: 0, gen: 'sit', hat: null };
  let raf = 0, last = 0, cv = null, ctx = null, W = 0, H = 0, DPR = 1;

  function newGame() {
    S = {
      n: 0, total: 0, bestOne: 0, banks: 0, log: [],
      genBest: 23, heartAt: 3 + Math.floor(Math.random() * 5), heart: '', // '' / keep / thrown
      choices: [], cur: null, wind: 0, duck: null, fans: [], moon: false, ads: 0, senbei: 0,
    };
  }
  function weighted() {
    const keys = ['flat', 'thin', 'tri', 'round', 'big', ...FUNNY];
    let r = Math.random() * keys.reduce((s, k) => s + STONES[k].w, 0);
    for (const k of keys) { r -= STONES[k].w; if (r < 0) return k; }
    return 'thin';
  }
  function dealStones(boost) {
    let c = [weighted(), weighted(), weighted()];
    if (!c.some(k => k === 'flat' || k === 'thin' || k === 'tri')) c[0] = 'thin';
    if (S.n === S.heartAt && !S.heart) c[1] = 'heart';
    if (Math.random() < (boost ? RATE.boost : RATE.base)) c[2] = 'senbei';
    S.choices = c;
    if (c.includes('senbei')) { S.senbei++; S.reveal = true; } // 出たことは、予告演出のあとで知らせる
  }

  // ---- 画面：タイトル ----
  function title() {
    stop(); mode = 'title'; ART.warm();
    $app.innerHTML = `
      <div class="scroll center">
        <div class="hero-wrap"><svg class="hero" viewBox="0 0 520 200" aria-hidden="true">${heroSVG()}</svg>
          <img class="hero-gen" alt="" src="${ART.gen('smug').im.src}"><img class="hero-sora" alt="" src="${ART.sora('throw').im.src}"></div>
        <h1><small>川原で水切り</small>チャイムが鳴るまで<br>水を切れ</h1>
        <p class="lead">夕方4時半。小学5年生の<b id="hn">${esc(heroName())}</b>は、ランドセルを放り出して川原にいる。<br>となりには、この川原の主「ゲンさん」。チャイムが鳴るまで、あと30分。</p>
        <label class="namebox">主人公の名前<input id="nm" type="text" maxlength="${NAME_MAX}" autocomplete="off" enterkeyhint="done" placeholder="ソラ" value="${esc(cleanName(localStorage.getItem(NAME_KEY) || ''))}"><small>${NAME_MAX}文字まで</small></label>
        <div class="howto">
          <h2>遊び方</h2>
          <ol>
            <li>足もとの石を3つの中から1つ拾う</li>
            <li>画面を<b>左下へ引いて、はなす</b>（パチンコの要領）</li>
            <li>コツは「低く、速く」。投げられるのは10回</li>
            <li>引いたまま指を止めると<b>精神統一</b>がたまる。たまりきって強く投げると、石によっては……</li>
            <li>空に向かって投げると、たまに何かに当たる</li>
            <li>何十年に一度の「せんべい石」を、ある角度でぴったり水に入れると……何かが起きる、らしい</li>
          </ol>
        </div>
        <button class="btn main wide" id="go">川原へ行く</button>
        <div class="best">${best() ? `これまでの最高：合計 ${best().toLocaleString()} 段` : 'まだ記録はありません'}</div>
        <div class="row calmrow"><button class="btn sub" id="calmB">${HYPE.calm ? '演出：ひかえめ' : '演出：激アツ'}</button></div>
        <a class="plink" href="privacy.html" target="_blank" rel="noopener">プライバシーと広告について</a>
        ${INAPP() || RANKING() ? `<div class="row">${RANKING() ? '<button class="btn sub" id="rankB">ランキングを見る</button>' : ''}${INAPP() ? '<button class="btn sub" id="shop">広告を消す</button>' : ''}</div>` : ''}
      </div>`;
    document.getElementById('go').onclick = () => { SFX.tap(); newGame(); game(); };
    const nm = document.getElementById('nm');
    nm.oninput = () => { localStorage.setItem(NAME_KEY, cleanName(nm.value)); document.getElementById('hn').textContent = heroName(); };
    nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); };
    const shopB = document.getElementById('shop'); if (shopB) shopB.onclick = adShop;
    const rankB = document.getElementById('rankB'); if (rankB) rankB.onclick = () => showRanking(rankB);
    document.getElementById('calmB').onclick = e => { HYPE.calm = !HYPE.calm; e.currentTarget.textContent = HYPE.calm ? '演出：ひかえめ' : '演出：激アツ'; SFX.tap(); };
  }
  function heroSVG() {
    return `
      <defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B267"/><stop offset="1" stop-color="#FBE3B6"/></linearGradient>
      <linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B8FA8"/><stop offset="1" stop-color="#2E5E78"/></linearGradient></defs>
      <rect width="520" height="200" fill="url(#hs)"/>
      <circle cx="400" cy="100" r="30" fill="#FFE2A8"/>
      <path d="M0 118 Q120 92 240 112 T520 104 V130 H0Z" fill="#9C8C6E" opacity=".55"/>
      <rect y="124" width="520" height="76" fill="url(#hw)"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${150 + i * 55 + i * i * 4}" cy="${140 + i * 2}" rx="${16 - i * 1.5}" ry="${3.2 - i * .3}" fill="none" stroke="#DDEFF7" stroke-width="2" opacity="${.9 - i * .12}"/>`).join('')}
      <path d="M0 150 L120 140 L150 200 H0Z" fill="#B9A887"/>
      <path d="M58 148 l14 -6 l6 10 l-14 6z" fill="#C0392B" stroke="#2B2620" stroke-width="1.5"/>`;
  }

  // ---- 画面：ゲーム ----
  function game() {
    $app.innerHTML = `
      <div class="hud">
        <span class="chip"><b id="clock">16:30</b></span>
        <span class="chip"><b id="cnt">1</b>/${THROWS}投</span>
        <span class="chip"><b id="tot">0</b>段</span>
        <span class="sp"></span>
        <span class="chip" id="wind">風なし</span>
        <button class="icon" id="mute" aria-label="音">${muted ? '🔇' : '🔊'}</button>
      </div>
      <div class="stage">
        <canvas id="cv"></canvas>
        <div class="bubble" id="bub"><span class="gface" id="gface"></span><span class="txt"><span class="who">ゲンさん</span><span id="say"></span></span></div>
        <div class="count hide" id="lcount"></div>
        <div class="big hide" id="big"></div>
      </div>
      <div class="panel" id="panel"></div>`;
    cv = document.getElementById('cv'); ctx = cv.getContext('2d');
    HYPE.attach(document.querySelector('.stage'));
    document.getElementById('mute').onclick = e => {
      muted = !muted; localStorage.setItem('mizukiri_mute', muted ? '1' : '0'); e.currentTarget.textContent = muted ? '🔇' : '🔊';
    };
    resize(); window.onresize = resize;
    cv.onpointerdown = down; cv.onpointermove = move; cv.onpointerup = up; cv.onpointercancel = () => { hold = null; };
    say(LINES.open, 'smug');
    nextThrow();
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function resize() {
    if (!cv) return;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const r = cv.parentElement.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function stop() { stopBeat(); skipFx = null; cancelAnimationFrame(raf); raf = 0; window.onresize = null; cv = null; }
  function say(t, face = 'normal') {
    const el = document.getElementById('say'); if (!el) return;
    el.textContent = t.replace('{g}', S ? S.genBest : 23).replaceAll('{n}', heroName());
    document.getElementById('gface').innerHTML = ART.genFace(face);
    document.getElementById('bub').classList.remove('hide');
  }
  function bigText(t, ms = 900, cls = '') {
    const el = document.getElementById('big'); if (!el) return;
    el.textContent = t; el.className = 'big' + (cls ? ' ' + cls : '');
    clearTimeout(bigText.h); bigText.h = setTimeout(() => el.classList.add('hide'), ms);
  }
  function hud() {
    const m = 30 + S.n * 3;
    document.getElementById('clock').textContent = m >= 60 ? '17:00' : `16:${String(m).padStart(2, '0')}`;
    document.getElementById('cnt').textContent = Math.min(S.n + 1, THROWS);
    document.getElementById('tot').textContent = S.total;
    const w = S.wind;
    document.getElementById('wind').textContent = Math.abs(w) < .3 ? '風なし' : `${w > 0 ? '追い風' : '向かい風'}${Math.abs(w).toFixed(1)}`;
  }

  function nextThrow() {
    F = null; aim = null; fx = []; ripples = []; cam.x = -4.6;
    stopT = 0; stopBeat(); skipFx = null; HYPE.clear();
    pose = { me: 'idle', meT: 0, gen: 'sit', hat: null };
    S.wind = +((Math.random() - .5) * 4).toFixed(1);
    S.duck = Math.random() < .35 ? { x: 8 + Math.random() * 24, dived: false, dt: 0, bob: Math.random() * 6 } : null;
    dealStones(); hud();
    if (S.n === THROWS - 1) say(LINES.lastOne);
    showPick();
  }
  function stoneSVG(k) {
    const P = {
      flat: '<ellipse cx="45" cy="28" rx="34" ry="8" fill="#8E8A80"/><ellipse cx="40" cy="25" rx="22" ry="3" fill="#B5B1A6"/>',
      thin: '<ellipse cx="45" cy="27" rx="28" ry="11" fill="#8A847A"/><ellipse cx="40" cy="23" rx="16" ry="4" fill="#AEA89C"/>',
      tri: '<path d="M14 36 L46 10 L78 34 Q46 42 14 36Z" fill="#7D786E"/><path d="M30 28 L46 16 L56 24Z" fill="#A39E92"/>',
      round: '<circle cx="45" cy="24" r="17" fill="#7F7A70"/><circle cx="39" cy="18" r="6" fill="#A6A094"/>',
      big: '<path d="M8 40 Q6 12 40 6 Q80 4 84 32 Q84 44 46 44 Q12 46 8 40Z" fill="#6E6A62"/><ellipse cx="34" cy="18" rx="14" ry="5" fill="#918C82"/>',
      heart: '<path d="M45 40 C20 26 14 12 28 8 C36 6 42 11 45 16 C48 11 54 6 62 8 C76 12 70 26 45 40Z" fill="#C9A9A6"/><ellipse cx="34" cy="16" rx="6" ry="3" fill="#E6D2CF"/>',
      nihon: '<path d="M70 6 Q80 6 78 13 Q72 16 66 14 Q62 10 70 6Z M62 17 Q66 20 60 25 L50 30 Q44 33 40 32 L36 30 Q42 27 48 26 Q56 22 58 18Z M34 32 Q30 36 24 36 L20 34 Q26 31 32 31Z M18 37 Q14 42 10 41 Q8 37 14 36Z" fill="#7E8A6E"/><circle cx="12" cy="45" r="1.6" fill="#7E8A6E"/>',
      onigiri: '<path d="M45 6 Q52 6 66 30 Q72 42 45 42 Q18 42 24 30 Q38 6 45 6Z" fill="#E4E0D6"/><rect x="31" y="28" width="28" height="14" rx="2" fill="#2E3A30"/><circle cx="40" cy="18" r="1.2" fill="#fff"/><circle cx="48" cy="22" r="1.2" fill="#fff"/>',
      ishi: '<ellipse cx="45" cy="28" rx="30" ry="12" fill="#5E5A54"/><path d="M30 22 l8 3 M60 22 l-8 3" stroke="#F4EEDC" stroke-width="2.4" stroke-linecap="round"/><circle cx="37" cy="28" r="2" fill="#F4EEDC"/><circle cx="53" cy="28" r="2" fill="#F4EEDC"/><path d="M40 35 h10" stroke="#F4EEDC" stroke-width="2" stroke-linecap="round"/>',
      sumaho: '<rect x="20" y="12" width="50" height="28" rx="5" fill="#4C5560"/><rect x="24" y="15" width="42" height="22" rx="2" fill="#6F7B88"/><text x="45" y="30" font-size="7" text-anchor="middle" fill="#E8ECF0">圏外</text>',
      sannen: '<ellipse cx="45" cy="30" rx="34" ry="9" fill="#8E8578"/><text x="45" y="33" font-size="11" text-anchor="middle" fill="#F4EEDC" font-weight="700">三</text>',
      suberanai: '<ellipse cx="45" cy="28" rx="32" ry="11" fill="#9A7F6A"/><circle cx="36" cy="25" r="1.8" fill="#2B2620"/><circle cx="54" cy="25" r="1.8" fill="#2B2620"/><path d="M36 32 Q45 38 54 32" stroke="#2B2620" stroke-width="2" fill="none" stroke-linecap="round"/><text x="78" y="14" font-size="10" fill="#E0762F">!</text>',
      ichien: '<ellipse cx="45" cy="26" rx="20" ry="14" fill="#C4C6C8"/><ellipse cx="45" cy="26" rx="15" ry="10" fill="none" stroke="#9EA2A6" stroke-width="1.2"/><text x="45" y="30" font-size="10" text-anchor="middle" fill="#7E8286" font-weight="700">1</text>',
      senbei: '<ellipse cx="45" cy="26" rx="38" ry="5" fill="#A49C88"/><ellipse cx="45" cy="24.5" rx="36" ry="3.4" fill="#C8BFA8"/><ellipse cx="34" cy="23.5" rx="12" ry="1.2" fill="#F4EEDC"/><path d="M76 8 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#F2C14E"/>',
    };
    return `<svg viewBox="0 0 90 48" aria-hidden="true">${P[k]}</svg>`;
  }
  function showPick() {
    if (S.reveal) { S.reveal = false; yokoku(); return; }
    mode = 'pick';
    const p = document.getElementById('panel');
    const canAd = AD.on && S.ads < ADS_MAX && !S.choices.includes('senbei');
    p.innerHTML = `<p class="msg">足もとの石を、1つ拾う。</p>
      <div class="stones">${S.choices.map((k, i) => `
        <button class="stone ${k === 'heart' ? 'heart' : k === 'senbei' ? 'legend reveal' : STONES[k].say ? 'funny' : ''}" data-i="${i}">${stoneSVG(k)}<span class="nm">${STONES[k].n}</span><span class="ht">${STONES[k].ht}</span></button>`).join('')}
      </div>
      ${canAd ? `<div class="row adrow"><button class="btn sub" id="adB">広告を見て、川原をよく探す</button></div>
        <p class="adnote">せんべい石の出やすさ ${Math.round(RATE.base * 100)}% → ${Math.round(RATE.boost * 100)}%（あと${ADS_MAX - S.ads}回）</p>` : ''}`;
    p.querySelectorAll('.stone').forEach(b => b.onclick = () => { SFX.tap(); take(+b.dataset.i); });
    const ab = document.getElementById('adB');
    if (ab) ab.onclick = () => {
      SFX.tap(); ab.disabled = true; ab.textContent = '広告をさがしています……';
      AD.find(ok => {
        if (!ok) { ab.textContent = 'いまは広告がありません'; return; }
        AD.show().then(done => {
          if (mode !== 'pick') return;
          if (!done) { showPick(); bigText('最後まで見ると探せます', 1500); return; }
          S.ads++; dealStones(true);
          if (!S.choices.includes('senbei')) say(LINES.found + ' ……でも、せんべい石はなかった。', 'normal');
          showPick();
        });
      });
    };
  }
  function take(i) {
    S.cur = S.choices[i];
    const p = document.getElementById('panel');
    mode = 'aim';
    if (S.cur === 'heart') {
      p.innerHTML = `<p class="msg">ハートの形をした、すべすべの石。<br>……これ、投げますか？</p>
        <div class="row"><button class="btn main" id="keep">ポケットにしまう</button><button class="btn sub" id="thr">それでも投げる</button></div>`;
      mode = 'heart';
      document.getElementById('keep').onclick = () => {
        SFX.bank(); S.heart = 'keep'; say(LINES.heartKeep, 'happy');
        S.choices[i] = weighted(); showPick();
      };
      document.getElementById('thr').onclick = () => { SFX.tap(); mode = 'aim'; aimPanel(); };
      return;
    }
    aimPanel();
  }
  function aimPanel() {
    const first = S.n === 0;
    document.getElementById('panel').innerHTML = `
      <p class="msg"><b>${STONES[S.cur].n}</b>を持った。<br>${first ? '画面のどこかを押したまま<b>左下へ引いて、はなす</b>。<br>引く向きで角度、長さで力が決まる。<br>引いたまま止めると<b>精神統一</b>がたまる。' : '左下へ引いて、はなす。止まると精神統一。'}</p>
      <div class="row"><button class="btn sub" id="back">石を選びなおす</button></div>`;
    document.getElementById('back').onclick = () => { SFX.tap(); aim = null; showPick(); };
  }

  // ---- 入力（引いて、はなす）----
  function pt(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function down(e) {
    if (skipFx && (mode === 'yokoku' || mode === 'prelegend')) { skipFx(); return; }
    if (mode !== 'aim') return;
    cv.setPointerCapture(e.pointerId);
    hold = pt(e); aim = { elev: 0, power: 0, focus: 0, mv: 0, still: 0, zt: '', zu: 0, last: hold, step: 0, calm: false }; SFX.grab();
  }
  function move(e) {
    if (!hold || mode !== 'aim') return;
    const p = pt(e), dx = hold.x - p.x, dy = p.y - hold.y;
    const len = Math.hypot(dx, dy);
    aim.mv += Math.hypot(p.x - aim.last.x, p.y - aim.last.y); aim.last = p;
    aim.power = clamp(len / (Math.min(W, H) * .5), 0, 1);
    aim.elev = clamp(deg(Math.atan2(dy, Math.max(dx, 1))), -15, 80);
    const st = Math.floor(aim.power * 10); // 1割ごとにカチッ
    if (st !== aim.step) { if (st > aim.step) SFX.pull(st); aim.step = st; }
  }
  function up() {
    if (!hold || mode !== 'aim') return;
    hold = null;
    if (!aim || aim.power < .1) { aim = null; bigText('もっと引いて'); return; }
    throwIt();
  }
  function throwIt() {
    F = launch(S.cur, aim.elev, aim.power, S.wind, aim.focus || 0);
    F.duck = S.duck; F.sky = skyTarget(F);
    HYPE.frame(null); HYPE.motes(null);
    if (F.form) { // 火の玉・矢になった：一瞬止めて、ためて、一気に放つ
      const fire = F.form === 'fire', fF = F;
      stopT = .5; SFX.charge(); HYPE.dim(true, .5); HYPE.lines(520);
      setTimeout(() => {
        if (F !== fF) return;
        HYPE.dim(false); HYPE.flash('white', 450); HYPE.shake(14, 650); HYPE.lines(900);
        HYPE.kanji('激熱', fire ? 'fire' : 'rainbow', 1700);
        fire ? SFX.fire() : SFX.arrow(); SFX.release();
        bigText(fire ? '火の玉！' : 'アロー！', 1100); say(pick(LINES.form[F.form]), 'shock'); pose.gen = 'lean';
      }, 500);
    }
    aim = null; mode = 'fly'; SFX.swish();
    document.getElementById('panel').innerHTML = `<p class="msg">……</p>`;
    document.getElementById('bub').classList.add('hide');
  }

  // ---- 1投の結果 ----
  function finish() {
    const st = STONES[F.key];
    let pts = F.skips, tag = '', line;
    if (F.result === 'bank') { pts += 10; tag = '向こう岸 ＋10'; S.banks++; line = pick(LINES.bank); }
    else if (F.result === 'koi') { tag = '鯉'; line = pick(LINES.koi); }
    else if (F.result === 'hit') { const g = F.sky.gulp; tag = g ? 'カモが飲んだ' : { duck: 'カモに命中', plane: '飛行機に命中', rocket: 'ロケットに命中' }[F.sky.k]; line = pick(LINES.hit[g ? 'gulp' : F.sky.k]); }
    else if (F.result === 'big') { line = pick(LINES.big); }
    else if (F.skips === 0) {
      line = F.elev > 20 ? pick(LINES.sinkHigh) : F.power < .45 ? pick(LINES.sinkWeak) : pick(LINES.sink);
    } else line = F.skips <= 3 ? pick(LINES.low) : F.skips <= 8 ? pick(LINES.mid) : F.skips <= 14 ? pick(LINES.high) : pick(LINES.top);
    if (F.form && F.result !== 'legend') tag = (tag ? tag + '・' : '') + (F.form === 'fire' ? '火の玉' : 'アロー');
    if (st.heart) { S.heart = 'thrown'; line = pick(LINES.heartThrow); }
    if (st.say && F.result !== 'hit') line = pick(st.say) + (F.skips >= 9 ? ' ' + line : '');
    if (S.duck && S.duck.dived && F.result !== 'bank' && F.skips < 15) line = LINES.duck + ' ' + line;
    if (F.key === MOON.stone) line = (F.miss !== undefined && F.miss <= 1.5 ? pick(LINES.close).replaceAll('{a}', Math.floor(MOON.angle)) : LINES.senbeiLost) + ' ' + line;
    let face = F.result === 'hit' ? 'shock' : F.skips === 0 ? 'smug' : F.skips >= 15 || F.result === 'bank' ? 'shock' : F.skips >= 9 ? 'look' : 'normal';
    if (st.heart) face = 'cry';
    pose.me = F.skips >= 9 || F.result === 'bank' ? 'cheer' : F.skips === 0 ? 'shock' : 'idle';
    if (F.result === 'hit') { pose.me = 'shock'; pose.gen = 'stand'; }
    let fanTag = '';
    if ((F.skips >= 8 || F.result === 'bank') && S.fans.length < ART.FANS.length) {
      const f = ART.FANS[S.fans.length]; S.fans.push(f.id); fanTag = LINES.fan + f.n;
    }
    S.total += pts; S.bestOne = Math.max(S.bestOne, pts);
    S.log.push({ st: st.n, skips: F.skips, dist: Math.max(0, F.x), res: F.result, pts });
    say(line, face);
    if (pts >= S.genBest - 5) S.genBest = pts + 7; // ゲンさんの最高記録は、いつもあなたの少し上
    S.n++; hud();
    const lastT = S.n >= THROWS;
    mode = 'result';
    document.getElementById('panel').innerHTML = `
      <div class="res">
        <div class="n">${F.skips}段<small>${Math.max(0, F.x).toFixed(1)}m</small></div>
        ${F.th0 !== undefined ? `<div class="angle">水に入った角度 <b>${F.th0.toFixed(1)}°</b></div>` : ''}
        <div class="tag ${tag ? '' : 'none'}">${tag}</div>${fanTag ? `<div class="tag fan">${fanTag}</div>` : ''}
        <div><button class="btn main wide" id="nx">${lastT ? 'チャイムが鳴った' : '次の石を拾う'}</button></div>
      </div>`;
    document.getElementById('nx').onclick = () => { SFX.tap(); lastT ? end() : nextThrow(); };
    if (lastT) SFX.chime();
  }

  // ---- 結果画面 ----
  function end() {
    stop(); mode = 'end';
    let tot = S.total + (S.heart === 'keep' ? 6 : 0);
    const old = best(), nb = tot > old;
    if (nb) localStorage.setItem(KEY, tot);
    if (RANKING()) window.APP_GAMES.submit(tot); // Play Games にログインしていれば、ランキングに載る
    let rk = RANKS[0]; for (const r of RANKS) if (tot >= r[0]) rk = r;
    if (S.moon) rk = MOON_RANK;
    const heartLine = S.heart === 'keep' ? 'ポケットのハートの石を、帰り道ずっと指でなでていた。（＋6段ぶん）'
      : S.heart === 'thrown' ? 'ハートの石は、いまも川の底にある。' : '';
    $app.innerHTML = `
      <div class="scroll center">
        <p class="lead">${S.moon ? '17:00。チャイムが鳴った。月でも、たぶん鳴った。' : '17:00。チャイムが鳴った。'}</p>
        <div class="whose">${esc(heroName())} の今日の記録</div>
        ${S.moon ? `<svg class="moonpic" viewBox="0 0 200 120" aria-hidden="true"><rect width="200" height="120" rx="12" fill="#0E1430"/><circle cx="140" cy="48" r="30" fill="#FFF2C4"/><circle cx="130" cy="44" r="8" fill="#E3D3A0"/><circle cx="150" cy="58" r="5" fill="#E3D3A0"/><circle cx="152" cy="36" r="2.4" fill="#fff"/><rect y="92" width="200" height="28" fill="#263257"/></svg>` : ''}
        <div class="score">${tot.toLocaleString()}<small> 段</small></div>
        <div class="rank">${rk[1]}</div>
        <p class="lead">${rk[2]}</p>
        ${nb ? '<div class="tag" style="background:var(--good);color:#fff;border-radius:999px;padding:2px 12px">これまでの最高記録！</div>' : `<div class="best">これまでの最高：${(+old).toLocaleString()} 段</div>`}
        <div class="gen"><span class="gface">${ART.genFace(S.moon ? 'cry' : tot >= 90 ? 'look' : 'smug')}</span><div><b>ゲンさん</b>　${S.moon ? 'わしの最高は384,401段じゃ。……うそじゃ。今日のことは、一生だれかに話す。' : tot >= 90 ? 'また明日も来い。わしの最高は……まあ、ええ。' : tot >= 35 ? `${esc(heroName())}、明日も4時半にここにおる。` : '石はな、拾うところから始まっとるんじゃ。'}${heartLine ? `<br>${heartLine}` : ''}</div></div>
        <div class="log">${S.log.map((l, i) => `<div class="l"><span>${i + 1}投目　${l.st}</span><span>${l.res === 'legend' ? '月まで ' + l.skips.toLocaleString() + '段' : `${l.res === 'koi' ? '鯉 ' : l.res === 'bank' ? '向こう岸 ' : ''}${l.skips}段・${l.dist.toFixed(1)}m`}</span></div>`).join('')}</div>
        <div class="row">
          <button class="btn main" id="again">もう一度、川原へ</button>
          <button class="btn sub" id="top">タイトルへ</button>
        </div>
        ${RANKING() ? '<div class="row"><button class="btn sub" id="rankE">ランキングを見る</button></div>' : ''}
      </div>`;
    document.getElementById('again').onclick = async () => { SFX.tap(); await adBreak(); newGame(); game(); };
    document.getElementById('top').onclick = async () => { SFX.tap(); await adBreak(); title(); };
    const rankE = document.getElementById('rankE'); if (rankE) rankE.onclick = () => showRanking(rankE);
  }

  // ---- ループ ----
  function loop(now) {
    if (!cv) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (mode === 'legend') { legendTick(dt, now / 1000); raf = requestAnimationFrame(loop); return; }
    let pdt = dt; // 激アツの瞬間は、物理だけ一瞬止める
    if (stopT > 0) { stopT -= dt; pdt = 0; }
    if (F && !F.done) {
      const n = Math.ceil(pdt * 240);
      for (let i = 0; i < n; i++) step(F, pdt / n);
      for (const ev of F.ev.splice(0)) onEvent(ev);
      if (F.done) stopBeat();
      if (F.done && F.result === 'legend') preLegend();
      else if (F.done && F.result === 'hit') { // 空の演出は、絵が最後まで進んでから結果を出す（遅い端末でも途中で切らない）
        const fF = F, end = F.sky.gulp ? 4.1 : 4.0, t0 = performance.now();
        const wait = () => { if (mode !== 'fly' || F !== fF) return; if ((fF.sky.u || 0) >= end || performance.now() - t0 > 9000) finish(); else setTimeout(wait, 150); };
        setTimeout(wait, 1500);
      }
      else if (F.done) setTimeout(() => { if (mode === 'fly') finish(); }, F.result === 'bank' ? 1100 : 750);
    }
    if (aim && hold && mode === 'aim') focusTick(dt);
    if (S.duck && S.duck.dived) S.duck.dt += dt;
    if (F && F.sky && F.sky.hitT) F.sky.u = (F.sky.u || 0) + pdt;
    if (pose.hat) { const h = pose.hat; h.vy -= G * dt * .5; h.x += h.vx * dt; h.y += h.vy * dt; h.r += dt * 6; if (h.y < .3) { h.y = .3; h.vx = 0; h.vy = 0; h.r = 0; } }
    ripples = ripples.filter(r => (r.t += dt) < 2.4);
    steam = steam.filter(q => (q.t += dt) < 1.4);
    fx = fx.filter(p => { p.t += dt; p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.y > -0.1 && p.t < 2; });
    // カメラ
    const viewM = W / scale();
    const tx = F && (mode === 'fly' || mode === 'prelegend') ? clamp(F.x - viewM * .4, -4.6, BANK + 4 - viewM) : -4.6; // 結果が出たら川原へもどって、みんなの反応を見せる
    cam.x += (tx - cam.x) * Math.min(1, dt * (mode === 'fly' ? 5 : 2.5));
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }
  // 精神統一：押したまま指を止めているとたまる。動かすと乱れる。満タンが続くと雑念がわく
  function focusTick(dt) {
    const a = aim, m = a.mv; a.mv = 0;
    a.focus = clamp(a.focus + dt / 1.3 - m / (Math.min(W, H) * .22), 0, 1);
    if (a.zu > 0) a.zu -= dt;
    if (a.focus >= .99) a.still += dt; else a.still = Math.max(0, a.still - dt);
    if (a.focus >= .9 && !a.calm) { a.calm = true; SFX.mushin(); mushinFx(a); }
    else if (a.focus < .8 && a.calm) { a.calm = false; HYPE.frame(null); HYPE.motes(null); }
    if (a.still > 1.1 && Math.random() < dt / 1.6) { // 雑念
      a.focus -= .6; a.still = 0; a.zt = pick(ZATSU); a.zu = 1.3; SFX.zatsu();
    }
  }
  function onEvent(ev) {
    if (ev.k === 'skip') {
      ripples.push({ x: ev.x, t: 0 }); SFX.skip(ev.n);
      const tr = tierOf(ev.n);
      if (ev.n >= 5) bigText(`${ev.n}段`, 900, 't' + tr);
      if (F && tr > (F.tier || 0)) tierUp(tr);
      if (F && F.flame > 0) { // 火の玉は、はねるたびにジュッと小さくなる
        F.flame = Math.max(0, F.flame - .34); SFX.jyu(); for (let i = 0; i < 6; i++) steam.push({ x: ev.x + (Math.random() - .5) * .6, t: -i * .05, r: Math.random() });
        if (ev.n === 1 && ev.n < 5) bigText('ジュッ', 500);
        if (F.flame === 0) setTimeout(() => say(LINES.fireOut, 'look'), 200);
      }
      // 途中の見せ場：ゲンさんがだんだん立ち上がる
      if (ev.n === 8) { pose.gen = 'lean'; say(LINES.m8, 'look'); }
      if (ev.n === 12) { pose.gen = 'stand'; say(LINES.m12, 'look'); pose.me = 'cheer'; }
      if (ev.n === 16) { pose.gen = 'shock'; pose.hat = { x: -3.3, y: 1.6, vx: -1.2, vy: 3, r: 0 }; say(LINES.m16, 'shock'); }
      if (F && F.awake && ev.n === 6) { bigText('加速してる！？'); say(LINES.accel, 'shock'); pose.gen = 'stand'; }
    }
    if (ev.k === 'awake') { SFX.awake(); say(LINES.awake, 'shock'); pose.gen = 'lean'; }
    if (ev.k === 'sink') {
      ripples.push({ x: ev.x, t: 0, big: true });
      const n = ev.big ? 40 : 12, p = ev.big ? 5 : 2.5;
      for (let i = 0; i < n; i++) fx.push({ x: ev.x, y: 0, vx: (Math.random() - .5) * p, vy: Math.random() * p * 1.4, t: 0 });
      ev.big ? SFX.big() : SFX.sink();
      if (ev.big) bigText('ドッボーン');
      if (F && F.flame > 0) { SFX.jyu(); for (let i = 0; i < 12; i++) steam.push({ x: ev.x + (Math.random() - .5) * .9, t: -i * .04, r: Math.random() }); if (!ev.big) bigText('ジュワッ', 700); F.flame = 0; }
    }
    if (ev.k === 'bank') { SFX.bank(); bigText('向こう岸！'); }
    if (ev.k === 'koi') { SFX.sink(); bigText('鯉！'); ripples.push({ x: ev.x, t: 0, big: true }); }
    if (ev.k === 'duck') SFX.duck();
    if (ev.k === 'hit') {
      const k = F.sky.k; F.sky.hitT = F.t;
      if (F.sky.gulp) { SFX.gulp(); skyHype(F.sky); bigText('ゴクン', 1300); say('の、飲んだ……！？', 'shock'); pose.gen = 'stand'; return; }
      SFX.hit(k); skyHype(F.sky);
      bigText({ duck: 'ゴンッ', plane: 'カーン！', rocket: 'ガキーン！' }[k], 1300);
      say({ duck: 'あっ。', plane: 'お、おい……飛行機じゃぞ！？', rocket: 'ロ、ロケット！？' }[k], 'shock'); pose.gen = 'stand';
    }
  }

  // ---- 激アツ演出（場面ごと）----
  // 泣かせる系（舞う光・切ない旋律・回想）は、ときどきだけ混ぜる
  const MEMO = {
    senbei: ['わしも一度だけ、あの石を拾うたことがある。……40年前の、ちょうどこんな夕方じゃった。', '投げられんかったんじゃ。もったいのうてな。あの石は、まだ机の引き出しにある。'],
    moon: ['子どものころ、じいさんが言うとった。「22.6度で入れた石は、帰ってこん」……ほんまじゃったんか。', 'あの日わしは、角度を0.1度まちごうた。それから40年、毎日ここに来とる。'],
  };
  function mushinFx(a) {
    HYPE.frame('gold');
    if (a.cut) return; a.cut = true; // カットインは1投に1回
    SFX.kyuin(); HYPE.flash('gold', 320);
    if (Math.random() < .1) { // まれに、しずかな無心
      HYPE.motes('light'); HYPE.cutin({ face: ART.soraHead('focus'), text: '無心', sub: '……川の音しか、聞こえない', kind: 'gold', ms: 1700 });
    } else HYPE.cutin({ face: ART.soraHead('focus'), text: '無心', sub: pick(['いまなら、いける', '指先まで、しずか', '石と、ひとつになった']), kind: 'gold', ms: 1200 });
  }
  function tierUp(tr) {
    F.tier = tr; const k = TIER[tr];
    HYPE.frame(k); HYPE.flash(k, 260); HYPE.shake(2 + tr * 2, 300 + tr * 60); SFX.tierUp(tr);
    if (tr >= 3) startBeat();
    if (tr === 4) { HYPE.lines(800); HYPE.cutin({ face: ART.genFace('shock'), text: 'まさか', sub: 'ゲンさんが、立ち上がった', kind: 'red', ms: 1200 }); }
    if (tr === 5) { HYPE.confetti(80); HYPE.belt('激アツ', '20段 突破'); }
  }
  function skyHype(sk) {
    const fF = F; stopT = .32;
    setTimeout(() => {
      if (F !== fF) return;
      HYPE.flash('white', 420); HYPE.shake(16, 700); HYPE.lines(1000); SFX.release();
      HYPE.belt(sk.gulp ? 'ゴクン確定' : '確変突入', { duck: sk.gulp ? 'カモが、石を、飲んだ' : 'カモ 撃墜', plane: '飛行機 撃墜', rocket: 'ロケット 撃墜' }[sk.k], 1700, true); // 空の絵をかくさないよう、川の上に出す
      HYPE.confetti(sk.k === 'rocket' ? 110 : 70);
    }, 320);
  }
  // ⑤ せんべい石の予告：暗転 →「何かが来る」→（ときどき回想）→ 金の扉
  function yokoku() {
    mode = 'yokoku';
    document.getElementById('panel').innerHTML = `<p class="msg">……</p><p class="adnote">画面をタップでとばす</p>`;
    document.getElementById('bub').classList.add('hide');
    const sad = Math.random() < .5, T = [];
    const at = (ms, f) => T.push(setTimeout(() => { if (mode === 'yokoku') f(); }, ms));
    const done = () => {
      T.forEach(clearTimeout); skipFx = null; HYPE.clear();
      HYPE.flash('gold', 500); SFX.awake(); showPick(); say(LINES.senbei, 'shock');
    };
    skipFx = done;
    HYPE.dim(true, .78); tone(55, 2.2, 'sine', .07, 0, 1.2);
    if (sad) { HYPE.motes('light'); SFX.piano(); }
    at(900, () => HYPE.caption('……何かが、来る', 1900));
    let t = 2900;
    if (sad) { at(t, () => HYPE.memory({ face: ART.genFace('look'), who: 'ゲンさん', text: pick(MEMO.senbei), ms: 3400 })); t += 3500; }
    at(t, () => { HYPE.dim(false); SFX.door(); HYPE.shake(6, 500); HYPE.doors(); });
    at(t + 1500, done);
  }
  // ⑥ 月へ向かう直前：（ときどき雪と回想）→ ランプが1つずつ点く → 虹のフラッシュとファンファーレ
  function preLegend() {
    mode = 'prelegend'; stopBeat();
    document.getElementById('panel').innerHTML = `<p class="msg">……石が、光っている。</p><p class="adnote">画面をタップでとばす</p>`;
    const sad = Math.random() < .5, T = [];
    const at = (ms, f) => T.push(setTimeout(() => { if (mode === 'prelegend') f(); }, ms));
    const go = () => { T.forEach(clearTimeout); skipFx = null; HYPE.clear(); startLegend(); };
    skipFx = go;
    HYPE.dim(true, .55); HYPE.frame('rainbow');
    let t = 300;
    if (sad) { HYPE.motes('snow'); SFX.piano(); at(t, () => HYPE.memory({ face: ART.genFace('look'), who: 'ゲンさん', text: pick(MEMO.moon), ms: 3800 })); t += 3900; }
    at(t, () => HYPE.lamps(['伝', '説', 'の', '一', '投'], 380, i => { SFX.lamp(i); HYPE.shake(3 + i, 200); }, () => {
      HYPE.flash('rainbow', 800); HYPE.shake(20, 1000); HYPE.lines(1200); HYPE.confetti(130, 3000); SFX.fanfare();
      HYPE.belt('月まで、確定', '何十年に一度の一投');
    }));
    at(t + 380 * 6 + 1700, go);
  }

  // ---- 空に投げたとき：カモ・飛行機・ロケットに当たる ----
  // 高く投げると、いちばん高い所で空のものに当たることがある（当たるかどうかは投げた瞬間に決まる）
  function skyTarget(F) {
    if (F.vy <= 0) return null;
    const ta = F.vy / G, h = F.y + F.vy * F.vy / (2 * G);
    if (h < 2.6) return null;
    const e = F.elev, r = Math.random();
    let k = null;
    if (e >= 62 && F.power >= .8) k = r < .5 ? 'rocket' : r < .75 ? 'plane' : null;
    else if (e >= 45 && F.power >= .6) k = r < .45 ? 'plane' : r < .65 ? 'duck' : null;
    else if (e >= 25) k = r < .45 ? 'duck' : null;
    if (!k) return null;
    const gulp = k === 'duck' && Math.random() < .4; // カモに当たるうちの4割は、飲みこまれる
    const ax = F.x + F.vx * ta, spd = { duck: 2.2, plane: 5, rocket: 0 }[k];
    return { k, ta, ax, h, spd, hitT: 0, gulp };
  }
  function skyPos(sk, t, X, Y, wy) {
    // 当たる前：横から飛んでくる（ロケットは下から上がってくる）
    const sy = clamp(Y(sk.h), Math.min(150, wy * .3), wy * .45); // ふきだしの下に出す
    if (sk.k === 'rocket') return [X(sk.ax) + 6, sy + (sk.ta - t) * wy * .5];
    return [X(sk.ax + sk.spd * (sk.ta - t)), sy];
  }
  // 空のものの大きさ：広い画面ほど大きく（390pxで1倍、1400pxで2倍まで）
  let Z = 1;
  function chute(x, y, sw, label) {
    ctx.save(); ctx.translate(x, y); ctx.scale(Z, Z); ctx.rotate(Math.sin(sw) * .12);
    ctx.fillStyle = '#F2EEE4'; ctx.strokeStyle = '#D9653B'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -26, 16, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,50,40,.6)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-16, -26); ctx.lineTo(0, -6); ctx.moveTo(16, -26); ctx.lineTo(0, -6); ctx.moveTo(0, -26); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = '#F1C9A5'; ctx.beginPath(); ctx.arc(0, -4, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#3E6E9A'; ctx.fillRect(-3, -1, 6, 8);
    ctx.strokeStyle = '#3E6E9A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-7, -5); ctx.moveTo(3, 0); ctx.lineTo(7, -5); ctx.stroke();
    ctx.restore();
    if (label) { ctx.font = Math.round(11 * Z) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#2B2620'; ctx.fillText(label, x, y + 20 * Z); }
  }
  // o: { open: くちばしを開ける, belly: 0〜1 おなかのふくらみ, eye: 'dizzy'|'wide' }
  function drawDuck(x, y, rot, flap, dizzy, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(Z, Z); ctx.rotate(rot);
    const bl = o.belly || 0;
    ctx.fillStyle = '#8A6A4A'; ctx.beginPath(); ctx.ellipse(0, bl * 2, 13 + bl * 4, 7 + bl * 5, 0, 0, 7); ctx.fill();
    if (bl > 0) { // 飲んだ石の形が、おなかに浮いて見える
      ctx.fillStyle = 'rgba(125,120,110,.55)'; ctx.beginPath(); ctx.ellipse(1, 5 * bl, 6 * bl, 3 * bl, .2, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#2F6B4F'; ctx.beginPath(); ctx.arc(-12, -4, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#E3A33A';
    if (o.open) { // くちばしを大きく開ける
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-25, -11); ctx.lineTo(-17, -3.5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(-24, 3); ctx.lineTo(-17, -4.5); ctx.fill();
      ctx.fillStyle = '#B5523A'; ctx.beginPath(); ctx.moveTo(-17, -4.5); ctx.lineTo(-23, -8.5); ctx.lineTo(-22.5, 1.5); ctx.fill();
    } else { ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(-23, -2); ctx.lineTo(-17, -1); ctx.fill(); }
    ctx.fillStyle = '#6E5238'; ctx.beginPath(); ctx.ellipse(2, -2 - flap * 6 - bl * 2, 9, 3, -.3 - flap * .6, 0, 7); ctx.fill();
    if (dizzy || o.eye === 'dizzy') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(-13, -5, 2.2, 0, 5.5); ctx.stroke(); }
    else if (o.eye === 'wide') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-13, -5.5, 2.6, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-13.5, -5.5, 1, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-13, -5, 1.1, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function drawPlane(x, y, rot) {
    ctx.save(); ctx.translate(x, y); ctx.scale(Z, Z); ctx.rotate(rot);
    ctx.fillStyle = '#F4F4F2'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#C9CED4'; ctx.beginPath(); ctx.moveTo(-4, 1); ctx.lineTo(10, 16); ctx.lineTo(16, 16); ctx.lineTo(8, 1); ctx.fill();
    ctx.fillStyle = '#D9653B'; ctx.beginPath(); ctx.moveTo(22, -2); ctx.lineTo(32, -16); ctx.lineTo(36, -16); ctx.lineTo(33, -2); ctx.fill();
    ctx.fillStyle = '#6F8FB0'; for (let i = -24; i < 18; i += 6) ctx.fillRect(i, -2.5, 3, 2.5);
    ctx.restore();
  }
  function drawRocket(x, y, rot, fire) {
    ctx.save(); ctx.translate(x, y); ctx.scale(Z, Z); ctx.rotate(rot);
    if (fire) { ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.moveTo(-6, 22); ctx.lineTo(0, 34 + Math.random() * 8); ctx.lineTo(6, 22); ctx.fill(); }
    ctx.fillStyle = '#F4F4F2'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(9, -16, 8, 22); ctx.lineTo(-8, 22); ctx.quadraticCurveTo(-9, -16, 0, -30); ctx.fill();
    ctx.fillStyle = '#D9653B'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(6, -22, 6.5, -16); ctx.lineTo(-6.5, -16); ctx.quadraticCurveTo(-6, -22, 0, -30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(-15, 24); ctx.lineTo(-8, 22); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, 10); ctx.lineTo(15, 24); ctx.lineTo(8, 22); ctx.fill();
    ctx.fillStyle = '#6F8FB0'; ctx.beginPath(); ctx.arc(0, -6, 3.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawSky(X, Y, s, wy, time) {
    const sk = F && F.sky; if (!sk || mode === 'result' && !F) return;
    Z = clamp(W / 700, 1, 2);
    const t = F.t, [px, py] = skyPos(sk, sk.hitT || t, X, Y, wy), z = Z;
    if (!sk.hitT) { // 当たる前
      const near = sk.gulp && sk.ta - t < .45; // 飲みこむカモは、石が近づくと口を開ける
      if (sk.k === 'duck') for (let i = 0; i < 3; i++) drawDuck(px + i * 26 * z, py + (i % 2) * 10 * z, 0, Math.sin(time * 14 + i), false, i === 0 && near ? { open: 1, eye: 'wide' } : {});
      if (sk.k === 'plane') drawPlane(px, py, 0);
      if (sk.k === 'rocket') drawRocket(px, py, 0, true);
      if (Y(F.y) < 0) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▲', X(F.x), 16); }
      return;
    }
    const u = sk.u || 0; // 当たってからの時間
    if (sk.k === 'duck' && sk.gulp) { drawGulp(sk, px, py, u, wy, time); return; }
    // 当たった所の星
    if (u < .5) { ctx.fillStyle = 'rgba(255,240,170,' + (1 - u * 2) + ')'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = (i % 2 ? 10 : 26 + u * 30) * z; ctx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } ctx.fill(); }
    if (sk.k === 'duck') {
      // 仲間の2羽は逃げていく
      for (let i = 1; i < 3; i++) drawDuck(px + i * 26 * z - u * 120 * z, py + (i % 2) * 10 * z - u * 40 * z, 0, Math.sin(time * 22 + i), false);
      const fy = Math.min(py + 260 * u * u, wy + 2), rot = fy >= wy + 2 ? Math.PI : u * 9;
      drawDuck(px + u * 10, fy, rot, 0, true);
      for (let i = 0; i < 6; i++) { const fxx = px + Math.sin(i * 2 + u * 3) * (10 + i * 5) * z, fyy = py + u * (18 + i * 6) * z; ctx.fillStyle = 'rgba(240,232,220,.9)'; ctx.beginPath(); ctx.ellipse(fxx, fyy, 4 * z, 1.6 * z, Math.sin(u * 4 + i), 0, 7); ctx.fill(); }
      if (fy >= wy + 2) { ctx.fillStyle = '#fff'; ctx.font = Math.round(12 * z) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('@ @', px + u * 10, wy - 14 * z); }
      if (!sk.splash && fy >= wy + 2) { sk.splash = 1; ripples.push({ x: sk.ax, t: 0, big: true }); SFX.sink(); }
    }
    if (sk.k === 'plane') {
      const x = px - u * 70 * z, y = py + 30 * z * u * u, rot = -Math.min(.5, u * .2);
      for (let i = 0; i < 12; i++) { const v = u - i * .12; if (v < 0) break; ctx.fillStyle = `rgba(90,90,90,${.35 - i * .025})`; ctx.beginPath(); ctx.arc(px - v * 70 * z + 30 * z, py + (30 * v * v - 3) * z, (6 + i * 1.5) * z, 0, 7); ctx.fill(); }
      if (y < wy - 6) drawPlane(x, y, rot);
      for (let i = 0; i < 3; i++) if (u > .35 + i * .25) { const v = u - .35 - i * .25; chute(px + (20 + i * 28 + Math.sin(v * 2 + i) * 6) * z, py + (10 + v * 36) * z, time * 2 + i, i === 2 ? 'ぶじでーす' : ''); }
    }
    if (sk.k === 'rocket') {
      const x = px + u * 30 * z, y = Math.min(py + 200 * u * u, wy + 4), rot = u * 7;
      if (y < wy + 4) drawRocket(x, y, rot, false);
      else if (!sk.splash) { sk.splash = 1; ripples.push({ x: sk.ax + 1, t: 0, big: true }); for (let i = 0; i < 40; i++) fx.push({ x: sk.ax + 1, y: 0, vx: (Math.random() - .5) * 5, vy: Math.random() * 7, t: 0 }); SFX.big(); bigText('ドッボーン', 1000); }
      for (let i = 0; i < 2; i++) if (u > .3 + i * .3) { const v = u - .3 - i * .3; chute(px + (-30 + i * 50 + Math.sin(v * 2 + i) * 6) * z, py + v * 32 * z, time * 2 + i, i === 1 ? '（手をふる）' : ''); }
    }
  }
  // カモが石を飲みこむ：ゴクン → 重くてよろよろ降りる → 川に浮かぶ → ケプッと石を吐く
  function drawGulp(sk, px, py, u, wy, time) {
    const z = Z;
    // 仲間の2羽は、目を丸くして上へ逃げる
    for (let i = 1; i < 3; i++) drawDuck(px + (i * 30 + 14) * z + u * 25 * z, py + (i % 2) * 10 * z - u * 80 * z, 0, Math.sin(time * 14 + i), false, { eye: u > .4 && u < 1.6 ? 'wide' : '' });
    const land = 2.1, sy = wy - 4 * z; // 川に着くまでの時間と、浮かぶ高さ
    const belly = u < .25 ? u / .25 : u < 3.1 ? 1 : Math.max(0, 1 - (u - 3.1) * 4);
    let x, y, rot = 0, flap;
    if (u < .35) { // ゴクン：のどを通る間、一瞬止まる
      x = px; y = py + Math.sin(u * 40) * 2 * z; flap = 0;
    } else if (u < land) { // 重くて、羽ばたいても落ちていく
      const v = (u - .35) / (land - .35);
      x = px + v * 30 * z; y = py + (sy - py) * v * v * (1 + .15 * Math.sin(v * 12)) ; y = Math.min(y, sy);
      rot = Math.sin(u * 9) * .25; flap = Math.sin(time * 38);
      // 汗
      ctx.fillStyle = 'rgba(160,210,240,.9)'; for (let i = 0; i < 2; i++) { const d = (u * 3 + i * .5) % 1; ctx.beginPath(); ctx.ellipse(x + (8 + i * 6) * z, y - (10 - d * 8) * z, 1.6 * z, 2.4 * z, 0, 0, 7); ctx.fill(); }
    } else { // 川にぷかぷか
      x = px + 30 * z; y = sy + Math.sin(time * 3) * 1.5 * z; flap = 0;
      if (!sk.splash) { sk.splash = 1; ripples.push({ x: sk.ax + .3, t: 0, big: false }); SFX.sink(); }
    }
    drawDuck(x, y, rot, flap, false, { belly, eye: u < 1.2 ? 'wide' : '' });
    // ゴクンの動き線
    if (u < .5) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - u * 2) + ')'; ctx.lineWidth = 2 * z; for (let i = 0; i < 3; i++) { const a = -2.4 + i * .5; ctx.beginPath(); ctx.moveTo(x - 14 * z + Math.cos(a) * 12 * z, y - 6 * z + Math.sin(a) * 12 * z); ctx.lineTo(x - 14 * z + Math.cos(a) * 20 * z, y - 6 * z + Math.sin(a) * 20 * z); ctx.stroke(); } }
    // ケプッ：石を吐いて、石はぽちゃんと沈む
    if (u > 3.1) {
      if (!sk.burp) { sk.burp = 1; SFX.burp(); }
      const v = u - 3.1, bx = x - 22 * z - v * 40 * z, by = y - 10 * z - 40 * z * v + 90 * z * v * v;
      if (by < wy + 2) { ctx.fillStyle = (F && F.st && F.st.col) || '#7D786E'; ctx.beginPath(); ctx.ellipse(bx, by, 5 * z, 2.4 * z, v * 6, 0, 7); ctx.fill(); }
      else if (!sk.plop) { sk.plop = 1; ripples.push({ x: sk.ax + .3 - (22 + 40 * v) * z / Math.max(1, scale()), t: 0, big: false }); }
      ctx.globalAlpha = Math.min(1, v * 4) * Math.max(0, 1 - (v - .7) * 2); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(14 * z) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('ケプッ', x - 6 * z, y - 22 * z); ctx.globalAlpha = 1;
    }
  }

  // ---- 描画 ----
  function scale() { return Math.min(Math.max(W / 16, 58), H / 4.2); }
  function draw(time) {
    const s = scale(), wy = H * (H > W * 1.2 ? .58 : .64);
    const X = x => (x - cam.x) * s, Y = y => wy - y * s;
    const p = S ? clamp(S.n / THROWS, 0, 1) : 0;
    // 空（16:30→17:00で夕焼けへ）
    const sky = ctx.createLinearGradient(0, 0, 0, wy);
    sky.addColorStop(0, mix('#9CC9E3', '#7C6C9A', p)); sky.addColorStop(1, mix('#F6E3B8', '#F4A26B', p));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, wy);
    // 太陽
    ctx.fillStyle = mix('#FFF1C4', '#FFC27A', p);
    ctx.beginPath(); ctx.arc(W * .78, lerp(wy * .25, wy * .78, p), Math.max(18, s * .55), 0, 7); ctx.fill();
    // 遠くの山と町（ゆっくり動く）
    ctx.fillStyle = mix('#A9B79A', '#8E6F78', p);
    ctx.beginPath(); ctx.moveTo(0, wy);
    for (let i = 0; i <= 12; i++) { const x = i * W / 12; ctx.lineTo(x, wy - (18 + 14 * Math.sin(i * 1.7 + cam.x * .02)) * (s / 40)); }
    ctx.lineTo(W, wy); ctx.fill();
    // 水
    const wg = ctx.createLinearGradient(0, wy, 0, H);
    wg.addColorStop(0, mix('#6FA3BC', '#8B7C93', p * .7)); wg.addColorStop(1, mix('#2E5E78', '#38405E', p * .7));
    ctx.fillStyle = wg; ctx.fillRect(0, wy, W, H - wy);
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const yy = wy + 8 + i * (H - wy) / 9, off = ((time * 14 + i * 47 - cam.x * s * .6) % 80 + 80) % 80;
      ctx.beginPath(); for (let x = -off; x < W; x += 80) { ctx.moveTo(x, yy); ctx.lineTo(x + 26, yy); } ctx.stroke();
    }
    // 太陽の映りこみ
    ctx.fillStyle = 'rgba(255,220,160,.25)';
    for (let i = 0; i < 5; i++) ctx.fillRect(W * .78 - 30 + Math.sin(time * 2 + i) * 6, wy + 6 + i * 9, 60 - i * 8, 3);
    // 距離の目じるし
    ctx.font = `${Math.max(11, s * .28)}px sans-serif`; ctx.textAlign = 'center';
    for (let m = 10; m < BANK; m += 10) {
      const x = X(m); if (x < -20 || x > W + 20) continue;
      ctx.fillStyle = '#5A4A38'; ctx.fillRect(x - 2, Y(.6), 4, s * .75);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(`${m}m`, x, Y(.75));
    }
    // こちらの川原
    ctx.fillStyle = '#B9A887';
    ctx.beginPath(); ctx.moveTo(X(-20), Y(.3)); ctx.lineTo(X(-.2), Y(.3)); ctx.lineTo(X(.4), Y(-.3)); ctx.lineTo(X(.4), H); ctx.lineTo(X(-20), H); ctx.fill();
    ctx.fillStyle = '#9C8B6C';
    for (let i = 0; i < 26; i++) { const gx = -9 + (i * 37 % 89) / 10, gy = .25 - (i * 13 % 7) / 20; ctx.beginPath(); ctx.ellipse(X(gx), Y(gy), s * .09, s * .04, 0, 0, 7); ctx.fill(); }
    // 向こう岸
    ctx.fillStyle = '#A99A7A';
    ctx.beginPath(); ctx.moveTo(X(BANK), Y(0)); ctx.lineTo(X(BANK + 2), Y(.7)); ctx.lineTo(X(BANK + 30), Y(.8)); ctx.lineTo(X(BANK + 30), Y(-1)); ctx.lineTo(X(BANK), Y(-1)); ctx.fill();
    ctx.strokeStyle = '#6E8C4E'; ctx.lineWidth = Math.max(1.5, s * .03);
    for (let i = 0; i < 14; i++) { const rx = BANK + 2.5 + i * .55; ctx.beginPath(); ctx.moveTo(X(rx), Y(.75)); ctx.lineTo(X(rx + .15 * Math.sin(time + i)), Y(1.9 + (i % 3) * .3)); ctx.stroke(); }
    if (!S || !S.fans.includes('fisher')) spr(ART.fan('fisher', F && F.skips >= 10 ? 'cheer' : 'stand'), X(BANK + 4), Y(.78), s * 1.2);
    // カモ
    if (S && S.duck) duck(X(S.duck.x + Math.sin(time * .4 + S.duck.bob) * .3), wy, s, S.duck);
    // 波紋
    for (const r of ripples) {
      const a = 1 - r.t / 2.4, rw = (r.big ? .5 : .25) + r.t * (r.big ? 1.6 : 1);
      ctx.strokeStyle = `rgba(235,248,255,${a * .9})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(X(r.x), wy + 2, rw * s, rw * s * .16, 0, 0, 7); ctx.stroke();
    }
    // しぶき
    ctx.fillStyle = 'rgba(230,245,255,.9)';
    for (const q of fx) { ctx.beginPath(); ctx.arc(X(q.x), Y(q.y), Math.max(1.5, s * .05), 0, 7); ctx.fill(); }
    // 見物人（うしろの列）
    if (S) S.fans.forEach((id, i) => {
      const cheer = (F && F.skips >= 6) || pose.me === 'cheer';
      const h = id === 'pochi' ? .5 : ['fisher', 'police', 'baa'].includes(id) ? 1.25 : .95;
      spr(ART.fan(id, cheer ? 'cheer' : 'stand'), X(FAN_X[i]), Y(.42) - (cheer ? Math.abs(Math.sin(time * 8 + i)) * s * .08 : 0), s * h * .9);
    });
    // ゲンさんと自分
    spr(ART.gen(pose.gen), X(-3.4), Y(.3), s * 1.48);
    if (pose.hat) { const hs = ART.prop('hat'); if (hs.im.complete) { ctx.save(); ctx.translate(X(pose.hat.x), Y(pose.hat.y)); ctx.rotate(pose.hat.r); ctx.drawImage(hs.im, -s * .3, -s * .11, s * .6, s * .22); ctx.restore(); } }
    // ランドセル
    ctx.fillStyle = '#C0392B'; ctx.strokeStyle = '#2B2620'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(X(-2.05), Y(.62), s * .32, s * .32, 4) : ctx.rect(X(-2.05), Y(.62), s * .32, s * .32); ctx.fill(); ctx.stroke();
    const mp = F && F.t < .5 ? 'throw' : mode === 'aim' ? 'aim' : pose.me;
    const so = ART.sora(mp), sh = s * 1.4;
    spr(so, X(-.9), Y(.3), sh);
    const tip = so.hand ? [X(-.9) + (so.hand[0] - so.w / 2) * sh / so.h, Y(.3) - (so.h - so.hand[1]) * sh / so.h] : [X(HAND.x), Y(HAND.y)];
    // 石の通り道（うすく残す）
    if (F) { ctx.fillStyle = F.awake ? 'rgba(255,230,140,.9)' : 'rgba(255,255,255,.55)'; for (const q of F.trail) { ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), 1.6, 0, 7); ctx.fill(); } }
    // 石
    if (F && !(F.done && (F.result === 'sink' || F.result === 'big' || F.result === 'koi' || F.result === 'hit'))) {
      if (F.flame > 0) drawFire(X, Y, s, time);
      ctx.save(); ctx.translate(X(F.x), Y(Math.max(F.y, 0)));
      if (F.form === 'arrow') { drawArrow(Math.max(s * .13, 8), -Math.atan2(F.vy, F.vx)); ctx.restore(); }
      else {
      ctx.rotate(Math.sin(F.spin) * .15);
      if (F.awake) { const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); }
      ctx.fillStyle = F.st.heart ? '#C9A9A6' : F.st.col || '#7D786E';
      const big = F.st.big ? 2.2 : 1, round = F.key === 'round' ? 1.8 : 1;
      const rx = Math.max(s * .1, 7) * big;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, rx * .38 * round, 0, 0, 7); ctx.fill();
      ctx.restore();
      }
    } else if (mode === 'aim' || mode === 'pick' || mode === 'heart') {
      if (S && S.cur && mode === 'aim') { const rx = Math.max(s * .1, 7) * (STONES[S.cur].big ? 2.2 : 1); ctx.fillStyle = S.cur === 'heart' ? '#C9A9A6' : STONES[S.cur].col || '#7D786E'; ctx.beginPath(); ctx.ellipse(tip[0], tip[1], rx, rx * .4, 0, 0, 7); ctx.fill(); }
    }
    drawSky(X, Y, s, wy, time);
    for (const q of steam) { if (q.t < 0) continue; const k = q.t / 1.4; ctx.fillStyle = `rgba(255,255,255,${.7 * (1 - k)})`; ctx.beginPath(); ctx.arc(X(q.x) + Math.sin(q.t * 5 + q.r * 6) * 6, wy - 6 - q.t * 60, 5 + q.t * 14, 0, 7); ctx.fill(); }
    if (aim && mode === 'aim' && hold) drawFocus(aim, time);
    // 照準（引いている間）
    if (aim && mode === 'aim' && aim.power > 0) {
      const hx = X(HAND.x), hy = Y(HAND.y), L = 30 + aim.power * Math.min(W, H) * .35, a = rad(aim.elev);
      ctx.strokeStyle = mix('#2E6E8E', '#E0762F', aim.power); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + L * Math.cos(a), hy - L * Math.sin(a)); ctx.stroke();
      const ex = hx + L * Math.cos(a), ey = hy - L * Math.sin(a);
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 12 * Math.cos(a - .5), ey + 12 * Math.sin(a - .5)); ctx.moveTo(ex, ey); ctx.lineTo(ex - 12 * Math.cos(a + .5), ey + 12 * Math.sin(a + .5)); ctx.stroke();
      ctx.font = '700 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3;
      const tx = `角度 ${Math.round(aim.elev)}°  力 ${Math.round(aim.power * 100)}%`;
      ctx.strokeText(tx, 12, H - 14); ctx.fillText(tx, 12, H - 14);
    }
  }
  // 火の玉：石のうしろに炎の尾
  function drawFire(X, Y, s, time) {
    const fl = F.flame, n = F.trail.length, r0 = Math.max(s * .12, 8) * (.5 + fl * .7);
    for (let i = 0; i < Math.min(n, 12); i++) {
      const q = F.trail[n - 1 - i], k = i / 12;
      ctx.fillStyle = `rgba(${255},${Math.round(200 - k * 150)},${Math.round(60 - k * 60)},${(.75 - k * .6) * fl})`;
      ctx.beginPath(); ctx.arc(X(q[0]) + Math.sin(time * 30 + i) * 2, Y(q[1]) - Math.cos(time * 25 + i) * 2, r0 * (1 - k * .7), 0, 7); ctx.fill();
    }
    const g = ctx.createRadialGradient(X(F.x), Y(Math.max(F.y, 0)), 2, X(F.x), Y(Math.max(F.y, 0)), r0 * 1.8);
    g.addColorStop(0, `rgba(255,245,180,${.95 * fl})`); g.addColorStop(.5, `rgba(255,140,40,${.7 * fl})`); g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(F.x), Y(Math.max(F.y, 0)), r0 * 1.8, 0, 7); ctx.fill();
  }
  // 矢：飛ぶ向きにそろえて描く（先が石）
  function drawArrow(r, a) {
    ctx.rotate(a);
    const L = r * 4.2;
    ctx.strokeStyle = '#7A5A3A'; ctx.lineWidth = Math.max(2, r * .28); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = F.st.col || '#7D786E'; ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r * .3, -r * .75); ctx.lineTo(-r * .1, 0); ctx.lineTo(-r * .3, r * .75); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E9E2D2';
    for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-L + r * .2, 0); ctx.lineTo(-L - r * .5, sgn * r * .8); ctx.lineTo(-L + r * 1.2, sgn * r * .7); ctx.lineTo(-L + r * 1.4, 0); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; // 風を切る線
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-L - r * (1.2 + i * .6), (i - 1) * r * .7); ctx.lineTo(-L - r * (2.6 + i * .6), (i - 1) * r * .7); ctx.stroke(); }
  }
  // 精神統一メーター：引いている間、画面の左下に「力」と並べて出す。たまると周りが暗くなる
  function drawFocus(a, time) {
    const f = a.focus, full = f >= .9;
    if (f > .3) { // 周りが静かになる
      const g = ctx.createRadialGradient(W * .3, H * .5, Math.min(W, H) * .25, W * .3, H * .5, Math.max(W, H) * .8);
      g.addColorStop(0, 'rgba(20,16,40,0)'); g.addColorStop(1, `rgba(20,16,40,${(f - .3) * .5})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    const x0 = 12, bw = Math.min(150, W * .36), lw = 64, y1 = H - 60, y2 = H - 40, bh = 10;
    ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.45)';
    const bar = (y, v, label, col, glow) => {
      ctx.fillStyle = '#fff'; ctx.strokeText(label, x0, y + bh - 1); ctx.fillText(label, x0, y + bh - 1);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x0 + lw, y, bw, bh);
      if (glow) { ctx.shadowColor = '#FFE38A'; ctx.shadowBlur = 10 + Math.sin(time * 8) * 4; }
      ctx.fillStyle = col; ctx.fillRect(x0 + lw, y, bw * v, bh); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + lw + .5, y + .5, bw - 1, bh - 1); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.45)';
    };
    bar(y1, a.power, '力', mix('#2E6E8E', '#E0762F', a.power), false);
    bar(y2, f, '精神統一', full ? '#F2C14E' : '#8C7BC4', full);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x0 + lw + bw * .9, y2 - 2, 1.5, bh + 4); // 9割の目じるし
    if (full) { ctx.font = '700 13px sans-serif'; ctx.fillStyle = '#FFE38A'; ctx.strokeText('無心', x0 + lw + bw + 8, y2 + bh); ctx.fillText('無心', x0 + lw + bw + 8, y2 + bh); }
    if (a.zu > 0 && a.zt) { // 雑念
      ctx.globalAlpha = Math.min(1, a.zu * 2); ctx.font = '700 14px sans-serif'; ctx.fillStyle = '#fff';
      const tx = '雑念：' + a.zt; ctx.strokeText(tx, x0, y1 - 14); ctx.fillText(tx, x0, y1 - 14); ctx.globalAlpha = 1;
    }
  }
  function mix(a, b, t) {
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
  }
  function spr(o, x, y, h) {
    if (!o.im.complete) return;
    const w = o.w * h / o.h;
    ctx.drawImage(o.im, x - w / 2, y - h, w, h);
  }
  function duck(x, wy, s, d) {
    if (d.dived && d.dt > .15 && d.dt < 3) return; // もぐっている
    const sink = d.dived && d.dt <= .15 ? d.dt / .15 * s * .2 : 0;
    ctx.save(); ctx.translate(x, wy + sink);
    ctx.fillStyle = '#6B5338'; ctx.beginPath(); ctx.ellipse(0, -s * .08, s * .28, s * .12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2F6B4A'; ctx.beginPath(); ctx.arc(-s * .24, -s * .25, s * .09, 0, 7); ctx.fill();
    ctx.fillStyle = '#E6A63A'; ctx.beginPath(); ctx.moveTo(-s * .32, -s * .26); ctx.lineTo(-s * .42, -s * .23); ctx.lineTo(-s * .32, -s * .21); ctx.fill();
    ctx.restore();
  }

  // ---- 伝説の一投（月まで）----
  function startLegend() {
    mode = 'legend'; L = LEGEND.create(F.skips);
    SFX.bank();
    document.getElementById('panel').innerHTML = `<p class="msg">石が、止まらない。</p><div class="row"><button class="btn sub" id="skipL">とばす</button></div>`;
    document.getElementById('skipL').onclick = () => { SFX.tap(); finishLegend(); };
    document.getElementById('lcount').classList.remove('hide');
  }
  function legendTick(dt, time) {
    LEGEND.update(L, dt, W, H);
    for (const ev of L.ev.splice(0)) {
      if (ev.k === 'stage') {
        if (ev.s.label) bigText(ev.s.label, 1800);
        say(ev.s.line, ev.s.face);
        if (ev.s.k === 'night') { SFX.chime(); document.getElementById('clock').textContent = '17:00'; }
        if (ev.s.k === 'space') tone(196, 1.2, 'sine', .05, 0, 2);
      }
      if (ev.k === 'skip') tone(500 + Math.random() * 700, .05, 'triangle', .04, 0, 1.4);
      if (ev.k === 'land') { SFX.bank(); bigText('ぽすっ', 1400); const m = document.querySelector('#panel .msg'); if (m) m.textContent = '石が、止まった。月の上で。'; }
      if (ev.k === 'end') { finishLegend(); return; }
    }
    document.getElementById('lcount').textContent = `${L.c.toLocaleString()}段`;
    document.getElementById('tot').textContent = (S.total + L.c).toLocaleString();
    LEGEND.draw(ctx, W, H, L, time);
  }
  function finishLegend() {
    if (mode !== 'legend') return;
    mode = 'end';
    const pts = LEGEND.TOTAL;
    S.moon = true; S.total += pts; S.bestOne = pts;
    S.log.push({ st: STONES[F.key].n, skips: pts, dist: 384400000, res: 'legend', pts });
    S.n = THROWS;
    end();
  }

  // ---- 自動確認用 ----
  window.__IK = {
    sim: simulate, STONES, T, MOON, RATE,
    setChoices: c => { S.choices = c; showPick(); },
    throwSky: (elev, power, k) => { aim = { elev, power }; throwIt(); if (k && F.vy > 0) { const ta = F.vy / G; F.sky = { k, ta, ax: F.x + F.vx * ta, h: F.y + F.vy * F.vy / (2 * G), spd: { duck: 2.2, plane: 5, rocket: 0 }[k === 'gulp' ? 'duck' : k], hitT: 0, gulp: k === 'gulp' }; if (k === 'gulp') F.sky.k = 'duck'; } },
    state: () => ({ mode, S, F: F && { x: F.x, y: F.y, skips: F.skips, done: F.done, result: F.result, u: F.sky && F.sky.u } }),
    pickStone: i => take(i),
    throwAt: (elev, power, focus = 0) => { if (mode !== 'aim') return false; aim = { elev, power, focus }; throwIt(); return true; },
    holdAim: (elev, power) => { if (mode !== 'aim') return false; hold = { x: 0, y: 0 }; aim = { elev, power, focus: 0, mv: 0, still: 0, zt: '', zu: 0, last: hold }; return true; },
    release: () => up(),
    aimState: () => aim && { focus: aim.focus, zt: aim.zt },
    next: () => document.getElementById('nx') && document.getElementById('nx').click(),
    legend: () => L && { i: L.i, c: L.c, t: L.t },
    reveal: () => { S.reveal = true; showPick(); },
    trace: (key, e, p, focus = 1) => { const F = launch(key, e, p, 0, focus); F.koiAt = 0; const r = []; let n = 0;
      for (let i = 0; i < 6000 && !F.done; i++) { step(F, 1 / 240); if (F.skips !== n) { n = F.skips; r.push([n, +F.vx.toFixed(2), +F.vy.toFixed(3), +F.x.toFixed(1)]); } }
      return { r, why: F.why, q0: F.q0, th0: F.th0, vx: F.vx, vy: F.vy }; },
    preLegend: () => { if (!F) return; F.done = true; F.result = 'legend'; F.skips = Math.max(F.skips, 14); preLegend(); },
    tier: tr => { if (F) tierUp(tr); },
    mushin: () => mushinFx({}),
    skyHype: (k, gulp) => { if (F) skyHype({ k, gulp }); },
    jump: (i, u = .5) => { if (L) { L.i = i; L.st = LEGEND.STAGES[i].d * u; } },
    forceAwake: () => { if (F) { F.awake = true; F.q0 = 0; } },
    ff: () => { if (mode !== 'fly' || !F) return; while (!F.done) step(F, 1 / 240); for (const ev of F.ev.splice(0)) onEvent(ev); finish(); },
  };

  // Android の戻るボタン。遊んでいる途中なら、タイトルへ戻すだけ。
  window.appBack = () => { if (mode === 'title') return false; title(); return true; };

  title();
})();
