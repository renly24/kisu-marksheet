// 問題生成モジュール（DOM 非依存・純粋関数）
// すべての問題はテンプレートと乱数から生成するオリジナル問題。

export const KANA = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワ'];
export const DIGITS = [...'0123456789abcdef'];
export const LEVELS = { 1: '基礎', 2: '標準', 3: '発展' };
export const CATS = {
  conv: '基数変換',
  calc: '2進数の演算',
  info: '情報量とデータ量',
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const shuffle = (r, arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
const B = (n, w = 0) => n.toString(2).padStart(w, '0');
const H = (n, w = 0) => n.toString(16).padStart(w, '0');
const U = (s) => s.toUpperCase();
const num = (s, base) => `<span class="num">${s}<sub>(${base})</sub></span>`;
const nib = (s) => s.replace(/(?=(?:.{4})+$)/g, ' ').trim();
const pow = (b, p) => `${b}<sup>${p}</sup>`;

// 1 の立っている桁の重み（2進）
const weights = (n) => {
  const out = [];
  for (let p = 31; p >= 0; p--) if ((n >>> p) & 1) out.push(2 ** p);
  return out;
};

const HEX_NOTE = '（16進法の A〜F は、マーク欄の a〜f にマークせよ）';

// 各生成器: { cat, min(最低難易度), make(level, rng) => { body, groups:[answer...], explain } }
// body 中の {0} {1} … が解答欄（グループ）になる。answer は 0-9a-f の文字列。
export const GENERATORS = {
  bin2dec: {
    cat: 'conv', min: 1,
    make(l, r) {
      const w = [ri(r, 4, 5), ri(r, 6, 7), 8][l - 1];
      const n = ri(r, 2 ** (w - 1), 2 ** w - 1);
      return {
        body: `2進法で ${num(B(n), 2)} と表される数を10進法で表すと {0} である。`,
        groups: [String(n)],
        explain: `各桁の重みは右から 1, 2, 4, 8, … （${pow(2, 'k')}）。1 の桁の重みを足すと ${weights(n).join(' + ')} = ${n}。`,
      };
    },
  },
  dec2bin: {
    cat: 'conv', min: 1,
    make(l, r) {
      const w = l === 1 ? 4 : 8;
      const n = l === 1 ? ri(r, 3, 15) : ri(r, l === 2 ? 20 : 100, 255);
      return {
        body: `10進法の ${num(n, 10)} を ${w} ビットの2進法で表すと {0} である。（上位の桁が 0 のときも 0 をマークせよ）`,
        groups: [B(n, w)],
        explain: `${n} = ${weights(n).join(' + ')} なので、対応する桁を 1 にして ${nib(B(n, w))}。2 で割り続けて余りを下から読んでも求められる。`,
      };
    },
  },
  dec2hex: {
    cat: 'conv', min: 1,
    make(l, r) {
      const n = l < 3 ? ri(r, 26, 255) : ri(r, 256, 4095);
      const steps = [];
      for (let x = n; x > 0; x = Math.floor(x / 16)) steps.push(`${x} ÷ 16 = ${Math.floor(x / 16)} 余り ${x % 16}`);
      return {
        body: `10進法の ${num(n, 10)} を16進法で表すと {0} である。${HEX_NOTE}`,
        groups: [H(n)],
        explain: `${steps.join('、')}。余りを下から読み（10〜15 は A〜F）${U(H(n))}。`,
      };
    },
  },
  hex2dec: {
    cat: 'conv', min: 1,
    make(l, r) {
      const n = l < 3 ? ri(r, 26, 255) : ri(r, 256, 4095);
      const s = H(n);
      const terms = [...s].map((d, i) => `${parseInt(d, 16)}×${pow(16, s.length - 1 - i)}`);
      return {
        body: `16進法で ${num(U(s), 16)} と表される数を10進法で表すと {0} である。`,
        groups: [String(n)],
        explain: `${terms.join(' + ')} = ${n}。`,
      };
    },
  },
  bin2hex: {
    cat: 'conv', min: 1,
    make(l, r) {
      const w = l === 3 ? 12 : 8;
      const n = ri(r, 2 ** (w - 4), 2 ** w - 1);
      const s = B(n, w);
      return {
        body: `2進法で ${num(s, 2)} と表される数を16進法で表すと {0} である。${HEX_NOTE}`,
        groups: [H(n)],
        explain: `下位から 4 ビットずつ区切ると ${nib(s)}。それぞれを16進の1桁にして ${nib(s).split(' ').map((x) => U(H(parseInt(x, 2)))).join(' ')} → ${U(H(n))}。`,
      };
    },
  },
  hex2bin: {
    cat: 'conv', min: 1,
    make(l, r) {
      const w = l === 3 ? 12 : 8;
      const n = l === 3 ? ri(r, 256, 4095) : ri(r, 16, 255);
      const s = H(n, w / 4);
      return {
        body: `16進法で ${num(U(s), 16)} と表される数を ${w} ビットの2進法で表すと {0} である。（上位の桁が 0 のときも 0 をマークせよ）`,
        groups: [B(n, w)],
        explain: `16進の1桁は2進の4桁に対応する。${[...s].map((d) => `${U(d)}→${B(parseInt(d, 16), 4)}`).join('、')} で ${nib(B(n, w))}。`,
      };
    },
  },
  frac: {
    cat: 'conv', min: 3,
    make(l, r) {
      const m = ri(r, 2, 4);
      const k = ri(r, 0, 2 ** (m - 1) - 1) * 2 + 1; // 奇数 → 最下位桁が 1
      const bits = B(k, m);
      const v = k / 2 ** m;
      const dec = String(v).split('.')[1];
      const terms = [...bits].map((d, i) => (d === '1' ? String(1 / 2 ** (i + 1)) : null)).filter(Boolean);
      return {
        body: `2進法の小数 ${num('0.' + bits, 2)} を10進法で表すと 0.{0} である。`,
        groups: [dec],
        explain: `小数点以下の重みは 0.5, 0.25, 0.125, 0.0625（${pow(2, '−k')}）。${terms.join(' + ')} = ${v}。`,
      };
    },
  },
  binAdd: {
    cat: 'calc', min: 1,
    make(l, r) {
      if (l === 3 && r() < 0.5) {
        const a = ri(r, 100, 255), b = ri(r, 20, a - 10);
        return {
          body: `2進法で表された ${num(B(a), 2)} から ${num(B(b), 2)} を引いた差を2進法で表すと {0} である。`,
          groups: [B(a - b)],
          explain: `10進法で確かめると ${a} − ${b} = ${a - b} = ${nib(B(a - b))}<sub>(2)</sub>。`,
        };
      }
      const max = l === 1 ? 15 : 255;
      const a = ri(r, max >> 2, max), b = ri(r, max >> 3, max);
      return {
        body: `2進法で表された ${num(B(a), 2)} と ${num(B(b), 2)} の和を2進法で表すと {0} である。`,
        groups: [B(a + b)],
        explain: `下の桁から 1 + 1 = 10（桁上がり）に注意して足す。10進法で確かめると ${a} + ${b} = ${a + b} = ${nib(B(a + b))}<sub>(2)</sub>。`,
      };
    },
  },
  shift: {
    cat: 'calc', min: 1,
    make(l, r) {
      if (l === 1) {
        const n = ri(r, 3, 25), k = ri(r, 1, 2);
        return {
          body: `10進法の ${num(n, 10)} を2進法で表し、全体を左に ${k} ビットシフトした値を10進法で表すと {0} である。`,
          groups: [String(n << k)],
          explain: `左へ 1 ビットシフトすると値は 2 倍になる。${B(n)} → ${B(n << k)} で ${n} × ${2 ** k} = ${n << k}。`,
        };
      }
      if (l === 2) {
        const n = ri(r, 40, 255), k = ri(r, 1, 3);
        return {
          body: `8 ビットの2進数 ${num(B(n, 8), 2)} を右に ${k} ビット論理シフトした値を10進法で表すと {0} である。（はみ出したビットは捨て、空いた上位ビットには 0 を入れる）`,
          groups: [String(n >> k)],
          explain: `${B(n, 8)} → ${B(n >> k, 8)}。右へ 1 ビットシフトすると 2 で割った商になる：${n} ÷ ${2 ** k} の商 = ${n >> k}。`,
        };
      }
      const n = ri(r, 70, 255), k = ri(r, 1, 3), v = (n << k) & 255;
      return {
        body: `8 ビットの2進数 ${num(B(n, 8), 2)} を左に ${k} ビット論理シフトした値を10進法で表すと {0} である。（8 ビットからあふれたビットは捨てる）`,
        groups: [String(v)],
        explain: `${B(n, 8)} → ${B(n << k).padStart(8 + k, '0')} の下位 8 ビット ${B(v, 8)} = ${v}。あふれた上位ビットの分だけ単純な ${2 ** k} 倍（${n << k}）とは一致しない。`,
      };
    },
  },
  logic: {
    cat: 'calc', min: 2,
    make(l, r) {
      const a = ri(r, 1, 255), b = ri(r, 1, 255);
      const [op, f] = pick(r, [['AND（論理積）', (x, y) => x & y], ['OR（論理和）', (x, y) => x | y], ['XOR（排他的論理和）', (x, y) => x ^ y]]);
      const v = f(a, b);
      return {
        body: `8 ビットの2進数 ${num(B(a, 8), 2)} と ${num(B(b, 8), 2)} のビットごとの ${op} をとった結果を16進法で表すと {0} である。${HEX_NOTE}`,
        groups: [H(v, 2)],
        explain: `<span class="cols">　${B(a, 8)}<br>　${B(b, 8)}<br>→ ${B(v, 8)}</span> を 4 ビットずつ区切ると ${nib(B(v, 8))} → ${U(H(v, 2))}。`,
      };
    },
  },
  comp: {
    cat: 'calc', min: 2,
    make(l, r) {
      if (r() < 0.5) {
        const n = ri(r, 1, 127), c = 256 - n;
        return {
          body: `10進法の −${n} を 8 ビットの2の補数表現で表し、それを16進法で表すと {0} である。${HEX_NOTE}`,
          groups: [H(c, 2)],
          explain: `${n} = ${B(n, 8)}。全ビットを反転して ${B(~n & 255, 8)}、1 を足して ${B(c, 8)} = ${U(H(c, 2))}。（256 − ${n} = ${c} とも求められる）`,
        };
      }
      const c = ri(r, 129, 255), n = 256 - c;
      return {
        body: `8 ビットの2の補数表現で ${num(B(c, 8), 2)} と表される数を10進法で表すと −{0} である。`,
        groups: [String(n)],
        explain: `最上位ビットが 1 なので負の数。反転して 1 を足すと ${B(n, 8)} = ${n}、よって −${n}。（${c} − 256 = −${n} とも求められる）`,
      };
    },
  },
  bits: {
    cat: 'info', min: 1,
    make(l, r) {
      if (r() < 0.5) {
        const n = [ri(r, 3, 6), ri(r, 7, 10), ri(r, 11, 16)][l - 1];
        return {
          body: `${n} ビットのビット列で表すことのできる異なるパターンは {0} 通りである。`,
          groups: [String(2 ** n)],
          explain: `1 ビットごとに 2 通りなので ${pow(2, n)} = ${2 ** n} 通り。`,
        };
      }
      const [lo, hi] = [[5, 60], [60, 1000], [1000, 60000]][l - 1];
      let k;
      do k = ri(r, lo, hi); while ((k & (k - 1)) === 0);
      let b = 0;
      while (2 ** b < k) b++;
      const what = pick(r, ['種類の記号', '人の生徒の出席番号', '種類の商品コード', '色']);
      return {
        body: `${k} ${what}を、それぞれ異なるビット列で区別して表すには、最低 {0} ビット必要である。`,
        groups: [String(b)],
        explain: `${pow(2, b - 1)} = ${2 ** (b - 1)} < ${k} ≦ ${pow(2, b)} = ${2 ** b} なので ${b} ビット。`,
      };
    },
  },
  color: {
    cat: 'info', min: 1,
    make(l, r) {
      const n = [ri(r, 2, 4), ri(r, 5, 8), ri(r, 8, 12)][l - 1];
      return {
        body: `画像の 1 画素を、光の三原色 R・G・B それぞれ ${n} ビットの階調で表す。このとき 1 画素で表現できる色は 2 の {0} 乗通りである。`,
        groups: [String(3 * n)],
        explain: `1 画素は ${n} × 3 = ${3 * n} ビット。よって ${pow(2, 3 * n)} 通り。`,
      };
    },
  },
  image: {
    cat: 'info', min: 1,
    make(l, r) {
      const sizes = l === 1 ? [8, 16, 24, 32, 40, 64] : [32, 64, 80, 100, 120, 128, 160];
      const W = pick(r, sizes.filter((s) => s % 8 === 0)), Hh = pick(r, sizes);
      const b = pick(r, l === 1 ? [1, 8] : [1, 8, 16, 24]);
      const bytes = (W * Hh * b) / 8;
      return {
        body: `横 ${W} 画素 × 縦 ${Hh} 画素で、1 画素を ${b} ビットで表す画像のデータ量は {0} バイトである。（圧縮は行わないものとする）`,
        groups: [String(bytes)],
        explain: `${W} × ${Hh} × ${b} = ${W * Hh * b} ビット。8 ビット = 1 バイトなので ÷ 8 して ${bytes} バイト。`,
      };
    },
  },
  sound: {
    cat: 'info', min: 3,
    make(l, r) {
      const f = pick(r, [8000, 16000, 22050, 44100]);
      const b = pick(r, [8, 16]);
      const t = ri(r, 1, 3);
      const [chName, ch] = pick(r, [['モノラル', 1], ['ステレオ', 2]]);
      const bytes = (f * b * t * ch) / 8;
      return {
        body: `標本化周波数 ${f} Hz、量子化ビット数 ${b} ビット、${chName}で ${t} 秒間の音を記録したときのデータ量は {0} バイトである。（圧縮は行わないものとする）`,
        groups: [String(bytes)],
        explain: `1 秒あたり ${f} 回 × ${b} ビット${ch === 2 ? ' × 2 チャンネル' : ''}。${f} × ${b} × ${ch} × ${t} ÷ 8 = ${bytes} バイト。`,
      };
    },
  },
};

// 1 試験分を生成する。大問（カテゴリ）ごとに解答記号は ア から始まる。
export function makeTest({ level = 2, count = 10, cats = Object.keys(CATS), seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const order = Object.keys(CATS).filter((c) => cats.includes(c));
  if (!order.length) order.push('conv');
  const per = order.map((_, i) => Math.floor(count / order.length) + (i < count % order.length ? 1 : 0));
  const sections = [];

  order.forEach((cat, si) => {
    const pool = Object.keys(GENERATORS).filter((k) => GENERATORS[k].cat === cat && GENERATORS[k].min <= level);
    const questions = [];
    let bag = [], used = 0;
    for (let tries = 0; questions.length < per[si] && tries < 200; tries++) {
      if (!bag.length) bag = shuffle(rng, pool.slice());
      const key = bag.pop();
      const q = GENERATORS[key].make(level, rng);
      const len = q.groups.join('').length;
      if (used + len > KANA.length) continue;
      if (questions.some((x) => x.body === q.body)) continue;
      const groups = q.groups.map((ans) => {
        const labels = KANA.slice(used, used + ans.length);
        used += ans.length;
        return { labels, answer: ans };
      });
      questions.push({ type: key, body: q.body, explain: q.explain, groups });
    }
    if (!questions.length) return;
    const rows = [];
    questions.forEach((q, qi) =>
      q.groups.forEach((g, gi) => g.labels.forEach((label, di) => rows.push({ label, answer: g.answer[di], qi, gi })))
    );
    sections.push({ no: sections.length + 1, cat, title: CATS[cat], questions, rows });
  });
  return { level, sections };
}

// 採点: marks = { "1-ア": "4", ... }。解答欄（グループ）単位で全桁一致なら正解。
export function grade(test, marks) {
  let ok = 0, total = 0;
  const per = test.sections.map((s) => {
    let sOk = 0;
    const groups = s.questions.map((q) =>
      q.groups.map((g) => {
        const correct = g.labels.every((lb, i) => marks[`${s.no}-${lb}`] === g.answer[i]);
        if (correct) sOk++;
        return correct;
      })
    );
    const n = groups.flat().length;
    ok += sOk;
    total += n;
    return { ok: sOk, total: n, groups };
  });
  return { ok, total, score: total ? Math.round((100 * ok) / total) : 0, per };
}
