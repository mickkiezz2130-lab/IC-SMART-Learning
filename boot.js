'use strict';
/* เริ่มระบบ และสอบต่อหากโหลดหน้าใหม่ระหว่างสอบ */
function bootExam() { if (S.exam && U(S.exam.u)) { X = S.exam; delete X.done; while (X.ev.length && ['hide', 'blur', 'full'].includes(X.ev.at(-1).k) && X.ev.at(-1).t > (X.ul || Infinity) - 60) if (X.ev.pop().c) X.st--; delete X.ul; /* การโหลดหน้าใหม่ทำให้เกิดเหตุการณ์สลับจอตามมาเอง จึงไม่นับซ้ำ */ X.lock = 'reload'; if (Date.now() > X.t1) endExam('time'); else { runExam(); flag('reload'); } } else delete S.exam; }
(async () => { if (NET.on) { $('#view').innerHTML = '<div class="lgn"><div class="card">กำลังเชื่อมต่อ</div></div>'; await NET.start(); } render(); bootExam(); })();
