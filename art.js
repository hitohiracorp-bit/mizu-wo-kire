// キャラクターと小物の絵（SVG）。canvas には Image にして描く
const ART = (() => {
  const OL = '#2B2620';            // 線の色
  const SK = '#F5CBA7', SK2 = '#E3AE88';   // ソラの肌（手前・奥）
  const GS = '#DDA57A', GS2 = '#C98F66';   // ゲンさんの肌
  const pts = a => a.map(p => p.join(',')).join(' ');
  // 線で描く手足（ふちどり→中身）
  const limb = (a, c, w) => `<polyline points="${pts(a)}" fill="none" stroke="${OL}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts(a)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const rot = (p, c, d) => { const r = d * Math.PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; };
  const svg = (w, h, body, vb) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb || `0 0 ${w} ${h}`}" width="${w}" height="${h}">${body}</svg>`;

  // ================= ソラ（小5・主人公） =================
  const SORA = {
    idle:  { lean: 0,   legs: [[[35, 98], [34, 116], [33, 132]], [[45, 98], [46, 116], [47, 132]]], back: [[33, 55], [28, 72], [29, 86]], front: [[48, 55], [53, 72], [52, 86]], face: 'smile' },
    aim:   { lean: -10, legs: [[[35, 98], [27, 115], [21, 132]], [[45, 98], [55, 114], [59, 132]]], back: [[44, 55], [58, 57], [68, 52]], front: [[40, 56], [24, 64], [8, 68]], face: 'focus' },
    throw: { lean: 14,  legs: [[[35, 98], [25, 116], [16, 131]], [[45, 98], [59, 112], [62, 132]]], back: [[35, 55], [25, 65], [17, 73]], front: [[46, 55], [62, 62], [77, 64]], face: 'yell' },
    cheer: { lean: 0,   legs: [[[35, 98], [31, 116], [29, 132]], [[45, 98], [49, 116], [51, 132]]], back: [[33, 54], [24, 36], [21, 18]], front: [[48, 54], [57, 36], [61, 18]], face: 'open' },
    shock: { lean: -7,  legs: [[[35, 98], [32, 116], [30, 132]], [[45, 98], [48, 116], [50, 132]]], back: [[33, 55], [24, 64], [26, 52]], front: [[48, 55], [60, 62], [60, 50]], face: 'shock' },
    look:  { lean: -16, legs: [[[35, 98], [34, 116], [33, 132]], [[45, 98], [46, 116], [47, 132]]], back: [[33, 55], [28, 70], [30, 84]], front: [[48, 55], [54, 44], [50, 34]], face: 'wow' },
  };
  function soraFace(f) {
    const blush = '<ellipse cx="55" cy="37" rx="3.2" ry="1.7" fill="#F08F86" opacity=".55"/>';
    const eyes = {
      smile: '<path d="M45 30 q2 -2 4 0 M52 30 q2 -2 4 0" stroke="#2B2620" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
      focus: '<ellipse cx="47" cy="31" rx="1.7" ry="2.3" fill="#2B2620"/><ellipse cx="54" cy="31" rx="1.7" ry="2.3" fill="#2B2620"/><path d="M44 26 l6 2 M52 28 l6 -2" stroke="#2B2620" stroke-width="1.8" stroke-linecap="round"/>',
      yell: '<path d="M45 31 l4 -1 M52 30 l4 1" stroke="#2B2620" stroke-width="2" stroke-linecap="round"/><path d="M44 26 l6 2 M52 28 l6 -2" stroke="#2B2620" stroke-width="1.8" stroke-linecap="round"/>',
      open: '<path d="M45 31 q2 -3 4 0 M52 31 q2 -3 4 0" stroke="#2B2620" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
      shock: '<circle cx="47" cy="30" r="2.6" fill="#fff" stroke="#2B2620" stroke-width="1.2"/><circle cx="54" cy="30" r="2.6" fill="#fff" stroke="#2B2620" stroke-width="1.2"/><circle cx="47.5" cy="30" r="1" fill="#2B2620"/><circle cx="54.5" cy="30" r="1" fill="#2B2620"/>',
      wow: '<ellipse cx="47" cy="29" rx="1.9" ry="2.6" fill="#2B2620"/><ellipse cx="54" cy="29" rx="1.9" ry="2.6" fill="#2B2620"/><circle cx="47.6" cy="28" r=".7" fill="#fff"/><circle cx="54.6" cy="28" r=".7" fill="#fff"/>',
    }[f];
    const mouth = {
      smile: '<path d="M48 37 q3 3 6 0" stroke="#2B2620" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
      focus: '<path d="M48 38 h5" stroke="#2B2620" stroke-width="1.6" stroke-linecap="round"/>',
      yell: '<path d="M47 36 h8 q-1 6 -4 6 q-3 0 -4 -6z" fill="#8A2E28" stroke="#2B2620" stroke-width="1.2"/>',
      open: '<path d="M47 36 h8 q-1 6 -4 6 q-3 0 -4 -6z" fill="#8A2E28" stroke="#2B2620" stroke-width="1.2"/>',
      shock: '<ellipse cx="51" cy="39" rx="2.2" ry="3" fill="#8A2E28" stroke="#2B2620" stroke-width="1.2"/>',
      wow: '<ellipse cx="51" cy="38.5" rx="1.8" ry="2.3" fill="#8A2E28" stroke="#2B2620" stroke-width="1.1"/>',
    }[f];
    return eyes + mouth + blush;
  }
  function sora(pose) {
    const P = SORA[pose] || SORA.idle, C = [40, 92];
    const legs = P.legs.map((l, i) => {
      const end = l[2], c = i ? SK : SK2;
      return limb(l, c, 8) +
        `<rect x="${end[0] - 4.5}" y="${end[1] - 8}" width="9" height="6" rx="2" fill="#fff" stroke="${OL}" stroke-width="1.2"/>` +
        `<path d="M${end[0] - 5} ${end[1] - 2} h9 q6 0 7 4 q0 2 -3 2 h-13 z" fill="#E2533C" stroke="${OL}" stroke-width="1.5"/>`;
    }).join('');
    const sleeve = (p, c) => `<circle cx="${p[0]}" cy="${p[1] + 2}" r="5.6" fill="${c}" stroke="${OL}" stroke-width="1.5"/>`;
    const body = `
      ${limb(P.back, SK2, 6.5)}${sleeve(P.back[0], '#2F64A6')}
      <rect x="37" y="42" width="8" height="10" fill="${SK}" stroke="${OL}" stroke-width="1.5"/>
      <path d="M27 54 Q40 46 53 54 L54 89 Q40 92 26 89Z" fill="#3E7CC4" stroke="${OL}" stroke-width="2"/>
      <path d="M27 66 Q40 70 53.5 66 L53.6 71 Q40 75 26.8 71Z" fill="#F4F1E8"/>
      <circle cx="42" cy="31" r="16" fill="${SK}" stroke="${OL}" stroke-width="2"/>
      <path d="M27 36 Q23 15 42 14 Q54 14 57 21 Q47 19 41 25 Q35 31 35 40 Q30 41 27 36Z" fill="#3B2A20"/>
      <ellipse cx="35" cy="33" rx="3" ry="3.6" fill="${SK2}" stroke="${OL}" stroke-width="1.4"/>
      <path d="M27 24 Q29 9 44 10 Q57 11 58 22 Q42 19 27 24Z" fill="#D9453B" stroke="${OL}" stroke-width="2"/>
      <path d="M29 22 L13 25 Q12 29 30 27Z" fill="#B8352D" stroke="${OL}" stroke-width="1.8"/>
      <circle cx="44" cy="11" r="1.6" fill="#B8352D"/>
      ${soraFace(P.face)}
      ${limb(P.front, SK, 7)}${sleeve(P.front[0], '#3E7CC4')}`;
    const s = svg(80, 140, `${legs}
      <path d="M26 84 L54 84 L56 102 L42 102 L40 97 L38 102 L24 102Z" fill="#2F3E5C" stroke="${OL}" stroke-width="2"/>
      <g transform="rotate(${P.lean} ${C[0]} ${C[1]})">${body}</g>`);
    return { svg: s, w: 80, h: 140, hand: rot(P.front[2], C, P.lean) };
  }

  // ================= ゲンさん（川原の主） =================
  function genHead(face, hat = true) {
    const eyes = {
      normal: '<path d="M51 33 q2.5 -1.5 5 0 M59 33 q2.5 -1.5 5 0" stroke="#2B2620" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M49 28.5 l8 -1.5 M58 27 l8 1.5" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M49 28.5 l8 -1.5 M58 27 l8 1.5" stroke="#9C9488" stroke-width="1" stroke-linecap="round"/>',
      smug: '<path d="M51 33 q2.5 -1.5 5 0" stroke="#2B2620" stroke-width="1.9" fill="none" stroke-linecap="round"/><ellipse cx="61.5" cy="32.5" rx="1.8" ry="2.2" fill="#2B2620"/><path d="M49 29.5 l8 0 M58 25.5 l8 1" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
      look: '<ellipse cx="53.5" cy="32.5" rx="1.9" ry="2.4" fill="#2B2620"/><ellipse cx="61.5" cy="32.5" rx="1.9" ry="2.4" fill="#2B2620"/><path d="M49 28 l8 -1 M58 27 l8 1" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
      shock: '<circle cx="53.5" cy="32" r="3.6" fill="#fff" stroke="#2B2620" stroke-width="1.4"/><circle cx="62" cy="32" r="3.6" fill="#fff" stroke="#2B2620" stroke-width="1.4"/><circle cx="54" cy="32" r="1.3" fill="#2B2620"/><circle cx="62.5" cy="32" r="1.3" fill="#2B2620"/><path d="M48 25 l8 -2 M58 23 l8 2" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
      cry: '<path d="M51 31 l4 2 l-4 2 M65 31 l-4 2 l4 2" stroke="#2B2620" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M53 36 q-1 8 1 14 M62 36 q1 8 -1 14" stroke="#7FC3EA" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M49 27 l8 1.5 M58 28.5 l8 -1.5" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
      happy: '<path d="M51 33 q2.5 -3 5 0 M59 33 q2.5 -3 5 0" stroke="#2B2620" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M49 27 l8 -1.5 M58 25.5 l8 1.5" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
    }[face] || '';
    const mouth = {
      normal: '<path d="M55 45 h6" stroke="#5A2A22" stroke-width="1.6" stroke-linecap="round"/>',
      smug: '<path d="M54 45 q4 2 8 -1" stroke="#5A2A22" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
      look: '<ellipse cx="58" cy="45.5" rx="1.6" ry="1.4" fill="#5A2A22"/>',
      shock: '<ellipse cx="58" cy="47" rx="3.4" ry="4.4" fill="#5A2A22" stroke="#2B2620" stroke-width="1.2"/>',
      cry: '<path d="M53 47 q2 -2 4 0 q2 -2 4 0" stroke="#5A2A22" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
      happy: '<path d="M53 44 h10 q-1 6 -5 6 q-4 0 -5 -6z" fill="#5A2A22" stroke="#2B2620" stroke-width="1.2"/>',
    }[face] || '';
    return `
      <ellipse cx="44" cy="38" rx="3.4" ry="4.2" fill="${GS2}" stroke="${OL}" stroke-width="1.5"/>
      <circle cx="56" cy="36" r="15" fill="${GS}" stroke="${OL}" stroke-width="2"/>
      <path d="M42 34 Q42 44 47 48 L46 38Z" fill="#fff" stroke="${OL}" stroke-width="1"/>
      ${hat ? '' : '<path d="M44 30 Q46 20 56 21 Q66 21 69 28" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'}
      <path d="M48 42 Q50 55 58 56 Q67 55 69 41 Q66 47 58 49 Q51 48 48 42Z" fill="#fff" stroke="${OL}" stroke-width="1.6"/>
      <path d="M50 41 Q58 37 67 41 Q61 45 58 42 Q55 45 50 41Z" fill="#fff" stroke="${OL}" stroke-width="1.4"/>
      <ellipse cx="64" cy="37.5" rx="2.6" ry="1.6" fill="#E58A70" opacity=".5"/>
      <path d="M68 34 q3 2 0 5" stroke="${OL}" stroke-width="1.6" fill="${GS}"/>
      ${mouth}${eyes}
      ${hat ? hatSVG(56, 24) : ''}`;
  }
  function hatSVG(cx, cy) {
    return `<ellipse cx="${cx}" cy="${cy + 2}" rx="26" ry="5.5" fill="#E3C46E" stroke="${OL}" stroke-width="2"/>
      <path d="M${cx - 13} ${cy + 1} Q${cx - 12} ${cy - 13} ${cx} ${cy - 13} Q${cx + 12} ${cy - 13} ${cx + 13} ${cy + 1}Z" fill="#D8B862" stroke="${OL}" stroke-width="2"/>
      <path d="M${cx - 13} ${cy - 2} Q${cx} ${cy + 1} ${cx + 13} ${cy - 2} L${cx + 13} ${cy + 1} Q${cx} ${cy + 4} ${cx - 13} ${cy + 1}Z" fill="#8A3B2E"/>
      <path d="M${cx - 20} ${cy + 2} h40" stroke="#C9A64E" stroke-width="1" opacity=".7"/>`;
  }
  const GEN = {
    sit:   { stand: false, lean: 0,  face: 'normal', near: [[60, 56], [70, 72], [80, 82]], far: [[46, 56], [56, 72], [68, 82]] },
    smug:  { stand: false, lean: 0,  face: 'smug',   near: [[60, 56], [70, 72], [80, 82]], far: [[46, 56], [56, 72], [68, 82]] },
    lean:  { stand: false, lean: 12, face: 'look',   near: [[60, 56], [72, 70], [80, 82]], far: [[46, 56], [56, 72], [68, 82]] },
    cry:   { stand: false, lean: 6,  face: 'cry',    near: [[60, 56], [70, 50], [66, 40]], far: [[46, 56], [56, 72], [68, 82]] },
    stand: { stand: true,  lean: 0,  face: 'look',   near: [[60, 56], [78, 54], [94, 48]], far: [[46, 56], [42, 72], [44, 86]] },
    shock: { stand: true,  lean: -8, face: 'shock',  near: [[61, 56], [72, 40], [76, 25]], far: [[46, 56], [37, 40], [35, 25]], nohat: true },
    cheer: { stand: true,  lean: 0,  face: 'happy',  near: [[61, 56], [70, 38], [72, 22]], far: [[46, 56], [38, 38], [36, 22]] },
  };
  function gen(pose) {
    const P = GEN[pose] || GEN.sit;
    const stool = `<g stroke="#4A4038" stroke-width="3" stroke-linecap="round"><line x1="34" y1="129" x2="68" y2="98"/><line x1="68" y1="129" x2="34" y2="98"/></g>
      <rect x="28" y="94" width="46" height="6" rx="2" fill="#3E6B8A" stroke="${OL}" stroke-width="1.8"/>`;
    const sandal = (x, y) => `<path d="M${x - 6} ${y - 3} h18 q2 0 2 3 h-21z" fill="#5A3E2B" stroke="${OL}" stroke-width="1.4"/><path d="M${x - 1} ${y - 3} l3 -4 l3 4" stroke="#C0392B" stroke-width="2" fill="none"/>`;
    let legs, dy = 0, dx = 0;
    if (!P.stand) {
      legs = [0, 1].map(i => {
        const o = i ? 0 : -4, c = i ? GS : GS2;
        return limb([[52 + o, 92 + o / 2], [76 + o, 92 + o / 2]], '#EDE6D6', 13) + limb([[76 + o, 96 + o / 2], [78 + o, 125]], c, 8) +
          limb([[74 + o, 92 + o / 2], [77 + o, 104]], '#EDE6D6', 11) + sandal(79 + o, 129);
      }).join('');
    } else {
      dx = 4; dy = -14;
      legs = [0, 1].map(i => {
        const x = i ? 62 : 54, c = i ? GS : GS2;
        return limb([[x, 92 + dy + 6], [x + 1, 112]], '#EDE6D6', 12) + limb([[x + 1, 108], [x + 2, 125]], c, 8) + sandal(x + 3, 129);
      }).join('');
    }
    const C = [53, 92];
    const body = `
      ${limb(P.far, GS2, 7)}
      <path d="M40 54 Q52 46 64 54 Q72 74 66 93 L40 93Z" fill="#F4F1E8" stroke="${OL}" stroke-width="2"/>
      <path d="M44 54 L46 60 M61 54 L59 60" stroke="#D8D2C2" stroke-width="2"/>
      <path d="M39.5 75 Q53 79 69.5 75 L67 92 Q53 95 40 92Z" fill="#B0573A" stroke="${OL}" stroke-width="1.8"/>
      <path d="M41 80 Q53 83 68.5 80 M41 85 Q53 88 68 85" stroke="#8C4029" stroke-width="1.2" fill="none"/>
      <path d="M44 50 Q55 60 66 50 L65 55 Q55 64 45 55Z" fill="#fff" stroke="${OL}" stroke-width="1.4"/>
      <path d="M46 54 Q55 61 64 54" stroke="#4A7FB5" stroke-width="1.4" fill="none"/>
      ${genHead(P.face, !P.nohat)}
      ${limb(P.near, GS, 7.5)}`;
    return {
      svg: svg(110, 148, `${stool}${legs}<g transform="translate(${dx} ${dy}) rotate(${P.lean} ${C[0]} ${C[1]})">${body}</g>`, '0 -18 110 148'),
      w: 110, h: 148,
    };
  }
  // ふきだし用の顔
  const genFace = face => `<svg viewBox="32 0 50 58" aria-hidden="true">${genHead(face, true)}</svg>`;

  // ================= 見物人 =================
  // 子ども（50×90）。kind: mina / taro / jhs
  function child(o) {
    const up = o.pose === 'cheer';
    const armN = up ? [[31, 42], [36, 30], [38, 18]] : o.pose === 'wave' ? [[31, 42], [38, 34], [40, 22]] : [[31, 42], [33, 55], [32, 64]];
    const armF = up ? [[19, 42], [14, 30], [12, 18]] : [[19, 42], [17, 55], [18, 64]];
    const hair = o.girl
      ? `<path d="M12 26 Q11 8 25 8 Q39 8 38 26 Q34 16 25 17 Q16 16 12 26Z" fill="${o.hair}" stroke="${OL}" stroke-width="1.6"/><circle cx="11" cy="24" r="5" fill="${o.hair}" stroke="${OL}" stroke-width="1.5"/><circle cx="39" cy="24" r="5" fill="${o.hair}" stroke="${OL}" stroke-width="1.5"/>`
      : `<path d="M12 24 Q10 7 25 7 Q40 7 38 24 Q34 14 25 15 Q16 14 12 24Z" fill="${o.hair}" stroke="${OL}" stroke-width="1.6"/>`;
    const bottom = o.girl
      ? `<path d="M15 60 L35 60 L39 74 L11 74Z" fill="${o.shirt}" stroke="${OL}" stroke-width="1.6"/>`
      : `<path d="M16 60 L34 60 L35 72 L15 72Z" fill="${o.pants}" stroke="${OL}" stroke-width="1.6"/>`;
    const face = up || o.pose === 'wave'
      ? '<path d="M19 26 q2 -2 4 0 M27 26 q2 -2 4 0" stroke="#2B2620" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M21 31 h8 q-1 5 -4 5 q-3 0 -4 -5z" fill="#8A2E28"/>'
      : '<ellipse cx="21" cy="26" rx="1.5" ry="2" fill="#2B2620"/><ellipse cx="29" cy="26" rx="1.5" ry="2" fill="#2B2620"/><path d="M23 32 q2 1.5 4 0" stroke="#2B2620" stroke-width="1.4" fill="none"/>';
    return svg(50, 90, `
      ${limb([[21, 70], [20, 86]], SK2, 6)}${limb([[29, 70], [30, 86]], SK, 6)}
      <ellipse cx="19" cy="87" rx="5" ry="2.6" fill="${o.shoe || '#4A6FA5'}" stroke="${OL}" stroke-width="1.2"/><ellipse cx="31" cy="87" rx="5" ry="2.6" fill="${o.shoe || '#4A6FA5'}" stroke="${OL}" stroke-width="1.2"/>
      ${bottom}
      ${limb(armF, SK2, 5)}
      <path d="M15 40 Q25 35 35 40 L36 62 L14 62Z" fill="${o.shirt}" stroke="${OL}" stroke-width="1.8"/>
      ${o.collar ? `<path d="M20 39 L25 46 L30 39" stroke="#F4F1E8" stroke-width="2" fill="none"/><path d="M25 46 v14" stroke="#D9B24A" stroke-width="1.5" stroke-dasharray="2 4"/>` : ''}
      <circle cx="25" cy="24" r="13" fill="${SK}" stroke="${OL}" stroke-width="1.8"/>
      ${hair}${face}
      <ellipse cx="31" cy="30" rx="2.4" ry="1.3" fill="#F08F86" opacity=".55"/>
      ${limb(armN, SK, 5)}`);
  }
  // 大人（60×120）
  function adult(o) {
    const up = o.pose === 'cheer';
    const armN = up ? [[38, 50], [46, 34], [48, 18]] : o.arm || [[38, 50], [42, 68], [41, 82]];
    const armF = up ? [[22, 50], [15, 34], [13, 18]] : [[22, 50], [19, 68], [21, 82]];
    return svg(60, 120, `
      ${limb([[25, 86], [24, 116]], '#4A4A52', 8)}${limb([[35, 86], [36, 116]], o.pants || '#5B6270', 8)}
      <ellipse cx="23" cy="117" rx="6" ry="3" fill="#3A332C"/><ellipse cx="37" cy="117" rx="6" ry="3" fill="#3A332C"/>
      ${limb(armF, o.skin2 || SK2, 6)}
      <path d="M18 48 Q30 42 42 48 L43 90 L17 90Z" fill="${o.shirt}" stroke="${OL}" stroke-width="2"/>
      ${o.vest ? `<path d="M19 50 L25 50 L26 88 L18 88Z M35 50 L41 50 L42 88 L34 88Z" fill="${o.vest}" stroke="${OL}" stroke-width="1.4"/>` : ''}
      <circle cx="30" cy="30" r="14" fill="${o.skin || SK}" stroke="${OL}" stroke-width="2"/>
      ${o.hair ? `<path d="M16 30 Q15 13 30 13 Q45 13 44 30 Q40 20 30 21 Q20 20 16 30Z" fill="${o.hair}" stroke="${OL}" stroke-width="1.6"/>` : ''}
      ${o.cap ? `<path d="M16 25 Q17 12 30 12 Q43 12 44 25Z" fill="${o.cap}" stroke="${OL}" stroke-width="1.8"/><path d="M42 23 L54 25 Q54 28 42 27Z" fill="${o.cap}" stroke="${OL}" stroke-width="1.6"/>` : ''}
      ${o.extra || ''}
      ${up ? '<path d="M24 31 q2 -2 4 0 M33 31 q2 -2 4 0" stroke="#2B2620" stroke-width="1.6" fill="none"/><path d="M26 37 h8 q-1 5 -4 5 q-3 0 -4 -5z" fill="#8A2E28"/>'
           : '<ellipse cx="26" cy="31" rx="1.5" ry="2" fill="#2B2620"/><ellipse cx="35" cy="31" rx="1.5" ry="2" fill="#2B2620"/><path d="M27 38 h6" stroke="#2B2620" stroke-width="1.4"/>'}
      ${limb(armN, o.skin || SK, 6)}`);
  }
  function dog(happy) {
    return svg(60, 50, `
      <path d="M8 24 Q2 14 8 10 Q12 18 14 24" fill="#D98C3E" stroke="${OL}" stroke-width="1.6" transform="${happy ? 'rotate(-20 12 24)' : ''}"/>
      <ellipse cx="26" cy="32" rx="16" ry="10" fill="#D98C3E" stroke="${OL}" stroke-width="1.8"/>
      <ellipse cx="27" cy="36" rx="10" ry="5" fill="#F6E7D2"/>
      ${limb([[16, 38], [15, 48]], '#D98C3E', 5)}${limb([[34, 38], [36, 48]], '#D98C3E', 5)}
      <circle cx="44" cy="20" r="11" fill="#D98C3E" stroke="${OL}" stroke-width="1.8"/>
      <path d="M36 13 L38 3 L44 10Z M47 10 L53 3 L54 14Z" fill="#D98C3E" stroke="${OL}" stroke-width="1.6"/>
      <ellipse cx="48" cy="25" rx="7" ry="5" fill="#F6E7D2"/>
      <circle cx="53" cy="22" r="1.8" fill="#2B2620"/><circle cx="45" cy="18" r="1.5" fill="#2B2620"/><circle cx="50" cy="18" r="1.5" fill="#2B2620"/>
      ${happy ? '<path d="M47 27 q2 4 4 0" fill="#E2533C"/>' : ''}`);
  }
  const FANS = [
    { id: 'mina', n: '近所のミナ', f: p => child({ girl: true, hair: '#4A3226', shirt: '#F2B544', pose: p }) },
    { id: 'pochi', n: '犬のポチ', f: p => dog(p === 'cheer') },
    { id: 'fisher', n: '釣りのおじさん', f: p => adult({ shirt: '#7C8F6A', vest: '#C9B27A', cap: '#3E6B8A', pose: p, skin: GS, skin2: GS2, extra: p === 'cheer' ? '' : '<path d="M42 82 L58 20" stroke="#5A4A38" stroke-width="2"/>' }) },
    { id: 'jhs', n: '中学生', f: p => child({ hair: '#22201E', shirt: '#22262E', pants: '#22262E', collar: true, pose: p, shoe: '#F4F1E8' }) },
    { id: 'police', n: 'おまわりさん', f: p => adult({ shirt: '#5C7EA8', pants: '#2F3E5C', cap: '#2F3E5C', pose: p }) },
    { id: 'baa', n: '散歩のおばあちゃん', f: p => adult({ shirt: '#B06A8C', pants: '#6E6455', hair: '#E8E4DC', pose: p, skin: '#EBC4A2' }) },
  ];

  // ================= 月までの道のりの小物 =================
  const PROPS = {
    frog: () => svg(40, 30, `<ellipse cx="20" cy="20" rx="13" ry="8" fill="#6DAA45" stroke="${OL}" stroke-width="1.6"/><circle cx="13" cy="11" r="5" fill="#6DAA45" stroke="${OL}" stroke-width="1.5"/><circle cx="25" cy="11" r="5" fill="#6DAA45" stroke="${OL}" stroke-width="1.5"/><circle cx="13" cy="11" r="2.6" fill="#fff"/><circle cx="25" cy="11" r="2.6" fill="#fff"/><circle cx="13.5" cy="11" r="1.3" fill="#2B2620"/><circle cx="25.5" cy="11" r="1.3" fill="#2B2620"/><ellipse cx="19" cy="22" rx="5" ry="2.6" fill="#B8352D"/>`),
    cat: () => svg(46, 36, `<path d="M6 30 Q4 10 20 12 Q32 6 36 18 Q40 30 30 32Z" fill="#3A3A40" stroke="${OL}" stroke-width="1.6"/><path d="M8 22 l-6 -4 M10 16 l-6 -6 M30 12 l2 -8 M24 10 l-2 -8" stroke="#3A3A40" stroke-width="2"/><path d="M28 14 l2 -8 l5 7 l4 -6 l1 9" fill="#3A3A40" stroke="${OL}" stroke-width="1.4"/><circle cx="32" cy="19" r="3" fill="#F4E04D"/><circle cx="38" cy="19" r="3" fill="#F4E04D"/><circle cx="32" cy="19" r="1" fill="#2B2620"/><circle cx="38" cy="19" r="1" fill="#2B2620"/><path d="M4 30 Q-2 20 6 14" stroke="#3A3A40" stroke-width="3" fill="none"/>`),
    boat: () => svg(130, 80, `<path d="M6 50 H118 L106 72 H18Z" fill="#E8E2D2" stroke="${OL}" stroke-width="2"/><path d="M6 50 H118 L116 56 H8Z" fill="#C0392B"/><rect x="70" y="26" width="26" height="24" fill="#F4F1E8" stroke="${OL}" stroke-width="2"/><rect x="74" y="30" width="8" height="8" fill="#9CC9E3" stroke="${OL}" stroke-width="1.2"/><path d="M96 20 V50" stroke="${OL}" stroke-width="2"/><circle cx="40" cy="26" r="9" fill="${GS}" stroke="${OL}" stroke-width="1.6"/><path d="M30 22 Q31 14 40 14 Q49 14 50 22Z" fill="#F4F1E8" stroke="${OL}" stroke-width="1.4"/><circle cx="41" cy="25" r="2.4" fill="#fff" stroke="${OL}" stroke-width="1"/><circle cx="46" cy="25" r="2.4" fill="#fff" stroke="${OL}" stroke-width="1"/><circle cx="41.6" cy="25" r="1" fill="#2B2620"/><circle cx="46.6" cy="25" r="1" fill="#2B2620"/><ellipse cx="44" cy="31" rx="1.6" ry="2.2" fill="#5A2A22"/><path d="M33 36 Q40 32 47 36 L48 50 L32 50Z" fill="#E8A13A" stroke="${OL}" stroke-width="1.6"/>`),
    whale: () => svg(220, 90, `<path d="M10 52 Q30 14 110 18 Q180 20 196 46 Q206 30 218 22 Q214 44 200 54 Q208 66 216 80 Q196 72 190 60 Q160 84 90 82 Q30 80 10 52Z" fill="#3E6E9A" stroke="${OL}" stroke-width="2.2"/><path d="M14 56 Q40 76 92 78 Q150 78 178 62 Q140 70 90 70 Q44 68 14 56Z" fill="#DDE8EE"/><circle cx="42" cy="44" r="3.2" fill="#2B2620"/><circle cx="43" cy="43" r="1" fill="#fff"/><path d="M28 58 Q40 64 52 60" stroke="${OL}" stroke-width="1.8" fill="none"/><ellipse cx="72" cy="18" rx="5" ry="2" fill="#2B4E70"/>`),
    plane: () => svg(220, 70, `<path d="M10 36 Q10 24 30 24 H180 Q210 26 214 36 Q210 46 180 48 H30 Q10 48 10 36Z" fill="#F4F4F2" stroke="${OL}" stroke-width="2"/><path d="M30 24 L16 4 H30 L56 24Z" fill="#D9453B" stroke="${OL}" stroke-width="1.8"/><path d="M90 46 L120 66 H134 L118 46Z" fill="#DADCE0" stroke="${OL}" stroke-width="1.6"/><path d="M196 30 Q206 30 210 36 H196Z" fill="#3D4A5C"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${52 + i * 14}" y="30" width="7" height="8" rx="3" fill="#9CC9E3" stroke="${OL}" stroke-width="1"/>`).join('')}<circle cx="125.5" cy="34" r="2.6" fill="${SK}"/><circle cx="125" cy="33.6" r=".8" fill="#2B2620"/><circle cx="127" cy="33.6" r=".8" fill="#2B2620"/><rect x="60" y="40" width="80" height="3" fill="#D9453B"/>`),
    sat: () => svg(100, 44, `<rect x="2" y="12" width="30" height="20" fill="#2F4E8C" stroke="${OL}" stroke-width="1.6"/><rect x="68" y="12" width="30" height="20" fill="#2F4E8C" stroke="${OL}" stroke-width="1.6"/><path d="M12 12 V32 M22 12 V32 M78 12 V32 M88 12 V32 M2 22 H32 M68 22 H98" stroke="#7FA2D8" stroke-width="1"/><rect x="38" y="10" width="24" height="24" rx="3" fill="#D8B862" stroke="${OL}" stroke-width="1.8"/><path d="M32 22 H38 M62 22 H68" stroke="${OL}" stroke-width="2"/><path d="M50 10 V2" stroke="${OL}" stroke-width="1.6"/><circle cx="50" cy="2" r="2" fill="#E2533C"/>`),
    rabbit: up => svg(70, 80, `
      <path d="M24 26 Q16 2 22 0 Q30 2 30 24Z" fill="#F7F5F0" stroke="${OL}" stroke-width="1.6"/><path d="M34 24 Q34 0 42 2 Q46 6 38 28Z" fill="#F7F5F0" stroke="${OL}" stroke-width="1.6"/>
      <path d="M24 22 Q20 8 23 4 Q27 8 27 22Z M36 22 Q38 8 41 6 Q42 10 37 24Z" fill="#F2B8B8"/>
      <ellipse cx="30" cy="58" rx="15" ry="16" fill="#F7F5F0" stroke="${OL}" stroke-width="1.8"/>
      <circle cx="31" cy="34" r="12" fill="#F7F5F0" stroke="${OL}" stroke-width="1.8"/>
      <circle cx="35" cy="32" r="1.8" fill="#C0392B"/><path d="M38 37 q-2 2 -4 0" stroke="${OL}" stroke-width="1.2" fill="none"/>
      <ellipse cx="38" cy="36" rx="2.6" ry="1.4" fill="#F2B8B8"/>
      <g transform="rotate(${up ? -60 : 10} 42 54)"><rect x="40" y="30" width="5" height="36" rx="2" fill="#B08454" stroke="${OL}" stroke-width="1.4"/><rect x="34" y="22" width="18" height="11" rx="3" fill="#B08454" stroke="${OL}" stroke-width="1.6"/></g>
      ${limb([[38, 52], [44, 54]], '#F7F5F0', 5)}
      <ellipse cx="24" cy="76" rx="7" ry="3" fill="#F7F5F0" stroke="${OL}" stroke-width="1.4"/><ellipse cx="38" cy="76" rx="7" ry="3" fill="#F7F5F0" stroke="${OL}" stroke-width="1.4"/>`),
    usu: () => svg(60, 40, `<path d="M6 6 H54 Q50 20 46 24 L48 38 H12 L14 24 Q10 20 6 6Z" fill="#8C6239" stroke="${OL}" stroke-width="2"/><ellipse cx="30" cy="7" rx="24" ry="4" fill="#6B4A2A" stroke="${OL}" stroke-width="1.6"/><ellipse cx="30" cy="5" rx="15" ry="3" fill="#FBF8F0"/>`),
    hat: () => svg(60, 22, hatSVG(30, 14), '0 0 60 22'),
  };

  // ---- Image にして持っておく ----
  const cache = {};
  function img(key, make) {
    if (cache[key]) return cache[key];
    const m = make(), s = typeof m === 'string' ? { svg: m } : m;
    const w = +(s.w || s.svg.match(/width="(\d+)"/)[1]), h = +(s.h || s.svg.match(/height="(\d+)"/)[1]);
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.svg);
    return cache[key] = { im, w, h, hand: s.hand };
  }
  return {
    sora: p => img('sora' + p, () => sora(p)),
    gen: p => img('gen' + p, () => gen(p)),
    fan: (id, p) => img('fan' + id + p, () => FANS.find(f => f.id === id).f(p)),
    prop: (k, v) => img('prop' + k + (v ? 1 : 0), () => PROPS[k](v)),
    genFace, FANS,
    soraSVG: p => sora(p).svg,
    // カットイン用のソラの顔（顔だけを大きく）
    soraHead: f => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 6 52 50" aria-hidden="true"><circle cx="42" cy="31" r="16" fill="${SK}" stroke="${OL}" stroke-width="2"/><path d="M27 36 Q23 15 42 14 Q54 14 57 21 Q47 19 41 25 Q35 31 35 40 Q30 41 27 36Z" fill="#3B2A20"/><ellipse cx="35" cy="33" rx="3" ry="3.6" fill="${SK2}" stroke="${OL}" stroke-width="1.4"/><path d="M27 24 Q29 9 44 10 Q57 11 58 22 Q42 19 27 24Z" fill="#D9453B" stroke="${OL}" stroke-width="2"/><path d="M29 22 L13 25 Q12 29 30 27Z" fill="#B8352D" stroke="${OL}" stroke-width="1.8"/>${soraFace(f)}</svg>`,
    genSVG: p => gen(p).svg,
    warm() {
      Object.keys(SORA).forEach(p => this.sora(p)); Object.keys(GEN).forEach(p => this.gen(p));
      FANS.forEach(f => ['stand', 'cheer', 'wave'].forEach(p => this.fan(f.id, p)));
      Object.keys(PROPS).forEach(k => { this.prop(k); this.prop(k, 1); });
    },
  };
})();
