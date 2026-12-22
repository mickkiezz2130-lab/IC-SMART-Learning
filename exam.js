'use strict';
/* ระบบสอบ 15 ข้อ พร้อมคุมสอบ
   ข้อจำกัด: เบราว์เซอร์กันการใช้มือถืออีกเครื่องถ่ายจอไม่ได้ จึงใช้ลายน้ำชื่อผู้สอบ สลับข้อ และจำกัดเวลาช่วย */
const NQ = 15;
const EV = { // [ข้อความ, 2 = นับเป็นครั้งที่ฝ่าฝืน / 1 = บันทึกไว้ประกอบ]
  hide: ['สลับแท็บหรือย่อหน้าต่าง', 2], blur: ['ออกไปใช้หน้าต่างหรือโปรแกรมอื่น', 2], full: ['ออกจากโหมดเต็มจอ', 2], size: ['ย่อหรือแบ่งหน้าจอ', 2],
  copy: ['พยายามคัดลอก ตัด หรือวาง', 2], keys: ['กดปุ่มลัดที่ไม่อนุญาต', 2], shot: ['กดปุ่มจับภาพหน้าจอ', 2], print: ['สั่งพิมพ์หน้าข้อสอบ', 2], multi: ['เปิดระบบซ้ำอีกแท็บ', 2], reload: ['โหลดหน้าใหม่ระหว่างสอบ', 2],
  menu: ['คลิกขวาหรือกดค้าง', 1], drag: ['ลากหรือเลือกข้อความ', 1], leave: ['เลื่อนเมาส์ออกนอกหน้าจอสอบ', 1], idle: ['ไม่มีการตอบสนองเกิน 90 วินาที', 1], fast: ['ตอบเร็วผิดปกติ ต่ำกว่า 2 วินาที', 1], screen: ['ต่อจอภาพมากกว่าหนึ่งจอ', 1], ext: ['มีส่วนเสริมแทรกเนื้อหาในหน้า', 1], late: ['ส่งช้ากว่าเวลาที่กำหนด', 1]
};
const ENDS = { self: 'ส่งเอง', time: 'หมดเวลา', cheat: 'ระบบยุติการสอบ' };
const STAT = { open: ['ยังไม่ส่ง', 'wt'], ok: ['ปกติ', 'ok'], hold: ['รอตรวจสอบ', 'wt'], pass: ['รับรองแล้ว', 'ok'], void: ['โมฆะ', 'no'] };
const bank = id => { const c = COURSES.find(c => c.id === id); return [...c.quiz, ...(S.qs[id] || [])]; };
const bankIds = id => [...COURSES.find(c => c.id === id).quiz.map((_, i) => id + ':' + i), ...(S.qs[id] || []).map(q => id + ':' + q[4])];
const tries = (u, c) => S.att.filter(a => a.u === u && a.c === c && a.st !== 'void');
const risk = a => { const s = a.ev.reduce((q, e) => q + (EV[e.k]?.[1] === 2 ? 3 : 1), 0); return s >= 6 ? ['สูง', 'no'] : s >= 3 ? ['ปานกลาง', 'wt'] : ['ต่ำ', 'ok']; };
const mmss = s => Math.floor(Math.max(0, s) / 60) + ':' + String(Math.max(0, Math.floor(s)) % 60).padStart(2, '0');
const tm = t => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const canFull = () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);

/* หน้าเริ่มสอบในหลักสูตร */
function examIntro(c) {
  const u = me().id, t = tries(u, c.id), l = t[t.length - 1], left = S.cfg.tries - t.length, ok = cdone(u, c.id), pend = t.some(a => a.st === 'hold');
  const canRev = l && !pend && (ok || left <= 0);
  return `<div class="examcard"><div class="stack0" style="gap:12px"><h2 style="font-size:28px">แบบทดสอบ 15 ข้อ</h2><p>เวลา ${S.cfg.min} นาที ผ่านที่ 80% (ถูก 12 ข้อ) สอบได้ ${S.cfg.tries} ครั้ง ${ok ? '' : `เหลือ ${Math.max(0, left)} ครั้ง`}</p>
${ok ? `<p class="row"><span class="tag ok">ผ่านแล้ว ${peek(u, c.id).best}%</span></p><div class="row"><button class="btn y" data-a="cert" data-k="${c.id}">ดูใบประกาศ</button>${canRev && l.r ? `<button class="btn" data-a="xrev" data-k="${l.id}">ทบทวนคำตอบ</button>` : ''}</div>` : pend ? '<p class="note">ผลครั้งล่าสุดรอแอดมินตรวจสอบพฤติกรรมการสอบ จึงยังสอบใหม่ไม่ได้</p>' : left <= 0 ? `<p class="note">ใช้สิทธิ์สอบครบแล้ว ติดต่อแอดมินเพื่อเปิดสิทธิ์สอบใหม่</p>${canRev && l.r ? `<button class="btn" data-a="xrev" data-k="${l.id}">ทบทวนคำตอบ</button>` : ''}` : `<label class="ck"><input type="checkbox" id="xok"><span>รับทราบว่าระบบบันทึกพฤติกรรมระหว่างสอบเพื่อให้แอดมินตรวจสอบ</span></label><button class="btn y lg" data-a="xgo" data-k="${c.id}">เริ่มสอบ</button>`}
${l && !ok ? `<p class="sm">ครั้งล่าสุด ${l.score}% (${ENDS[l.end]})</p>` : ''}</div><img src="img/cctv.webp" alt="" class="fl1"></div>
<h3>ระหว่างสอบ</h3><ul class="pts">${['อยู่ในโหมดเต็มจอตลอดเวลา ไม่ย่อ แบ่ง หรือสลับหน้าจอ', 'คัดลอก วาง คลิกขวา พิมพ์ และปุ่มลัดถูกปิดไว้', `ฝ่าฝืนครบ ${S.cfg.strikes} ครั้ง ระบบส่งข้อสอบทันทีและรอแอดมินตรวจสอบ`, 'ปิดแจ้งเตือนและโปรแกรมอื่นก่อนเริ่ม เวลาเดินต่อแม้ออกจากหน้าสอบ'].map(x => `<li>${ico('check', 20)}${x}</li>`).join('')}</ul>`;
}

/* วาดข้อความเป็นภาพ เพื่อไม่ให้คัดลอกหรือให้ส่วนเสริมอ่านข้อความได้ */
const seg = window.Intl?.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
function paint(cv, text, px, wt) {
  const w = cv.parentElement.clientWidth - (parseFloat(getComputedStyle(cv.parentElement).paddingLeft) || 0) - (parseFloat(getComputedStyle(cv.parentElement).paddingRight) || 0) - (+cv.dataset.sub || 0), r = Math.min(3, devicePixelRatio || 1), x = cv.getContext('2d'), f = `${wt} ${px}px Anuphan,"Noto Sans Thai",Thonburi,"Leelawadee UI",sans-serif`;
  x.font = f; const words = seg ? [...seg.segment(text)].map(s => s.segment) : text.split(/(?<= )/), L = ['']; for (const s of words) { const k = L.length - 1; if (L[k] && x.measureText(L[k] + s.trimEnd()).width > w) L.push(s.trimStart()); else L[k] += s; }
  const lh = px * 1.6; cv.width = Math.max(1, w * r); cv.height = L.length * lh * r; cv.style.width = w + 'px'; cv.style.height = L.length * lh + 'px';
  x.scale(r, r); x.font = f; x.fillStyle = getComputedStyle(cv.parentElement).color; x.textBaseline = 'middle'; L.forEach((l, i) => x.fillText(l, 0, lh * (i + .5)));
}
let X = null, xT = null, grace = 0, lastAct = 0, shown = 0, away = 0, lastStrike = 0, base = 0, obs = null; const XE = $('#exam');
const xq = i => { const q = X.qs[i], b = X.set[q.b]; return { q: b[0], o: q.o.map(j => b[1][j]) }; };
async function full() { try { if (canFull() && !document.fullscreenElement) await document.documentElement.requestFullscreen(); } catch { } grace = Date.now() + 1800; setTimeout(() => { base = innerWidth * innerHeight; }, 900); }
async function startExam(id) {
  if (NET.on) { const b = $('[data-a=xgo]'); if (b) { b.disabled = true; b.textContent = 'กำลังเปิดข้อสอบ'; } const fs = full(); let r; try { await NET.sync(); r = await NET.api('examStart', { c: id }); } catch (e) { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); toast(e.message); return render(); } await fs; const now2 = Date.now(); X = { id: r.id, c: id, u: S.me, t0: now2, t1: now2 + r.ms, set: r.qs.map(q => [q[0], q[1], '']), qs: r.qs.map((_, b) => ({ b, o: [0, 1, 2, 3] })), a: Array(r.qs.length).fill(null), i: 0, ev: [], st: 0 }; S.exam = X; save(); grace = Date.now() + 2500; if (screen.isExtended) flag('screen'); return runExam(); }
  const pool = bank(id); let ix = shuf(pool.map((_, i) => i)).slice(0, NQ);
  X = { id: uid(), c: id, u: me().id, t0: Date.now(), t1: Date.now() + S.cfg.min * 6e4, set: pool, ids: bankIds(id), qs: ix.map(b => ({ b, o: shuf([0, 1, 2, 3]) })), a: Array(ix.length).fill(null), i: 0, ev: [], st: 0 };
  S.exam = X; save(); await full(); if (screen.isExtended) flag('screen'); if (!canFull()) X.nofs = true; runExam();
}
function runExam() {
  document.body.classList.add('inx'); XE.hidden = false; lastAct = Date.now(); grace = Math.max(grace, Date.now() + 1800); base = base || innerWidth * innerHeight; drawExam(); clearInterval(xT); xT = setInterval(tick, 500);
  obs?.disconnect(); obs = new MutationObserver(m => { if (m.some(r => [...r.addedNodes].some(n => n.nodeType === 1 && !['SCRIPT', 'STYLE', 'LINK'].includes(n.tagName)))) flag('ext'); }); setTimeout(() => X && obs.observe(document.body, { childList: true }), 1500);
  try { bc?.postMessage('exam'); } catch { }
}
function tick() {
  if (!X) return; const s = Math.ceil((X.t1 - Date.now()) / 1000), t = $('#xt'); if (t) { t.textContent = mmss(s); t.parentElement.classList.toggle('hot', s <= 60); }
  if (s <= 0) return endExam('time'); if (Date.now() - lastAct > 9e4) { flag('idle'); lastAct = Date.now(); }
}
function drawExam() {
  const q = xq(X.i), n = X.qs.length, im = S.cfg.img, u = U(X.u), c = COURSES.find(c => c.id === X.c), wm = `${u?.n || ''} ${tm(Date.now())}`;
  XE.innerHTML = `<div class="xwm" aria-hidden="true">${Array(40).fill(`<span>${esc(wm)}</span>`).join('')}</div><header><b>${c.t}</b><span class="row"><span class="xst" title="จำนวนครั้งที่ฝ่าฝืน">ฝ่าฝืน ${X.st}/${S.cfg.strikes}</span><span class="xtime"><span id="xt">${mmss((X.t1 - Date.now()) / 1000)}</span></span></span></header>
<div class="xbody"><div class="xnav" role="group" aria-label="ไปยังข้อ">${X.a.map((a, i) => `<button data-a="xi" data-k="${i}" class="${a != null ? 'on' : ''}" ${i === X.i ? 'aria-current="true"' : ''}>${i + 1}</button>`).join('')}</div>
<section class="xcard"><p class="mut">ข้อ ${X.i + 1} จาก ${n}</p><div class="xq">${im ? '<canvas id="xqc" role="img" aria-label="คำถาม แสดงเป็นภาพ"></canvas>' : `<h2>${esc(q.q)}</h2>`}</div><div class="stack0" role="radiogroup" aria-label="ตัวเลือก">${q.o.map((o, i) => `<button class="opt xo" role="radio" aria-checked="${X.a[X.i] === i}" data-a="xa" data-k="${i}" aria-label="ตัวเลือกที่ ${i + 1}"><i></i>${im ? '<canvas data-sub="38"></canvas>' : `<span>${esc(o)}</span>`}</button>`).join('')}</div>
<div class="row sp"><button class="btn" data-a="xi" data-k="${X.i - 1}" ${X.i ? '' : 'disabled'}>ก่อนหน้า</button>${X.i < n - 1 ? `<button class="btn p" data-a="xi" data-k="${X.i + 1}">ข้อต่อไป</button>` : '<button class="btn y" data-a="xend">ส่งข้อสอบ</button>'}</div></section></div><div id="xlock" hidden></div>`;
  if (im) { paint($('#xqc'), q.q, innerWidth < 600 ? 20 : 24, 700); XE.querySelectorAll('.xo canvas').forEach((cv, i) => paint(cv, q.o[i], 17, 500)); }
  if (im && !drawExam.f) { drawExam.f = true; Promise.all([500, 700].map(w => document.fonts.load(w + ' 17px Anuphan', 'ก9A'))).then(() => on() && drawExam()).catch(() => { }); }
  shown = Date.now(); if (X.lock) lockView();
}
function flag(k, extra) {
  if (!X || X.done || (k === 'ext' && X.ev.some(e => e.k === 'ext'))) return; const t = Date.now(), sev = EV[k][1], l = X.ev[X.ev.length - 1]; if (l && l.k === k && t - l.t < 1500) return;
  X.ev.push({ t, k, q: X.i + 1, ...(extra || {}) });
  if (sev === 2) { if (t - lastStrike > 2000) { X.st++; X.ev[X.ev.length - 1].c = 1; X.lock = k; lastStrike = t; } save(); if (X.st >= S.cfg.strikes) return endExam('cheat'); lockView(); const s = XE.querySelector('.xst'); if (s) s.textContent = `ฝ่าฝืน ${X.st}/${S.cfg.strikes}`; } else save();
}
function lockView() { const l = $('#xlock'); if (!l) return; l.hidden = false; l.innerHTML = `<div class="dlg xl"><img src="img/lock.webp" alt=""><h2>ระบบหยุดหน้าข้อสอบชั่วคราว</h2><p>พบว่า: ${EV[X.lock][0]}<br>ฝ่าฝืนครั้งที่ ${X.st} จาก ${S.cfg.strikes} เวลาสอบยังเดินต่อ</p><button class="btn y lg" data-a="xback">กลับเข้าสอบ</button></div>`; }
const leaveExam = c => { S.exam = undefined; delete S.exam; X = null; save(); XE.hidden = true; XE.innerHTML = ''; document.body.classList.remove('inx'); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); if (location.hash !== '#c-' + c) location.hash = 'c-' + c; L = { id: c, s: COURSES.find(x => x.id === c).pages.length + 1 }; render(); };
async function submitNet(why) { const x = X; XE.innerHTML = '<div id="xlock"><div class="dlg xl"><img src="img/lead.webp" alt=""><h2>กำลังส่งคำตอบ</h2><p id="xmsg">อย่าปิดหน้านี้</p></div></div>'; for (let n = 0; ; n++) { try { const r = await NET.api('examSubmit', { id: x.id, ans: x.a, ev: x.ev, sk: x.st, end: why }); NET.put('att', r.att.id, r.att); NET.put('prog', r.att.u + '|' + r.att.c, r.prog); leaveExam(x.c); return setTimeout(() => result(r.att), 80); } catch (e) { if (!NET.role) { XE.hidden = true; document.body.classList.remove('inx'); X = null; return; } if (/ไม่พบ|ส่งแล้ว/.test(e.message)) { leaveExam(x.c); return toast(e.message); } $('#xmsg').textContent = `${e.message} คำตอบยังอยู่ในเครื่องนี้ จะส่งซ้ำอัตโนมัติ (ครั้งที่ ${n + 2})`; await new Promise(r => setTimeout(r, 5000)); } } }
function endExam(why) {
  if (!X || X.done) return; X.done = true; clearInterval(xT); obs?.disconnect(); if (NET.on) return submitNet(why); const n = X.qs.length, ok = X.a.filter((a, i) => a != null && X.qs[i].o[a] === 0).length, sc = pct(ok, n);
  const r = { id: X.id, u: X.u, c: X.c, t: X.t0, dur: Math.round((Math.min(Date.now(), X.t1) - X.t0) / 1000), score: sc, ok, n, end: why, ev: X.ev, sk: X.st, r: X.qs.map((q, i) => [X.ids[q.b], X.a[i] == null ? null : q.o[X.a[i]]]) };
  r.st = why === 'cheat' || risk(r)[0] === 'สูง' ? 'hold' : 'ok'; S.att.push(r); if (r.st === 'ok') credit(r); leaveExam(r.c); setTimeout(() => result(r), 80);
}
const credit = r => { const p = P(r.u, r.c); if (r.score > (p.best ?? -1)) { p.best = r.score; p.d = iso(new Date(r.t)); } };
function result(r) { const ps = r.score >= PASS, h = r.st === 'hold'; open(`<div class="dlg" style="text-align:center;justify-items:center"><img src="img/${h ? 'lock' : ps ? 'medal' : 'shield'}.webp" alt="" class="fl1" style="width:170px"><div class="big">${r.score}%</div><h2>${h ? 'รอแอดมินตรวจสอบ' : ps ? 'ผ่านแบบทดสอบ' : 'ยังไม่ผ่าน ทบทวนบทเรียนแล้วสอบใหม่'}</h2><p>ตอบถูก ${r.ok} จาก ${r.n} ข้อ ใช้เวลา ${mmss(r.dur)} นาที (${ENDS[r.end]})</p>${h ? '<p class="note">พบพฤติกรรมที่ต้องตรวจสอบ ผลจะนับเมื่อแอดมินรับรอง</p>' : ''}<button class="btn p" data-a="close">ปิด</button></div>`); }
async function review(a) { let l; if (NET.on && NET.role !== 'admin') { try { l = (await NET.api('review', { id: a.id })).qs; } catch (e) { return toast(e.message); } } else l = a.r.map(([q, p]) => { const x = Qof(q); return x && [x[0], x[1][0], x[2], p === 0, p == null ? '' : x[1][p]]; }).filter(Boolean); open(`<div class="dlg"><h2>ทบทวนคำตอบ ${a.score}%</h2>${l.map((q, i) => `<div style="border-bottom:1px solid var(--line);padding-bottom:10px"><b>${i + 1}. ${esc(q[0])}</b> ${q[3] ? '<span class="tag ok">ถูก</span>' : '<span class="tag no">ผิด</span>'}<p class="sm">${q[3] || !q[4] ? '' : `<span style="color:var(--red)">ที่เลือก: ${esc(q[4])}</span><br>`}คำตอบที่ถูก: ${esc(q[1])} <span class="mut">${esc(q[2])}</span></p></div>`).join('')}<button class="btn p" data-a="close">ปิด</button></div>`); }

/* ตัวตรวจจับพฤติกรรม ทำงานเฉพาะระหว่างสอบ */
const on = () => X && !X.done, hush = () => Date.now() < grace;
const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
for (const t of ['copy', 'cut', 'paste']) addEventListener(t, e => { if (on()) { stop(e); try { e.clipboardData?.setData('text/plain', 'ไม่อนุญาตให้คัดลอกข้อสอบ'); } catch { } flag('copy'); } }, true);
addEventListener('contextmenu', e => { if (on()) { stop(e); flag('menu'); } }, true);
for (const t of ['selectstart', 'dragstart']) addEventListener(t, e => { if (on()) { stop(e); if (t === 'dragstart') flag('drag'); } }, true);
addEventListener('keydown', e => {
  if (!on()) return; lastAct = Date.now(); const k = e.key.toLowerCase(), c = e.code, m = e.ctrlKey || e.metaKey;
  if (k === 'printscreen' || (e.metaKey && e.shiftKey && ['Digit3', 'Digit4', 'Digit5', 'KeyS'].includes(c))) { stop(e); return flag('shot'); }
  if (m && ['KeyC', 'KeyX', 'KeyV', 'KeyA', 'Insert'].includes(c)) { stop(e); return flag('copy'); }
  if (k === 'f12' || (m && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK'].includes(c)) || (m && ['KeyP', 'KeyS', 'KeyU', 'KeyF', 'KeyG', 'KeyT', 'KeyN', 'KeyR', 'KeyL'].includes(c)) || k === 'f5' || e.altKey && c !== 'AltLeft' && c !== 'AltRight') { stop(e); return flag('keys', { key: [m && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.key].filter(Boolean).join('+') }); }
}, true);
addEventListener('keyup', e => { if (on() && e.key === 'PrintScreen') { flag('shot'); navigator.clipboard?.writeText('ไม่อนุญาตให้จับภาพข้อสอบ').catch(() => { }); } }, true);
const goAway = k => { if (!on() || hush()) return; away = away || Date.now(); flag(k); }, comeBack = () => { if (on() && away) { const l = [...X.ev].reverse().find(e => ['hide', 'blur'].includes(e.k)); if (l) l.s = Math.round((Date.now() - away) / 1000); save(); } away = 0; };
document.addEventListener('visibilitychange', () => document.hidden ? goAway('hide') : comeBack());
addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) goAway('blur'); }, 150)); addEventListener('focus', comeBack);
document.addEventListener('fullscreenchange', () => { if (on() && !document.fullscreenElement && !hush()) flag('full'); });
addEventListener('resize', () => { if (!on()) return; if (!hush() && base && innerWidth * innerHeight < base * .85) flag('size'); if (on()) drawExam(); });
document.documentElement.addEventListener('mouseleave', () => { if (on() && !hush()) flag('leave'); });
addEventListener('pagehide', () => { if (on()) { X.ul = Date.now(); save(); } });
addEventListener('beforeprint', () => { if (on()) flag('print'); });
addEventListener('touchstart', e => { if (on() && e.touches.length >= 3) flag('shot'); }, { passive: true });
for (const t of ['pointerdown', 'pointermove']) addEventListener(t, () => { lastAct = Date.now(); }, { passive: true });
let bc = null; try { bc = new BroadcastChannel('icwn-exam'); bc.onmessage = e => { if (e.data === 'open' && on()) { flag('multi'); bc.postMessage('exam'); } }; bc.postMessage('open'); } catch { }

Object.assign(A, {
  xgo: k => { if (!$('#xok').checked) { $('#xok').focus(); return toast('ติ๊กรับทราบการบันทึกพฤติกรรมก่อนเริ่มสอบ'); } startExam(k); },
  xi: k => { X.i = +k; save(); drawExam(); }, xa: k => { if (X.a[X.i] == null && Date.now() - shown < 2000) flag('fast'); X.a[X.i] = +k; save(); drawExam(); XE.querySelector(`[data-a=xa][data-k="${k}"]`)?.focus(); },
  xback: async () => { await full(); away = 0; delete X.lock; save(); drawExam(); },
  xend: () => { const m = X.a.filter(a => a == null).length, l = $('#xlock'); l.hidden = false; l.innerHTML = `<div class="dlg xl"><img src="img/lead.webp" alt=""><h2>ส่งข้อสอบ</h2><p>${m ? `ยังไม่ได้ตอบ ${m} ข้อ` : 'ตอบครบ 15 ข้อแล้ว'} ส่งแล้วแก้คำตอบไม่ได้</p><div class="row" style="justify-content:center"><button class="btn" data-a="xno">กลับไปตรวจ</button><button class="btn y" data-a="xyes">ยืนยันส่ง</button></div></div>`; },
  xno: () => drawExam(), xyes: () => endExam('self'), xrev: k => review(S.att.find(a => a.id === k)),
  gd: k => { const a = S.att.find(a => a.id === k), r = risk(a); open(`<div class="dlg"><h2>${esc(U(a.u)?.n || 'ไม่พบรายชื่อ')}</h2><p>${COURSES.find(c => c.id === a.c).t}<br><span class="mut">${tm(a.t)} ใช้เวลา ${mmss(a.dur)} นาที ได้ ${a.score}% (${ENDS[a.end]})</span></p><div class="row"><span class="tag ${r[1]}">ความเสี่ยง${r[0]}</span><span class="tag ${STAT[a.st][1]}">${STAT[a.st][0]}</span></div><h3>ลำดับเหตุการณ์</h3>${a.ev.length ? `<ol class="evs">${a.ev.map(e => `<li class="${EV[e.k][1] === 2 ? 'bad' : ''}"><b>${mmss((e.t - a.t) / 1000)}</b><span>${EV[e.k][0]}${e.key ? ` (${esc(e.key)})` : ''}${e.s ? ` นาน ${e.s} วินาที` : ''}<br><span class="sm mut">ขณะทำข้อ ${e.q}</span></span></li>`).join('')}</ol>` : '<p class="mut">ไม่พบพฤติกรรมผิดปกติ</p>'}<p class="sm mut">ข้อมูลนี้ใช้ประกอบการพิจารณา บางเหตุการณ์เกิดโดยไม่ตั้งใจได้ เช่น แจ้งเตือนเด้ง</p><div class="row" style="justify-content:flex-end">${a.st === 'hold' ? `<button class="btn p" data-a="gok" data-k="${k}">รับรองผล</button>` : ''}${a.r?.length ? `<button class="btn" data-a="xrev" data-k="${k}">ดูคำตอบรายข้อ</button>` : ''}${a.st !== 'void' ? `<button class="btn d" data-a="gno" data-k="${k}">ให้เป็นโมฆะและสอบใหม่</button>` : ''}<button class="btn" data-a="close">ปิด</button></div></div>`); },
  gok: k => { const a = S.att.find(a => a.id === k); a.st = 'pass'; credit(a); save(); D.close(); render(); toast('รับรองผลแล้ว'); },
  gno: k => { const a = S.att.find(a => a.id === k); a.st = 'void'; const g = S.att.filter(x => x.u === a.u && x.c === a.c && ['ok', 'pass'].includes(x.st)), p = P(a.u, a.c); if (g.length) { const b = g.reduce((m, x) => x.score > m.score ? x : m); p.best = b.score; p.d = iso(new Date(b.t)); } else { delete p.best; delete p.d; } save(); D.close(); render(); toast('ให้เป็นโมฆะแล้ว ผู้สอบสอบใหม่ได้'); },
  greset: k => { const [u, c] = k.split('|'); S.att.forEach(a => { if (a.u === u && a.c === c) a.st = 'void'; }); save(); render(); toast('เปิดสิทธิ์สอบใหม่แล้ว'); },
  gf: k => { GF = k; render(); }, gcsv: () => csvOut('บันทึกการคุมสอบ', [['ชื่อ', 'หลักสูตร', 'เวลาเริ่ม', 'ใช้เวลา (วินาที)', 'คะแนน', 'การจบ', 'ฝ่าฝืน', 'ความเสี่ยง', 'สถานะ', 'เหตุการณ์'], ...S.att.map(a => [U(a.u)?.n, COURSES.find(c => c.id === a.c).t, tm(a.t), a.dur, a.score, ENDS[a.end], a.sk, risk(a)[0], STAT[a.st][0], a.ev.map(e => EV[e.k][0]).join('; ')])])
});

/* หน้าคุมสอบของแอดมิน */
let GF = '';
V.guard = () => {
  const all = [...S.att].sort((a, b) => b.t - a.t), hold = all.filter(a => a.st === 'hold'), l = all.filter(a => !GF || (GF === 'hold' ? a.st === 'hold' : GF === 'risk' ? risk(a)[0] !== 'ต่ำ' : a.c === GF)), cnt = {}; all.forEach(a => a.ev.forEach(e => cnt[e.k] = (cnt[e.k] || 0) + 1)); const tp = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = tp[0]?.[1] || 1;
  const full = S.users.flatMap(u => COURSES.filter(c => !cdone(u.id, c.id) && tries(u.id, c.id).length >= S.cfg.tries && !tries(u.id, c.id).some(a => a.st === 'hold')).map(c => [u, c]));
  return head('คุมสอบ', hold.length ? `มี ${hold.length} ผลสอบรอตรวจสอบ` : 'ไม่มีผลสอบค้างตรวจ', `<button class="btn" data-a="gcsv">${ico('down', 18)}ส่งออก CSV</button>`, 'cctv') + `<div class="wrap"><div class="g2"><section class="card stack0"><h2>พฤติกรรมที่พบบ่อย</h2>${tp.length ? tp.map(([k, n]) => barRow(EV[k][0], pct(n, mx), n + ' ครั้ง')).join('') : '<p class="mut">ยังไม่มีบันทึก</p>'}</section>
<form id="fcfg" class="card stack0"><h2>กติกาการสอบ</h2><div class="g3" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:12px"><label class="fld">เวลา (นาที)<input id="cm1" type="number" min="5" max="120" required value="${S.cfg.min}"></label><label class="fld">ฝ่าฝืนได้ (ครั้ง)<input id="cm2" type="number" min="1" max="10" required value="${S.cfg.strikes}"></label><label class="fld">สอบได้ (ครั้ง)<input id="cm3" type="number" min="1" max="20" required value="${S.cfg.tries}"></label></div><label class="ck"><input type="checkbox" id="cm4" ${S.cfg.img ? 'checked' : ''}><span>แสดงข้อสอบเป็นภาพ กันคัดลอกและกันส่วนเสริม AI อ่าน (ปิดเมื่อผู้สอบใช้โปรแกรมอ่านหน้าจอ)</span></label><button class="btn p">บันทึกกติกา</button></form></div>
${full.length ? `<section class="stack0"><h2>ใช้สิทธิ์สอบครบแล้ว</h2>${full.map(([u, c]) => `<div class="card row sp"><span><b>${esc(u.n)}</b> ${c.t}</span><button class="btn" data-a="greset" data-k="${u.id}|${c.id}">เปิดสิทธิ์สอบใหม่</button></div>`).join('')}</section>` : ''}
<section class="stack0"><div class="row sp"><h2>บันทึกการสอบ</h2></div><div class="chips">${[['', 'ทั้งหมด'], ['hold', 'รอตรวจสอบ'], ['risk', 'มีความเสี่ยง'], ...COURSES.map(c => [c.id, c.t])].map(([k, t]) => `<button class="btn" data-a="gf" data-k="${k}" aria-pressed="${GF === k}">${t}</button>`).join('')}</div>${l.length ? `<div class="card"><table class="stack"><thead><tr><th>ผู้สอบ</th><th>คะแนน</th><th>ฝ่าฝืน</th><th>ความเสี่ยง</th><th>สถานะ</th><th></th></tr></thead><tbody>${l.slice(0, 100).map(a => { const r = risk(a); return `<tr><td data-l="ผู้สอบ"><b>${esc(U(a.u)?.n || '-')}</b><br><span class="sm mut">${COURSES.find(c => c.id === a.c).t}<br>${tm(a.t)}</span></td><td data-l="คะแนน"><b>${a.score}%</b><br><span class="sm mut">${ENDS[a.end]}</span></td><td data-l="ฝ่าฝืน">${a.sk} ครั้ง</td><td data-l="ความเสี่ยง"><span class="tag ${r[1]}">${r[0]}</span></td><td data-l="สถานะ"><span class="tag ${STAT[a.st][1]}">${STAT[a.st][0]}</span></td><td data-l="รายละเอียด"><button class="btn" data-a="gd" data-k="${a.id}">ตรวจ</button></td></tr>`; }).join('')}</tbody></table></div>` : `<div class="empty"><img src="img/empty.webp" alt="" width="150"><p>ไม่มีรายการในตัวกรองนี้</p></div>`}</section></div>`;
};

