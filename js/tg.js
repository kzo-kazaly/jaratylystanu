/* Кері байланыс: оқушы нәтижелері мен пікірлері мұғалімнің Telegram ботына жіберіледі.
   Баптау: js/tg-config.js (window.TGCFG). Тек оқушы кодымен кірген құрылғыдан жіберіледі. */
(function () {
  const UI = window.UI || {}; const $ = s => document.querySelector(s);
  const LS = window.LESSONS || {};
  const P = (k, v) => { try { if (v === undefined) return localStorage.getItem('jrt2-' + k); if (v === null) localStorage.removeItem('jrt2-' + k); else localStorage.setItem('jrt2-' + k, v); } catch (e) { return null; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // мұғалім өз браузерінде сынап көру үшін уақытша баптау (P tgtest) файлдағыдан басым
  function cfg() { const c = window.TGCFG || {}; let t = null; try { t = JSON.parse(P('tgtest') || 'null'); } catch (e) { } return t && t.token ? t : c; }
  const ready = () => { const c = cfg(); return !!(c.token && c.chat); };
  const isStudent = () => document.body.classList.contains('role-student');
  const name = () => P('name') || '';
  const now = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}.${z(d.getMonth() + 1)} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  const lessonLine = id => { const L = LS[id]; return L ? `📘 ${L.num}-сабақ: ${L.title}` : ''; };

  async function post(text, c = cfg()) {
    const body = new URLSearchParams({ chat_id: c.chat, text, disable_web_page_preview: 'true' });
    const r = await fetch(`https://api.telegram.org/bot${c.token}/sendMessage`, { method: 'POST', body });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.description || ('HTTP ' + r.status));
    return j;
  }
  const queue = () => { try { return JSON.parse(P('tgq') || '[]'); } catch (e) { return []; } };
  function enqueue(t) { const q = queue(); q.push(t); P('tgq', JSON.stringify(q.slice(-50))); }
  async function flush() {
    if (!ready()) return; const q = queue(); if (!q.length) return; P('tgq', '[]');
    for (let i = 0; i < q.length; i++) { try { await post(q[i]); } catch (e) { P('tgq', JSON.stringify(q.slice(i))); return; } }
  }
  async function send(lines, force) {
    if (!ready() || (!force && !isStudent())) return false;
    const text = [...lines, `👤 ${name() || 'Аты жазылмаған'}`, `🕒 ${now()}`].filter(Boolean).join('\n');
    try { await post(text); flush(); return true; } catch (e) { enqueue(text); return false; }
  }

  /* ---------- оқушының аты ---------- */
  function askName(after) {
    if (!UI.modal) return;
    UI.modal(`<h2>👋 Сәлем! Атың кім?</h2><p class="mut">Нәтижелерің мұғаліміңе осы атпен барады. Тек атың мен тегіңнің бас әрпін жазсаң жеткілікті, мысалы: Айгерім Н.</p>
      <input id="tgName" class="inp" maxlength="40" value="${esc(name())}" placeholder="Атың" style="width:100%;font:inherit;font-size:1.2em;padding:12px;border-radius:14px;border:2px solid #d8d0bd">
      <div class="row" style="margin-top:14px"><button class="btn o" id="tgNameOk">Сақтау</button></div>`, () => {
      const i = $('#tgName'); i.focus();
      const ok = () => { const v = i.value.trim(); if (v.length < 2) { i.focus(); return; } P('name', v); $('#modal').hidden = true; UI.toast && UI.toast('Рахмет, ' + v + '!'); after && after(); };
      $('#tgNameOk').onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); };
    });
  }
  function ensureName() { if (isStudent() && ready() && !name()) askName(); }

  /* ---------- «Мұғалімге жіберу» қорабы: тапсырма, тест, зертхана астында ---------- */
  const rep = {
    test: d => { const pct = Math.round(d.score / d.total * 100); const l = [`🧪 Тест нәтижесі`, d.lesson ? lessonLine(d.lesson) : `📚 Бөлім: ${d.section}`, `${d.label}: ${d.score}/${d.total} (${pct}%) ${pct >= 80 ? '🌟' : pct >= 50 ? '👍' : '📖'}`]; if (d.wrong && d.wrong.length) l.push('❌ Қате жауаптар:', ...d.wrong.slice(0, 10).map(q => '• ' + q)); return l; },
    task: d => [`🧩 Тапсырма`, lessonLine(d.lesson), `«${d.title}»`, `${d.ok === d.all ? '✅ Толық дұрыс' : 'Дұрыс'}: ${d.ok}/${d.all}`, ...(d.det || [])],
    lab: d => [`🔬 Зертхана-миссия орындалды`, lessonLine(d.lesson), `«${d.title}»`, `★ ${d.stars} жұлдыз · белгі: «${d.badge}»`]
  };
  // host — қора орналасатын элемент, kind — test|task|lab, get() — нәтиже деректері (null болса әлі дайын емес)
  function box(host, kind, get) {
    if (!host) return;
    host.classList.add('sendbox');
    host.innerHTML = `<div class="sb-h">📨 Мұғалімге жіберу</div>
      <textarea class="inp sb-m" rows="2" maxlength="600" placeholder="Мұғалімге пікір немесе сұрағың (міндетті емес)"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn o sb-s">Мұғалімге жіберу ➤</button></div><p class="mut sb-r" aria-live="polite"></p>`;
    const R = t => host.querySelector('.sb-r').innerHTML = t, btn = host.querySelector('.sb-s');
    const go = async () => {
      if (!ready()) return R('Мұғалім Telegram ботты әлі баптамаған.');
      const d = get(); if (!d) return R('Алдымен «Тексеру» батырмасын бас.');
      if (!name()) return askName(go);
      const m = host.querySelector('.sb-m').value.trim();
      btn.disabled = true; R('Жіберіліп жатыр...');
      const ok = await send([...rep[kind](d), m ? '💬 Пікір: ' + m : ''], true);
      R(ok ? '✅ Мұғалімге жіберілді!' : '📡 Интернет жоқ сияқты. Сақталды, байланыс шыққанда өзі жіберіледі.');
      btn.disabled = false; if (ok) btn.textContent = 'Қайта жіберу ➤';
    };
    btn.onclick = go;
  }

  /* ---------- пікір формасы ---------- */
  function feedback() {
    if (!UI.modal) return;
    if (!ready()) { UI.modal(`<h2>✉️ Пікір жазу</h2><p>Мұғалім Telegram ботты әлі баптамаған. Кейінірек қайталап көр.</p>`); return; }
    const cur = (location.hash.match(/#\/lesson\/(l\d+)/) || [])[1];
    UI.modal(`<h2>✉️ Мұғалімге хабарлама</h2>
      <label class="fld">Атың<input id="fbN" class="inp" maxlength="40" value="${esc(name())}"></label>
      <label class="fld">Не туралы?<select id="fbT" class="inp"><option>❓ Сұрақ</option><option>💡 Ұсыныс</option><option>🐞 Сайттан қате таптым</option><option>💬 Пікір</option></select></label>
      <label class="fld">Хабарлама<textarea id="fbM" class="inp" rows="5" maxlength="1500" placeholder="Осында жаз..."></textarea></label>
      ${cur ? `<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="fbL" checked> ${esc(LS[cur] ? LS[cur].num + '-сабақ туралы' : '')}</label>` : ''}
      <div class="row" style="margin-top:14px"><button class="btn o" id="fbS">Жіберу ➤</button></div><p id="fbR" class="mut"></p>`, () => {
      $('#fbS').onclick = async () => {
        const m = $('#fbM').value.trim(), n = $('#fbN').value.trim(); if (!m) { $('#fbM').focus(); return; }
        if (n) P('name', n);
        $('#fbS').disabled = true; $('#fbR').textContent = 'Жіберіліп жатыр...';
        const ok = await send([`✉️ Кері байланыс · ${$('#fbT').value}`, cur && $('#fbL') && $('#fbL').checked ? lessonLine(cur) : '', '', m], true);
        $('#fbR').textContent = ok ? '✅ Жіберілді! Рахмет.' : '📡 Интернет жоқ сияқты. Хабарлама сақталды, кейін өзі жіберіледі.';
        if (ok) setTimeout(() => $('#modal').hidden = true, 1200);
      };
    });
  }

  /* ---------- мұғалімге баптау ---------- */
  function setup() {
    const c = cfg();
    UI.modal(`<h2>📨 Telegram бот</h2>
      <ol class="tg-steps">
        <li>Telegram-да <b>@BotFather</b> ботын ашып, <code>/newbot</code> жазыңыз. Ботқа ат беріңіз. Ол <b>токен</b> береді (мысалы <code>123456:ABC-...</code>).</li>
        <li>Жаңа ботыңызды ашып, <b>Start</b> батырмасын басыңыз (немесе кез келген хабар жазыңыз).</li>
        <li>Токенді төменге қойып, «Chat ID табу» батырмасын басыңыз.</li>
        <li>«Сынақ хабар» жіберіп тексеріңіз, сосын «tg-config.js жүктеу» батырмасын басып, файлды GitHub-тағы <b>js/tg-config.js</b> орнына қойыңыз.</li>
      </ol>
      <label class="fld">Бот токені<input id="tgT" class="inp" value="${esc(c.token || '')}" placeholder="123456789:AA..."></label>
      <label class="fld">Chat ID<input id="tgC" class="inp" value="${esc(c.chat || '')}" placeholder="мысалы 123456789"></label>
      <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px"><button class="btn sec" id="tgFind">🔎 Chat ID табу</button><button class="btn sec" id="tgTest">📤 Сынақ хабар</button><button class="btn o" id="tgDl">⬇ tg-config.js жүктеу</button></div>
      <p id="tgR" class="mut" style="margin-top:10px"></p>
      <p class="mut" style="font-size:.85em">⚠️ Токен сайттың кодында ашық тұрады. Бұл ботты тек осы сайтқа арнаңыз, басқа мақсатқа қолданбаңыз. Бот тек хабар жібереді, басқа ешнәрсе істемейді.</p>`, () => {
      const R = t => $('#tgR').innerHTML = t, T = () => $('#tgT').value.trim(), C = () => $('#tgC').value.trim();
      $('#tgFind').onclick = async () => {
        if (!T()) return R('Алдымен токенді қойыңыз.');
        R('Іздеп жатырмын...');
        try {
          const j = await (await fetch(`https://api.telegram.org/bot${T()}/getUpdates`)).json();
          if (!j.ok) return R('❌ Токен қате сияқты: ' + esc(j.description || ''));
          const m = (j.result || []).map(u => u.message || u.my_chat_member || u.channel_post).filter(Boolean).pop();
          if (!m) return R('Ботқа әлі хабар келмеген. Ботты ашып, Start басыңыз да, қайта басыңыз.');
          $('#tgC').value = m.chat.id; R('✅ Табылды: ' + esc(m.chat.first_name || m.chat.title || '') + ' (' + m.chat.id + ')');
        } catch (e) { R(`Байланыс болмады. Мына сілтемені ашып, <code>"chat":{"id":</code> кейінгі санды көшіріңіз: <a target="_blank" rel="noopener" href="https://api.telegram.org/bot${esc(T())}/getUpdates">getUpdates</a>`); }
      };
      $('#tgTest').onclick = async () => {
        if (!T() || !C()) return R('Токен мен Chat ID керек.');
        try { await post('✅ Жаратылыстану сайты: бот жұмыс істеп тұр!', { token: T(), chat: C() }); P('tgtest', JSON.stringify({ token: T(), chat: C() })); R('✅ Хабар жіберілді, Telegram-ды қараңыз.'); }
        catch (e) { R('❌ Жіберілмеді: ' + esc(e.message)); }
      };
      $('#tgDl').onclick = () => {
        if (!T() || !C()) return R('Токен мен Chat ID керек.');
        const txt = `/* Telegram бот баптауы. Өзгерту: мұғалім кодымен кіріп → ⚙️ Баптау → «📨 Telegram бот». */\nwindow.TGCFG = { token: ${JSON.stringify(T())}, chat: ${JSON.stringify(C())} };\n`;
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); a.download = 'tg-config.js'; a.click();
        R('✅ tg-config.js жүктелді. Оны GitHub-тағы <b>js/tg-config.js</b> орнына қойыңыз.');
      };
    });
  }

  window.TGF = { send, feedback, setup, askName, ensureName, ready, box };
  const fb = $('#feedbackBtn'); if (fb) fb.onclick = feedback;
  setTimeout(() => { flush(); ensureName(); }, 1500);
})();
