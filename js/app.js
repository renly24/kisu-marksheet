import { makeTest, grade, DIGITS, LEVELS, CATS } from './questions.js';

const $ = (s) => document.querySelector(s);
const KEY = 'kisu-marksheet-v1';
const HKEY = 'kisu-marksheet-history-v1';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const pad = (n) => String(n).padStart(2, '0');
const fmt = (sec) => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;
const newSeed = () => (Math.random() * 2 ** 32) >>> 0;

let st = load(KEY, null);
let test = null;
let result = null;

const DEFAULTS = { level: 2, count: 10, limit: 10, cats: Object.keys(CATS) };

/* ---------- 状態 ---------- */
function newTest(settings, seed = newSeed()) {
  st = { settings, seed, marks: {}, elapsed: 0, graded: false };
  boot();
  window.scrollTo({ top: 0 });
}
function boot() {
  test = makeTest({ ...st.settings, seed: st.seed });
  result = st.graded ? grade(test, st.marks) : null;
  syncForm();
  render();
  save();
}
const save = () => store(KEY, st);
const totalRows = () => test.sections.reduce((n, s) => n + s.rows.length, 0);
const markedRows = () => test.sections.reduce((n, s) => n + s.rows.filter((r) => st.marks[`${s.no}-${r.label}`]).length, 0);

/* ---------- 描画 ---------- */
function render() {
  renderBook();
  renderSheet();
  renderBar();
  renderResult();
}

function blankHtml(s, qi, gi, g) {
  const res = result?.per[s.no - 1]?.groups[qi][gi];
  const cls = result ? (res ? ' ok' : ' ng') : '';
  const boxes = g.labels.map((l) => `<span class="bx">${l}</span>`).join('');
  const ans = result ? `<span class="ans${res ? ' ok' : ''}">${res ? '○' : '×'} ${g.answer.toUpperCase()}</span>` : '';
  return `<span class="blank${cls}" data-s="${s.no}" data-l="${g.labels[0]}" title="解答欄 ${g.labels.join('')}">${boxes}</span>${ans}`;
}

function renderBook() {
  const lv = LEVELS[test.level];
  const nq = test.sections.reduce((n, s) => n + s.questions.length, 0);
  $('#book').innerHTML = `
    <div class="cover">
      <h2>情報　基数変換演習（${lv}・${nq}問）</h2>
      <ol>
        <li>問題文中の <span class="blank"><span class="bx">ア</span></span>、<span class="blank"><span class="bx">イ</span><span class="bx">ウ</span></span> などには、0〜9 または a〜f のいずれか一つが入る。それらを解答用紙の対応する行にマークせよ。</li>
        <li>解答記号は大問ごとに ア から始まる。大問番号と同じ番号の解答欄にマークすること。</li>
        <li>空欄の数よりも答えの桁数が少ないことはない。上位の 0 が必要な場合は問題文に指示がある。</li>
      </ol>
    </div>
    ${test.sections.map((s) => `
      <section>
        <h3><span class="tag">第${s.no}問</span>${s.title}</h3>
        <p class="lead">次の問い（問1〜${s.questions.length}）の空欄に当てはまる数字または文字を答えよ。</p>
        ${s.questions.map((q, qi) => `
          <div class="q">
            <b>問${qi + 1}</b>
            <div>${q.body.replace(/\{(\d+)\}/g, (_, gi) => blankHtml(s, qi, +gi, q.groups[+gi]))}</div>
            ${result ? `<div class="explain"><b>解説</b>　${q.explain}</div>` : ''}
          </div>`).join('')}
      </section>`).join('')}`;
}

function renderSheet() {
  const head = DIGITS.map((d) => `<span>${d}</span>`).join('');
  $('#sheet').innerHTML = test.sections.map((s) => `
    <table class="ms${result ? ' graded' : ''}" data-s="${s.no}">
      <thead>
        <tr><th class="no" rowspan="2">${s.no}</th><th class="title">解答欄</th></tr>
        <tr class="digits"><th><div class="row16">${head}</div></th></tr>
      </thead>
      <tbody>
        ${s.rows.map((r, i) => {
          const k = `${s.no}-${r.label}`;
          const m = st.marks[k];
          const sep = i > 0 && r.qi !== s.rows[i - 1].qi ? ' qsep' : '';
          const ok = result && m === r.answer;
          const mk = result ? `<span class="mk ${ok ? 'o' : 'x'}">${ok ? '○' : '×'}</span>` : '';
          return `<tr tabindex="0" data-k="${k}" class="${sep}" aria-label="第${s.no}問 ${r.label}${m ? ' マーク ' + m : ' 未マーク'}">
            <th>${r.label}${mk}</th>
            <td class="cells"><div class="row16">${DIGITS.map((d) =>
              `<button type="button" tabindex="-1" class="b${m === d ? ' on' : ''}${result && r.answer === d ? ' right' : ''}" data-d="${d}" aria-label="${r.label} に ${d}" aria-pressed="${m === d}">${d}</button>`).join('')}</div></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`).join('');
}

function renderBar() {
  const limit = st.settings.limit * 60;
  const t = limit ? Math.max(0, limit - st.elapsed) : st.elapsed;
  const el = $('#timer');
  el.textContent = (limit ? '残り ' : '経過 ') + fmt(t);
  el.classList.toggle('warn', !!limit && !st.graded && t <= 60);
  $('#progress').textContent = st.graded ? `解答時間 ${fmt(st.elapsed)}` : `マーク ${markedRows()} / ${totalRows()}`;
  $('#gradeBtn').disabled = st.graded;
  $('#gradeBtn').textContent = st.graded ? '採点済み' : '採点する';
}

function renderResult() {
  const box = $('#result');
  if (!result) { box.hidden = true; box.innerHTML = ''; return; }
  const hist = load(HKEY, []).filter((h) => h.level === test.level);
  const best = hist.reduce((m, h) => Math.max(m, h.score), 0);
  box.hidden = false;
  box.innerHTML = `
    <div class="score">${result.score}<small>点</small></div>
    <div class="bars">
      ${test.sections.map((s, i) => {
        const p = result.per[i];
        return `<div class="barrow"><span>第${s.no}問 ${s.title}</span><span class="track"><span class="fill" style="display:block;width:${(100 * p.ok) / p.total}%"></span></span><span>${p.ok} / ${p.total}</span></div>`;
      }).join('')}
    </div>
    <div class="acts">
      <button type="button" class="btn" id="retry">同じ問題をもう一度</button>
      <button type="button" class="btn ghost" id="next">新しい問題</button>
      <span class="hist">解答欄単位の正答 ${result.ok} / ${result.total}・解答時間 ${fmt(st.elapsed)}・${LEVELS[test.level]}の最高点 ${best} 点（${hist.length} 回）</span>
    </div>`;
}

function syncForm() {
  const s = st.settings;
  $('#level').value = s.level;
  $('#count').value = s.count;
  $('#limit').value = s.limit;
  document.querySelectorAll('input[name=cat]').forEach((c) => (c.checked = s.cats.includes(c.value)));
}
function readForm() {
  const cats = [...document.querySelectorAll('input[name=cat]:checked')].map((c) => c.value);
  return { level: +$('#level').value, count: +$('#count').value, limit: +$('#limit').value, cats: cats.length ? cats : ['conv'] };
}

/* ---------- マーク操作 ---------- */
function setMark(k, d, toggle = false) {
  if (st.graded) return;
  if (d == null || (toggle && st.marks[k] === d)) delete st.marks[k];
  else st.marks[k] = d;
  save();
  const tr = document.querySelector(`tr[data-k="${k}"]`);
  tr.querySelectorAll('.b').forEach((b) => {
    const on = b.dataset.d === st.marks[k];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
  const [sn, label] = k.split('-');
  tr.setAttribute('aria-label', `第${sn}問 ${label}${st.marks[k] ? ' マーク ' + st.marks[k] : ' 未マーク'}`);
  renderBar();
}
const rowsAll = () => [...document.querySelectorAll('.ms tbody tr')];
function focusRow(tr) {
  if (!tr) return;
  tr.focus({ preventScroll: true });
  tr.scrollIntoView({ block: 'nearest' });
}
function highlight(k, on) {
  if (!k) return;
  const [s, l] = k.split('-');
  const sec = test.sections[s - 1];
  const row = sec.rows.find((r) => r.label === l);
  const g = sec.questions[row.qi].groups[row.gi];
  document.querySelectorAll(`.blank[data-s="${s}"][data-l="${g.labels[0]}"]`).forEach((b) => b.classList.toggle('on', on));
  g.labels.forEach((lb) => document.querySelector(`tr[data-k="${s}-${lb}"]`)?.classList.toggle('on', on));
}

$('#sheet').addEventListener('click', (e) => {
  const b = e.target.closest('.b');
  if (!b) return;
  const tr = b.closest('tr');
  setMark(tr.dataset.k, b.dataset.d, true);
  tr.focus({ preventScroll: true });
});
$('#sheet').addEventListener('keydown', (e) => {
  const tr = e.target.closest('tr[data-k]');
  if (!tr || e.ctrlKey || e.metaKey || e.altKey) return;
  const rows = rowsAll();
  const i = rows.indexOf(tr);
  const key = e.key.toLowerCase();
  if (DIGITS.includes(key)) {
    e.preventDefault();
    setMark(tr.dataset.k, key);
    focusRow(rows[i + 1] || tr);
  } else if (key === 'backspace' || key === 'delete' || key === ' ') {
    e.preventDefault();
    if (st.marks[tr.dataset.k]) setMark(tr.dataset.k, null);
    else if (key === 'backspace') focusRow(rows[i - 1]);
  } else if (key === 'arrowdown' || key === 'enter') {
    e.preventDefault(); focusRow(rows[i + 1]);
  } else if (key === 'arrowup') {
    e.preventDefault(); focusRow(rows[i - 1]);
  } else if (key === 'arrowright' || key === 'arrowleft') {
    e.preventDefault();
    const cur = DIGITS.indexOf(st.marks[tr.dataset.k] ?? (key === 'arrowright' ? 'x' : 'y'));
    const next = cur < 0 ? (key === 'arrowright' ? 0 : 15) : Math.min(15, Math.max(0, cur + (key === 'arrowright' ? 1 : -1)));
    setMark(tr.dataset.k, DIGITS[next]);
  }
});
$('#sheet').addEventListener('focusin', (e) => highlight(e.target.closest('tr[data-k]')?.dataset.k, true));
$('#sheet').addEventListener('focusout', (e) => highlight(e.target.closest('tr[data-k]')?.dataset.k, false));

// 問題文の空欄をクリック → 解答用紙の該当行へ
$('#book').addEventListener('click', (e) => {
  const b = e.target.closest('.blank[data-s]');
  if (!b) return;
  setDrawer(true);
  const tr = document.querySelector(`tr[data-k="${b.dataset.s}-${b.dataset.l}"]`);
  tr?.scrollIntoView({ block: 'center' });
  tr?.focus({ preventScroll: true });
});

// スマホ: 下部の解答用紙をたたむ／ひらく
const wrapEl = document.querySelector('.sheet-wrap');
function setDrawer(open) {
  wrapEl.classList.toggle('min', !open);
  $('#sheetToggle').textContent = open ? 'たたむ' : 'ひらく';
  $('#sheetToggle').setAttribute('aria-expanded', open);
}
$('#sheetToggle').addEventListener('click', () => setDrawer(wrapEl.classList.contains('min')));

/* ---------- 採点・タイマー ---------- */
function doGrade() {
  st.graded = true;
  result = grade(test, st.marks);
  const hist = load(HKEY, []);
  hist.push({ at: Date.now(), level: test.level, score: result.score, sec: st.elapsed });
  store(HKEY, hist.slice(-100));
  save();
  render();
  window.scrollTo({ top: 0 });
}
function ask(msg) {
  return new Promise((res) => {
    const m = $('#modal');
    $('#modalMsg').textContent = msg;
    m.hidden = false;
    $('#modalYes').focus();
    const done = (v) => { m.hidden = true; $('#modalYes').onclick = $('#modalNo').onclick = m.onkeydown = null; res(v); };
    $('#modalYes').onclick = () => done(true);
    $('#modalNo').onclick = () => done(false);
    m.onkeydown = (e) => { if (e.key === 'Escape') done(false); };
  });
}
$('#gradeBtn').addEventListener('click', async () => {
  const left = totalRows() - markedRows();
  if (left > 0 && !(await ask(`まだマークしていない行が ${left} 行あります。採点しますか？`))) return;
  doGrade();
});
$('#cfg').addEventListener('submit', (e) => { e.preventDefault(); newTest(readForm()); });
$('#result').addEventListener('click', (e) => {
  if (e.target.id === 'retry') newTest(st.settings, st.seed);
  if (e.target.id === 'next') newTest(st.settings);
});

setInterval(() => {
  if (!test || st.graded || document.hidden) return;
  st.elapsed++;
  const limit = st.settings.limit * 60;
  if (limit && st.elapsed >= limit) { st.elapsed = limit; doGrade(); return; }
  renderBar();
  if (st.elapsed % 5 === 0) save();
}, 1000);

/* ---------- 起動 ---------- */
if (!st || !st.settings || st.seed == null) newTest(DEFAULTS);
else boot();
