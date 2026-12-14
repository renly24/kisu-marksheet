import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeTest, grade, GENERATORS, DIGITS, KANA, mulberry32 } from '../js/questions.js';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);

test('全生成器: 解答は 0-9a-f の1文字ずつで、空欄の数と一致する', () => {
  for (const [key, g] of Object.entries(GENERATORS)) {
    for (let level = g.min; level <= 3; level++) {
      for (const seed of SEEDS) {
        const q = g.make(level, mulberry32(seed));
        const blanks = q.body.match(/\{\d+\}/g) || [];
        assert.equal(blanks.length, q.groups.length, `${key} L${level}`);
        for (const a of q.groups) {
          assert.ok(a.length > 0, `${key} empty answer`);
          for (const ch of a) assert.ok(DIGITS.includes(ch), `${key} L${level} bad digit "${ch}" in "${a}"`);
        }
      }
    }
  }
});

test('答えの値が数学的に正しい（逆変換で検証）', () => {
  for (const seed of SEEDS) {
    for (let level = 1; level <= 3; level++) {
      const r = () => mulberry32(seed);
      const plain = (s) => s.replace(/<[^>]+>/g, '');
      let q = GENERATORS.bin2dec.make(level, r());
      assert.equal(parseInt(plain(q.body).match(/([01]+)\(2\)/)[1], 2), Number(q.groups[0]));
      q = GENERATORS.hex2dec.make(level, r());
      assert.equal(parseInt(plain(q.body).match(/([0-9A-F]+)\(16\)/)[1], 16), Number(q.groups[0]));
      q = GENERATORS.dec2hex.make(level, r());
      assert.equal(parseInt(q.groups[0], 16), Number(plain(q.body).match(/(\d+)\(10\)/)[1]));
      q = GENERATORS.bin2hex.make(level, r());
      assert.equal(parseInt(q.groups[0], 16), parseInt(plain(q.body).match(/([01]+)\(2\)/)[1], 2));
    }
  }
});

test('makeTest: 指定数の問題・大問ごとの記号は ア から連番で上限以内', () => {
  for (const seed of SEEDS.slice(0, 60)) {
    for (const level of [1, 2, 3]) {
      for (const count of [3, 5, 10, 15]) {
        const t = makeTest({ level, count, seed });
        const n = t.sections.reduce((s, x) => s + x.questions.length, 0);
        assert.equal(n, count);
        for (const s of t.sections) {
          assert.ok(s.rows.length <= KANA.length);
          s.rows.forEach((row, i) => assert.equal(row.label, KANA[i]));
        }
      }
    }
  }
});

test('同じ seed なら同じ問題', () => {
  assert.deepEqual(makeTest({ seed: 42 }), makeTest({ seed: 42 }));
});

test('grade: 全問正解で100点、空欄で0点', () => {
  const t = makeTest({ level: 3, count: 10, seed: 5 });
  const marks = {};
  for (const s of t.sections) for (const r of s.rows) marks[`${s.no}-${r.label}`] = r.answer;
  assert.equal(grade(t, marks).score, 100);
  assert.equal(grade(t, {}).score, 0);
  const s = t.sections[0], r = s.rows[0];
  marks[`${s.no}-${r.label}`] = r.answer === '0' ? '1' : '0';
  const g = grade(t, marks);
  assert.equal(g.ok, g.total - 1);
});
