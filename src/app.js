(() => {
  "use strict";

  const UNITS = window.UNITS;
  const QA = window.Q;
  const DR = window.D;
  const FIELDS = window.PROFILE_FIELDS;
  const KEY = "interview-trainer-v2";
  const OLD_KEY = "interview-trainer-v1";
  const DAY = 864e5;
  const INTERVALS = [0, 1, 2, 4, 7, 14];
  const GOAL = 60;
  const MIX_MINUTES = 30;
  const app = document.getElementById("app");

  // ---------- идентификаторы упражнений ----------
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  // данные размечены по темам (u = номер темы); разделы объединяют темы.
  // id упражнения считается от темы — прогресс не теряется при перегруппировке.
  const TOPIC_UNIT = {};
  UNITS.forEach((u) => u.topics.forEach((t) => { TOPIC_UNIT[t] = u.id; }));
  QA.forEach((q) => { q.topic = q.u; q.u = TOPIC_UNIT[q.topic] || UNITS[0].id; });
  const usedIds = new Set();
  DR.forEach((d) => {
    d.topic = d.u;
    let id = "d" + d.topic + "-" + hash(d.t + "|" + (d.term || d.q || d.x));
    while (usedIds.has(id)) id += "x";
    usedIds.add(id); d.id = id;
    d.u = TOPIC_UNIT[d.topic] || UNITS[0].id;
  });
  const ITEMS = QA.map((q) => ({ kind: "qa", id: q.id, u: q.u, ref: q })).concat(DR.map((d) => ({ kind: "dr", id: d.id, u: d.u, ref: d })));
  const itemsOf = (u) => ITEMS.filter((i) => i.u === u);
  const unitById = (u) => UNITS.find((x) => x.id === u);

  // ---------- состояние ----------
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  let S = read(KEY);
  if (!S) {
    const old = read(OLD_KEY) || {};
    S = { xp: old.xp || 0, streak: old.streak || 0, last: old.last || null, day: old.day || null, dayXp: old.dayXp || 0,
          hist: {}, cards: old.cards || {}, profile: old.profile || {}, tipHidden: !!old.tipHidden };
  }
  S = Object.assign({ xp: 0, streak: 0, last: null, day: null, dayXp: 0, hist: {}, cards: {}, profile: {}, tipHidden: false, code: {} }, S);
  let storageOk = true;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch (e) { storageOk = false; }
  }
  save();

  function localDay(d) { const x = d || new Date(); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  const dayAgo = (n) => localDay(new Date(Date.now() - n * DAY));
  function addXp(n) {
    const t = localDay();
    if (S.day !== t) { S.day = t; S.dayXp = 0; }
    if (S.last !== t) { S.streak = S.last === dayAgo(1) ? S.streak + 1 : 1; S.last = t; }
    S.xp += n; S.dayXp += n;
    S.hist[t] = (S.hist[t] || 0) + n;
    const cutoff = dayAgo(40);
    Object.keys(S.hist).forEach((d) => { if (d < cutoff) delete S.hist[d]; });
    save();
  }

  const getC = (id) => S.cards[id] || { box: 0, due: 0, seen: false, ok: 0, bad: 0 };
  function grade(id, result) {
    const c = S.cards[id] || (S.cards[id] = { box: 0, due: 0, seen: false, ok: 0, bad: 0 });
    c.seen = true;
    if (result === "good") { c.box = Math.min(5, c.box + 1); c.ok = (c.ok || 0) + 1; }
    else if (result === "ok") { c.box = Math.max(1, c.box); c.ok = (c.ok || 0) + 1; }
    else { c.box = 0; c.bad = (c.bad || 0) + 1; }
    c.due = Date.now() + INTERVALS[c.box] * DAY;
    save();
  }
  const isWeak = (id) => { const c = S.cards[id]; return !!c && c.seen && (c.box === 0 || c.due <= Date.now()); };
  function stats(items) {
    let seen = 0, known = 0, mastered = 0, ok = 0, bad = 0, weak = 0;
    items.forEach((i) => {
      const c = getC(i.id);
      if (c.seen) seen++;
      if (c.seen && c.box >= 1) known++;
      if (c.box >= 3) mastered++;
      if (isWeak(i.id)) weak++;
      ok += c.ok || 0; bad += c.bad || 0;
    });
    return { total: items.length, seen, known, mastered, weak, ok, bad, acc: ok + bad ? Math.round(ok / (ok + bad) * 100) : null };
  }

  // ---------- текст ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  function pval(k) {
    const f = FIELDS.find((x) => x.key === k);
    const v = S.profile[k];
    return (v !== undefined && String(v).trim() !== "") ? String(v) : (f ? f.def : k);
  }
  const res = (s) => String(s).replace(/⟨([a-z_]+)⟩/g, (m, k) => pval(k));
  function rich(text) {
    let h = esc(text);
    h = h.replace(/`([^`]+)`/g, (m, c) => "<code>" + c + "</code>");
    h = h.replace(/⟨([a-z_]+)⟩/g, (m, k) => '<mark class="ph" title="Из профиля — можно поменять">' + esc(pval(k)) + "</mark>");
    h = h.replace(/⟪BLANK⟫/g, '<span class="blank">?</span>');
    return h;
  }
  const plain = (text) => res(text).replace(/`/g, "");
  function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
  const uniq = (a) => [...new Set(a)];

  // проверка вписанного ответа: регистр, пробелы, пунктуация и одна-две опечатки не важны
  const norm = (s) => res(s).toLowerCase().replace(/ё/g, "е").replace(/[\s_\-.,;:!?()'"«»`{}[\]=+/\\*%]/g, "");
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  // проверка написанного кода: регистр, пробелы и кавычки не важны
  const wnorm = (s) => String(s).toLowerCase().replace(/ё/g, "е").replace(/[\s'"`]/g, "");
  function checkWrite(code, need) {
    const c = wnorm(code);
    return need.map((n) => ({ n, ok: n.split("|").some((v) => c.includes(wnorm(v))) }));
  }
  const kbd = (k) => '<span class="kbd">' + k + "</span>";
  function codeBlank(x) {
    const m = x.match(/⟦(.+?)⟧/);
    return '<pre class="codeq"><code>' + esc(x.replace(m[0], "\u0001")).replace("\u0001", '<span class="blank">?</span>') + "</code></pre>";
  }
  const codeFill = (x) => x.replace(/⟦(.+?)⟧/g, "$1");
  function checkTyped(input, answers) {
    const x = norm(input);
    if (!x) return "bad";
    for (const a of answers) { if (norm(a) === x) return "exact"; }
    for (const a of answers) {
      const y = norm(a); const d = lev(x, y);
      if ((y.length >= 12 && d <= 2) || (y.length >= 5 && d <= 1)) return "close";
    }
    return "bad";
  }

  // ---------- пулы для отвлекающих вариантов ----------
  const defsOf = (u) => DR.filter((d) => d.t === "def" && (u === undefined || d.u === u));
  function shortAnswers(u) {
    const list = [];
    DR.forEach((d) => {
      if (u !== undefined && d.u !== u) return;
      if (d.t === "def") list.push(d.term);
      if (d.t === "type") list.push(res(d.a[0]));
      if (d.t === "gap") { const m = d.x.match(/⟦(.+?)⟧/); if (m) list.push(res(m[1])); }
    });
    QA.forEach((q) => { if ((u === undefined || q.u === u) && q.w) list.push(...q.w); });
    return uniq(list.filter((s) => s && s.length <= 40));
  }
  const codeAnswers = (u) => uniq(DR.filter((d) => d.t === "code" && (u === undefined || d.u === u)).map((d) => d.x.match(/⟦(.+?)⟧/)[1]));
  function distract(u, right, n, pool) {
    const r = norm(right);
    let out = shuffle(uniq((pool || shortAnswers(u)).filter((x) => norm(x) !== r))).slice(0, n);
    if (out.length < n) out = out.concat(shuffle(uniq(shortAnswers().filter((x) => norm(x) !== r && !out.includes(x)))).slice(0, n - out.length));
    return out;
  }

  // ---------- каркас ----------
  let sheetEl = null;
  function clearSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; } }
  function view(html) { clearSheet(); app.innerHTML = html; window.scrollTo(0, 0); }
  function sheet(cls, inner, buttons) {
    clearSheet();
    sheetEl = document.createElement("div");
    sheetEl.className = "sheet " + (cls || "");
    sheetEl.innerHTML = '<div class="in" aria-live="polite">' + inner + buttons + "</div>";
    document.body.appendChild(sheetEl);
  }
  function setCheck(on) { const b = sheetEl && sheetEl.querySelector('[data-act="check"]'); if (b) b.disabled = !on; }

  function topbar() {
    const t = localDay();
    const dx = S.day === t ? S.dayXp : 0;
    const st = (S.last === t || S.last === dayAgo(1)) ? S.streak : 0;
    const all = stats(ITEMS);
    return '<div class="top"><span class="stat" title="Дней подряд">🔥 ' + st + '</span><span class="stat" title="Опыт">⭐ ' + S.xp +
      '</span><div class="goal" title="Цель дня: ' + GOAL + ' опыта"><i style="width:' + Math.min(100, dx / GOAL * 100) + '%"></i></div>' +
      '<span class="stat" title="Пройдено упражнений">📈 ' + Math.round(all.seen / all.total * 100) + "%</span></div>";
  }
  function stackBar(s) {
    const w = (n) => (n / s.total * 100).toFixed(1) + "%";
    return '<div class="stack"><i class="m" style="width:' + w(s.mastered) + '"></i><i class="k" style="width:' + w(s.known - s.mastered) +
      '"></i><i class="s" style="width:' + w(s.seen - s.known) + '"></i></div>';
  }
  const legend = '<div class="legend"><span><i style="background:var(--green)"></i>освоено</span><span><i style="background:#8FD3A4"></i>знаю</span><span><i style="background:var(--amber)"></i>ошибки, повторить</span></div>';

  // ---------- главная ----------
  function home() {
    const weak = stats(ITEMS).weak;
    let rec = UNITS.find((u) => { const s = stats(itemsOf(u.id)); return s.seen < s.total; }) || UNITS[0];
    const tip = S.tipHidden ? "" :
      '<div class="tip">Числа и названия, выделенные <mark class="ph">так</mark>, подставляются из профиля. Сейчас там значения из модели проекта — поменяй их на свои, чтобы репетировать свою историю.<br>' +
      '<button data-go="profile">Открыть профиль</button><button data-act="hideTip">Понятно</button></div>';
    const warn = storageOk ? "" : '<div class="tip" style="background:var(--red-soft)">Браузер не даёт сохранять прогресс на этом сайте — он сбросится после закрытия вкладки. Проверь, не открыт ли режим инкогнито.</div>';
    const units = UNITS.map((u) => {
      const s = stats(itemsOf(u.id));
      return '<button class="unit' + (u === rec ? " rec" : "") + '" data-unit="' + u.id + '"><span class="ic">' + u.icon + "</span><span>" +
        '<span class="t">' + esc(u.title) + '</span><span class="tag">' + esc(u.tag) + "</span>" +
        '<div class="p">пройдено ' + s.seen + " из " + s.total + " · знаю " + s.known + (s.acc !== null ? " · точность " + s.acc + "%" : "") +
        (u === rec ? " · дальше сюда" : "") + "</div>" + stackBar(s) + "</span></button>";
    }).join("");
    const dt = dailyTask();
    const dtDone = dt && S.code[dt.id] && S.code[dt.id].solved;
    const today = dt ? '<div class="card today"><p class="kind">Задача дня · ' + (dt.lang === "sql" ? "SQL" : "Python") + " · " + LVL[dt.level] + "</p>" +
      '<p class="today-t">' + esc(dt.title) + "</p>" +
      '<button class="btn' + (dtDone ? " ghost" : "") + '" data-task="' + dt.id + '">' + (dtDone ? "✅ Решена — открыть разбор" : "Решать · +30 опыта") + "</button></div>" : "";
    view('<div class="wrap home">' + topbar() + "<h1>Data Engineer: подготовка</h1>" +
      '<p class="sub">' + QA.length + " вопросов и " + DR.length + " упражнений по твоему опыту и теории, " + TASKS.length + " задач для лайвкодинга.</p>" + warn + tip + today +
      '<div class="hero-actions"><button class="btn big" data-go="mix">🎲 Случайный урок на ' + MIX_MINUTES + ' минут<span class="s">понемногу из всех ' + UNITS.length + ' разделов по кругу, слабые места в приоритете</span></button></div>' +
      '<div class="actions">' +
      '<button class="tile" data-go="review"><b>🔁 Слабые места</b><span>' + (weak ? weak + " на повторение" : "пока нет") + "</span></button>" +
      '<button class="tile" data-go="interview"><b>🎙️ Собеседование</b><span>10 вопросов с таймером</span></button>' +
      '<button class="tile" data-go="code"><b>💻 Лайвкодинг</b><span>SQL ' + solvedCount("sql") + "/" + CS.length + " · Python " + solvedCount("py") + "/" + CP.length + '</span></button>' +
      '<button class="tile" data-go="progress"><b>📈 Прогресс</b><span>по темам и дням</span></button>' +
      '<button class="tile" data-go="cheat"><b>📄 Шпаргалка</b><span>ответы и определения</span></button>' +
      "</div><h2>Разделы</h2>" + legend + '<div class="path">' + units + '</div><p class="mini keyhelp">Клавиатура: <b>1–9</b> — выбрать вариант, <b>Enter</b> — проверить и дальше, <b>Backspace</b> — отменить шаг в порядке.</p><div style="height:8px"></div>' +
      '<button class="btn ghost" data-go="profile">⚙️ Профиль: мои числа и названия</button></div>');
  }

  // ---------- построение упражнений ----------
  function pickMixed(pool, n, weakShare) {
    const weak = shuffle(pool.filter((i) => isWeak(i.id)));
    const unseen = shuffle(pool.filter((i) => !getC(i.id).seen));
    const rest = shuffle(pool.filter((i) => getC(i.id).seen && !isWeak(i.id))).sort((a, b) => getC(a.id).box - getC(b.id).box);
    const out = [];
    const take = (arr, k) => { for (const x of arr) { if (out.length >= k) break; if (!out.includes(x)) out.push(x); } };
    take(weak, Math.ceil(n * weakShare));
    take(unseen, n);
    take(weak, n);
    take(rest, n);
    return out.slice(0, n);
  }

  function qaPractice(q) {
    const opts = [];
    if (q.mc) opts.push(() => ({ type: "choice", id: q.id, kind: "Выбери верный ответ", prompt: rich(q.mc.q || q.q),
      opts: shuffle([q.mc.ok].concat(q.mc.no)), right: q.mc.ok, rich: true, explain: rich(q.a) }));
    if (q.w) opts.push(() => {
      for (const t of shuffle(q.w)) {
        for (const src of [q.a, q.m || ""]) {
          const i = src.toLowerCase().indexOf(t.toLowerCase());
          if (i < 0) continue;
          const term = src.substr(i, t.length);
          const text = src.slice(0, i) + "⟪BLANK⟫" + src.slice(i + t.length);
          if (Math.random() < 0.55) return { type: "input", passage: true, id: q.id, kind: "Впиши пропущенное", sub: esc(plain(q.q)), prompt: rich(text), answers: [term], show: term, explain: rich(q.a) };
          return { type: "choice", passage: true, id: q.id, kind: "Вставь пропущенное", sub: esc(plain(q.q)), prompt: rich(text), opts: shuffle([term].concat(distract(q.u, term, 2))), right: term, explain: rich(q.a) };
        }
      }
      return null;
    });
    if (q.o) opts.push(() => ({ type: "order", id: q.id, kind: "Расставь по порядку", prompt: rich(q.q), steps: q.o }));
    if (q.f) opts.push(() => ({ type: "follow", id: q.id, q }));
    for (const f of shuffle(opts)) { const s = f(); if (s) return s; }
    return { type: "flash", id: q.id, q };
  }

  function drillStep(d) {
    if (d.t === "def") {
      const r = Math.random();
      const unitDefs = defsOf(d.u).filter((x) => x !== d);
      const pool = unitDefs.length >= 2 ? unitDefs : defsOf().filter((x) => x !== d);
      if (r < 0.4) return { type: "input", id: d.id, kind: "Как это называется?", prompt: '<div class="defbox">' + rich(d.d) + "</div>", answers: [d.term].concat(d.alt || []), show: d.term };
      if (r < 0.7) return { type: "choice", id: d.id, kind: "Выбери термин", prompt: '<div class="defbox">' + rich(d.d) + "</div>",
        opts: shuffle([d.term].concat(shuffle(pool).slice(0, 2).map((x) => x.term))), right: d.term };
      return { type: "choice", id: d.id, kind: "Что это значит?", prompt: rich(d.term), opts: shuffle([d.d].concat(shuffle(pool).slice(0, 2).map((x) => x.d))), right: d.d, rich: true };
    }
    if (d.t === "mc") return { type: "choice", id: d.id, kind: "Выбери верный ответ", prompt: rich(d.q), opts: shuffle([d.ok].concat(d.no)), right: d.ok, rich: true };
    if (d.t === "multi") return { type: "multi", id: d.id, kind: "Выбери все верные", prompt: rich(d.q), ok: d.ok, opts: shuffle(d.ok.concat(d.no)) };
    if (d.t === "ord") return { type: "order", id: d.id, kind: d.code ? "Собери код по порядку" : "Расставь по порядку", prompt: rich(d.q), steps: d.s, code: !!d.code };
    if (d.t === "code") {
      const ans = d.x.match(/⟦(.+?)⟧/)[1];
      const body = '<div class="qtext">' + rich(d.q) + "</div>" + codeBlank(d.x);
      if (ans.length <= 34 && Math.random() < 0.6) return { type: "input", id: d.id, kind: "Допиши код", prompt: body, answers: [ans].concat(d.a || []), show: ans, mono: true, explain: '<pre class="codeq"><code>' + esc(codeFill(d.x)) + "</code></pre>" };
      let no = shuffle(codeAnswers(d.u).filter((x) => norm(x) !== norm(ans))).slice(0, 2);
      if (no.length < 2) no = no.concat(shuffle(codeAnswers().filter((x) => norm(x) !== norm(ans) && !no.includes(x))).slice(0, 2 - no.length));
      return { type: "choice", id: d.id, kind: "Что на месте пропуска?", prompt: body, opts: shuffle([ans].concat(no)), right: ans, mono: true, explain: '<pre class="codeq"><code>' + esc(codeFill(d.x)) + "</code></pre>" };
    }
    if (d.t === "write") return { type: "write", id: d.id, kind: "Напиши код", prompt: rich(d.q), need: d.need, sol: d.sol };
    if (d.t === "type") return { type: "input", id: d.id, kind: "Впиши ответ", prompt: rich(d.q), answers: d.a, show: res(d.a[0]) };
    if (d.t === "gap") {
      const m = d.x.match(/⟦(.+?)⟧/);
      const ans = res(m[1]);
      const text = rich(d.x.replace(m[0], "⟪BLANK⟫"));
      if (ans.length <= 28 && Math.random() < 0.65) return { type: "input", passage: true, id: d.id, kind: "Впиши пропущенное", prompt: text, answers: [m[1]].concat(d.a || []), show: ans };
      return { type: "choice", passage: true, id: d.id, kind: "Вставь пропущенное", prompt: text, opts: shuffle([ans].concat(distract(d.u, ans, 2))), right: ans };
    }
    return null;
  }

  function pairsStep(u) {
    let list = defsOf(u).map((d) => [d.term, d.d]);
    if (list.length < 4 && u !== undefined && unitById(u).pairs) list = unitById(u).pairs;
    if (list.length < 4) return null;
    const ps = shuffle(list).slice(0, 4);
    return { type: "pairs", ps };
  }

  // ---------- уроки ----------
  let L = null;
  const cur = () => L.steps[L.i];
  function stepsFor(items, withFlash, keepOrder) {
    const flashes = [], practice = [];
    let fc = 0;
    items.forEach((it) => {
      if (it.kind === "qa") {
        if (withFlash && !getC(it.id).seen && fc < 2) { flashes.push({ type: "flash", id: it.id, q: it.ref }); fc++; }
        practice.push(qaPractice(it.ref));
      } else {
        const s = drillStep(it.ref); if (s) practice.push(s);
      }
    });
    return flashes.concat(keepOrder ? practice : shuffle(practice));
  }
  const isWrite = (i) => i.kind === "dr" && i.ref.t === "write";
  function startUnit(uid) {
    const pool = itemsOf(uid);
    const qa = pickMixed(pool.filter((i) => i.kind === "qa"), 3, 0.3);
    const dr = pickMixed(pool.filter((i) => i.kind === "dr" && !isWrite(i)), 10, 0.3)
      .concat(pickMixed(pool.filter(isWrite), 1, 0.5));
    const steps = stepsFor(qa.concat(dr), true);
    const p = pairsStep(uid); if (p) steps.splice(Math.min(steps.length, 6), 0, p);
    const u = unitById(uid);
    begin(steps, u.icon + " " + u.title, { unit: uid });
  }
  // Случайный урок: из каждого раздела понемногу, по кругу — даже если время кончится раньше,
  // все сферы уже попадутся. Слабые места в каждом разделе в приоритете.
  function startMix() {
    const order = shuffle(UNITS);
    const per = order.map((u) => {
      const pool = itemsOf(u.id);
      const qa = pickMixed(pool.filter((i) => i.kind === "qa"), 1, 0.5);
      const dr = shuffle(pickMixed(pool.filter((i) => i.kind === "dr" && !isWrite(i)), 4, 0.4));
      return shuffle(qa.concat(dr.slice(0, 1))).concat(dr.slice(1));
    });
    const items = [];
    for (let r = 0; r < 5; r++) order.forEach((u, k) => { if (per[k][r]) items.push(per[k][r]); });
    const steps = stepsFor(items, false, true);
    const writes = pickMixed(ITEMS.filter(isWrite), 2, 0.5);
    writes.forEach((w, k) => { const st = drillStep(w.ref); if (st) steps.splice(Math.min(steps.length, 18 + k * 20), 0, st); });
    const pu = shuffle(UNITS.filter((u) => defsOf(u.id).length >= 4));
    [10, 32].forEach((pos, k) => { const p = pu[k] ? pairsStep(pu[k].id) : null; if (p) steps.splice(Math.min(steps.length, pos), 0, p); });
    begin(steps, "🎲 Случайный урок", { deadline: Date.now() + MIX_MINUTES * 60000 });
  }
  function startReview() {
    let pool = ITEMS.filter((i) => isWeak(i.id));
    if (!pool.length) pool = ITEMS.filter((i) => getC(i.id).seen).sort((a, b) => getC(a.id).box - getC(b.id).box).slice(0, 15);
    if (!pool.length) {
      view('<div class="wrap"><button class="back" data-go="home">← Назад</button><h1>Пока нечего повторять</h1><p class="sub">Пройди пару уроков — сюда попадут упражнения с ошибками и те, что пора повторить.</p></div>');
      return;
    }
    begin(stepsFor(shuffle(pool).slice(0, 15), false), "🔁 Слабые места", {});
  }

  let clockTimer = null;
  function begin(steps, title, opts) {
    L = Object.assign({ steps, i: 0, correct: 0, graded: 0, xp: 0, title, gradedIds: new Set(), misses: [] }, opts);
    if (clockTimer) clearInterval(clockTimer);
    if (L.deadline) clockTimer = setInterval(tickClock, 1000);
    step();
  }
  function clockText() {
    const left = Math.max(0, Math.round((L.deadline - Date.now()) / 1000));
    return Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
  }
  function tickClock() {
    const el = document.getElementById("clock");
    if (!el || !L || !L.deadline) return;
    el.textContent = clockText();
    el.classList.toggle("low", L.deadline - Date.now() < 60000);
  }
  function step() {
    if (L.i >= L.steps.length || (L.deadline && Date.now() > L.deadline)) { finish(); return; }
    const s = cur();
    const head = '<div class="wrap"><div class="lessonbar"><button class="x" data-act="quit" aria-label="Выйти">×</button>' +
      '<div class="prog"><i style="width:' + (L.i / L.steps.length * 100) + '%"></i></div>' +
      (L.deadline ? '<span class="clock" id="clock">' + clockText() + "</span>" : "") + "</div>";
    ({ flash: rFlash, choice: rChoice, multi: rMulti, order: rOrder, input: rInput, pairs: rPairs, follow: rFollow, write: rWrite })[s.type](s, head);
  }
  function give(n) { L.xp += n; addXp(n); }
  function record(s, ok) {
    if (!s.id) return;
    if (!ok) { grade(s.id, "bad"); L.misses.push(s); }
    else if (!L.gradedIds.has(s.id)) grade(s.id, "good");
    L.gradedIds.add(s.id);
  }
  function result(s, ok, html, close) {
    L.graded++; if (ok) L.correct++;
    record(s, ok);
    give(ok ? (s.type === "write" ? 20 : s.type === "input" || s.type === "multi" ? 12 : 10) : 2);
    sheet(ok ? "good" : "bad", '<p class="msg">' + (ok ? (close ? "Засчитано, но проверь написание" : "Верно!") : "Не совсем") + '</p><div class="exp">' + (html || "") + "</div>",
      '<button class="btn' + (ok ? "" : " red") + '" data-act="next">Дальше ' + kbd("Enter") + "</button>");
  }
  function next() { L.i++; step(); }

  function answerBlock(q) {
    let more = "";
    if (q.m || q.c || q.t) {
      more = "<details><summary>Подробнее</summary>" + (q.m ? "<p>" + rich(q.m) + "</p>" : "") +
        (q.c ? "<pre><code>" + esc(q.c) + "</code></pre>" : "") + (q.t ? '<div class="trap">⚠️ ' + rich(q.t) + "</div>" : "") + "</details>";
    }
    return '<div class="answer">' + rich(q.a) + '<ul class="keys">' + q.k.map((k) => "<li>" + rich(k) + "</li>").join("") + "</ul>" + more + "</div>";
  }

  // Новый вопрос: прочитать эталонный ответ (не больше двух на урок)
  function rFlash(s, head) {
    view(head + '<p class="kind">Новый вопрос — попробуй ответить вслух</p><p class="qtext">' + rich(s.q.q) + '</p><div id="ans"></div></div>');
    sheet("", "", '<button class="btn" data-act="reveal">Показать ответ ' + kbd("Enter") + "</button>");
  }
  function revealFlash() {
    document.getElementById("ans").innerHTML = answerBlock(cur().q);
    sheet("", '<p class="hint" style="margin:0 0 10px">Насколько близко ты ответила?</p>',
      '<div class="row"><button class="btn red" data-rate="bad">' + kbd("1") + ' Не знаю</button><button class="btn amber" data-rate="ok">' + kbd("2") + ' Почти</button><button class="btn" data-rate="good">' + kbd("3") + " Знаю</button></div>");
  }
  function rate(r) {
    const s = cur();
    grade(s.id, r); L.gradedIds.add(s.id);
    give(r === "good" ? 8 : r === "ok" ? 5 : 2);
    next();
  }

  // Выбор одного варианта
  function rChoice(s, head) {
    s.sel = null; s.checked = false;
    view(head + '<p class="kind">' + esc(s.kind) + "</p>" + (s.sub ? '<p class="hint">' + s.sub + "</p>" : "") +
      (s.passage ? '<div class="answer cloze">' + s.prompt + "</div>" : '<div class="qtext">' + s.prompt + "</div>") + '<div class="opts">' +
      s.opts.map((o, i) => '<button class="opt" data-opt="' + i + '">' + kbd(i + 1) + "<span>" + (s.mono ? "<code>" + esc(o) + "</code>" : s.rich ? rich(o) : esc(o)) + "</span></button>").join("") + "</div></div>");
    sheet("", "", CHECK_BTN);
  }
  function pickOpt(i, el) {
    const s = cur(); if (s.checked) return;
    if (s.type === "multi") {
      s.sel.has(i) ? s.sel.delete(i) : s.sel.add(i);
      el.classList.toggle("sel");
      setCheck(s.sel.size > 0);
      return;
    }
    s.sel = i;
    app.querySelectorAll(".opt").forEach((b) => b.classList.remove("sel"));
    el.classList.add("sel");
    setCheck(true);
  }

  // Выбор всех верных
  function rMulti(s, head) {
    s.sel = new Set(); s.checked = false;
    view(head + '<p class="kind">' + esc(s.kind) + '</p><div class="qtext">' + s.prompt + '</div><p class="hint">Верных вариантов может быть несколько</p><div class="opts">' +
      s.opts.map((o, i) => '<button class="opt multi" data-opt="' + i + '">' + kbd(i + 1) + "<span>" + rich(o) + "</span></button>").join("") + "</div></div>");
    sheet("", "", CHECK_BTN);
  }

  // Порядок
  function rOrder(s, head) {
    s.pool = shuffle(s.steps.map((t, i) => ({ t, i }))); s.picked = [];
    view(head + '<p class="kind">' + esc(s.kind) + '</p><div class="qtext">' + s.prompt + '</div><p class="hint keyhint">Цифры — выбрать следующий шаг, Backspace — отменить последний</p><div id="ord"></div></div>');
    sheet("", "", CHECK_BTN);
    drawOrder();
  }
  function drawOrder() {
    const s = cur();
    const txt = (t) => s.code ? "<code>" + esc(t) + "</code>" : rich(t);
    let k = 0;
    document.getElementById("ord").innerHTML =
      '<div class="order-target' + (s.code ? " codeord" : "") + '">' + (s.picked.length ? "" : '<span class="ph-empty">Нажимай на шаги ниже по порядку</span>') +
      s.picked.map((pi, n) => '<button class="chip" data-ou="' + n + '"><span class="n">' + (n + 1) + "</span>" + txt(s.pool[pi].t) + "</button>").join("") + "</div>" +
      '<div class="opts' + (s.code ? " codeord" : "") + '">' + s.pool.map((it, pi) => s.picked.includes(pi) ? "" : '<button class="chip" data-oi="' + pi + '">' + kbd(++k) + txt(it.t) + "</button>").join("") + "</div>";
    setCheck(s.picked.length === s.pool.length);
  }

  // Впиши ответ
  function rInput(s, head) {
    s.checked = false;
    view(head + '<p class="kind">' + esc(s.kind) + "</p>" + (s.sub ? '<p class="hint">' + s.sub + "</p>" : "") +
      (s.passage ? '<div class="answer cloze">' + s.prompt + "</div>" : '<div class="qtext">' + s.prompt + "</div>") + '<input class="input' + (s.mono ? " mono" : "") + '" id="typed" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + (s.mono ? "Что вместо ?" : "Твой ответ") + '" aria-label="Твой ответ">' +
      '<button class="linkbtn" data-act="giveup">Не помню — показать ответ</button></div>');
    sheet("", "", CHECK_BTN);
    const inp = document.getElementById("typed");
    inp.addEventListener("input", () => setCheck(inp.value.trim().length > 0));
    setTimeout(() => inp.focus(), 50);
  }

  // Напиши код
  function rWrite(s, head) {
    s.checked = false;
    view(head + '<p class="kind">' + esc(s.kind) + '</p><div class="qtext">' + s.prompt + "</div>" +
      '<textarea id="wcode" class="code-ed wcode" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Пиши здесь. Проверяются ключевые элементы, регистр и пробелы не важны." aria-label="Код"></textarea>' +
      '<p class="mini">Ctrl + Enter — проверить · Tab — отступ</p><button class="linkbtn" data-act="giveup">Не помню — показать решение</button></div>');
    sheet("", "", CHECK_BTN);
    const ed = document.getElementById("wcode");
    ed.addEventListener("input", () => setCheck(ed.value.trim().length > 0));
    ed.addEventListener("keydown", (e) => {
      if (e.key === "Tab") { e.preventDefault(); const p = ed.selectionStart; ed.setRangeText("    ", p, ed.selectionEnd, "end"); }
    });
    setTimeout(() => ed.focus(), 50);
  }

  // Пары
  function rPairs(s, head) {
    s.left = shuffle(s.ps.map((p, i) => ({ t: p[0], i }))); s.right = shuffle(s.ps.map((p, i) => ({ t: p[1], i })));
    s.selL = null; s.selR = null; s.done = new Set(); s.miss = 0;
    view(head + '<p class="kind">Найди пары</p><p class="qtext">Соедини термин и его смысл</p><div class="pairs"><div class="col">' +
      s.left.map((x, k) => '<button class="opt" data-pl="' + x.i + '">' + kbd(k + 1) + "<span>" + rich(x.t) + "</span></button>").join("") + '</div><div class="col">' +
      s.right.map((x, k) => '<button class="opt" data-pr="' + x.i + '">' + kbd(k + 5) + "<span>" + rich(x.t) + "</span></button>").join("") + "</div></div></div>");
    sheet("", "", '<button class="btn" data-act="pairsDone" disabled>Дальше ' + kbd("Enter") + "</button>");
  }
  function pairTap(el) {
    const s = cur();
    const isL = el.dataset.pl !== undefined;
    const i = +(isL ? el.dataset.pl : el.dataset.pr);
    if (s.done.has(i)) return;
    app.querySelectorAll(isL ? "[data-pl]" : "[data-pr]").forEach((b) => b.classList.remove("sel"));
    el.classList.add("sel");
    if (isL) s.selL = i; else s.selR = i;
    if (s.selL === null || s.selR === null) return;
    const l = app.querySelector('[data-pl="' + s.selL + '"]'), r = app.querySelector('[data-pr="' + s.selR + '"]');
    if (s.selL === s.selR) { s.done.add(i); [l, r].forEach((b) => { b.classList.remove("sel"); b.classList.add("done"); b.disabled = true; }); }
    else { s.miss++; [l, r].forEach((b) => { b.classList.remove("sel"); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 320); }); }
    s.selL = null; s.selR = null;
    if (s.done.size === s.ps.length) { const b = sheetEl.querySelector('[data-act="pairsDone"]'); if (b) b.disabled = false; }
  }

  // Уточняющий вопрос
  function rFollow(s, head) {
    view(head + '<p class="kind">Уточняющий вопрос интервьюера</p><p class="hint">После ответа на «' + esc(plain(s.q.q)) + '» спрашивают:</p><p class="qtext">' +
      rich(s.q.f.q) + '</p><div id="ans"></div></div>');
    sheet("", "", '<button class="btn" data-act="revealFollow">Показать ответ ' + kbd("Enter") + "</button>");
  }
  function revealFollow() {
    document.getElementById("ans").innerHTML = '<div class="answer">' + rich(cur().q.f.a) + "</div>";
    sheet("", "", '<div class="row2"><button class="btn red" data-act="followBad">' + kbd("1") + ' Не справилась</button><button class="btn" data-act="followGood">' + kbd("2") + " Справилась</button></div>");
  }

  function check(giveUp) {
    const s = cur();
    if (s.checked) return;
    if (s.type === "choice") {
      if (s.sel === null) return;
      s.checked = true;
      const ok = s.opts[s.sel] === s.right;
      app.querySelectorAll(".opt").forEach((b, i) => { b.disabled = true; if (s.opts[i] === s.right) b.classList.add("ok"); else if (i === s.sel) b.classList.add("bad"); });
      result(s, ok, (ok ? "" : "<p>Правильно: <b>" + (s.mono ? "<code>" + esc(s.right) + "</code>" : s.rich ? rich(s.right) : esc(s.right)) + "</b></p>") + (s.explain ? (s.mono ? s.explain : "<p>" + s.explain + "</p>") : ""));
    } else if (s.type === "multi") {
      s.checked = true;
      const okSet = new Set(s.ok);
      let ok = true;
      app.querySelectorAll(".opt").forEach((b, i) => {
        b.disabled = true;
        const isOk = okSet.has(s.opts[i]), chosen = s.sel.has(i);
        if (isOk && chosen) b.classList.add("ok");
        else if (!isOk && chosen) { b.classList.add("bad"); ok = false; }
        else if (isOk && !chosen) { b.classList.add("missed"); ok = false; }
      });
      result(s, ok, ok ? "<p>Все верные выбраны.</p>" : "<p>Верные:</p><ul>" + s.ok.map((x) => "<li>" + rich(x) + "</li>").join("") + "</ul>");
    } else if (s.type === "order") {
      s.checked = true;
      const ok = s.picked.every((pi, n) => s.pool[pi].i === n);
      app.querySelectorAll(".chip").forEach((b) => { b.disabled = true; });
      result(s, ok, ok ? "<p>Последовательность верная.</p>" : s.code ? '<p>Правильно:</p><pre class="codeq"><code>' + esc(s.steps.join("\n")) + "</code></pre>" :
        "<p>Правильный порядок:</p><ol>" + s.steps.map((t) => "<li>" + rich(t) + "</li>").join("") + "</ol>");
    } else if (s.type === "input") {
      const inp = document.getElementById("typed");
      const v = giveUp ? "" : inp.value;
      if (!giveUp && !v.trim()) return;
      s.checked = true;
      const verdict = giveUp ? "bad" : checkTyped(v, s.answers);
      const ok = verdict !== "bad";
      inp.disabled = true; inp.classList.add(ok ? "ok" : "bad");
      const giveBtn = app.querySelector('[data-act="giveup"]'); if (giveBtn) giveBtn.remove();
      result(s, ok, (verdict === "exact" ? "" : "<p>Ответ: <b>" + (s.mono ? "<code>" + esc(s.show) + "</code>" : esc(s.show)) + "</b></p>") + (s.explain ? (s.mono ? s.explain : "<p>" + s.explain + "</p>") : ""), verdict === "close");
    } else if (s.type === "write") {
      const ed = document.getElementById("wcode");
      if (!giveUp && !ed.value.trim()) return;
      s.checked = true; ed.readOnly = true;
      const giveBtn = app.querySelector('[data-act="giveup"]'); if (giveBtn) giveBtn.remove();
      const solHtml = '<p class="mini">Эталон:</p><pre class="codeq"><code>' + esc(s.sol) + "</code></pre>";
      if (giveUp) { result(s, false, solHtml); return; }
      const r = checkWrite(ed.value, s.need);
      const list = '<ul class="tests">' + r.map((x) => '<li class="' + (x.ok ? "ok" : "bad") + '"><span>' + (x.ok ? "✓" : "✗") + "</span><div><code>" + esc(x.n.split("|")[0]) + "</code></div></li>").join("") + "</ul>";
      if (r.every((x) => x.ok)) { result(s, true, list + "<details><summary>Эталон</summary>" + solHtml + "</details>"); return; }
      ed.classList.add("bad");
      sheet("bad", '<p class="msg">Не хватает ' + r.filter((x) => !x.ok).length + " из " + r.length + '</p><div class="exp">' + list + solHtml + "</div>",
        '<div class="row2"><button class="btn ghost" data-act="writeAccept">' + kbd("1") + ' Засчитать: у меня верно</button><button class="btn red" data-act="writeBad">Дальше ' + kbd("Enter") + "</button></div>");
    }
  }
  const CHECK_BTN = '<button class="btn" data-act="check" disabled>Проверить ' + kbd("Enter") + "</button>";

  function finish() {
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    const acc = L.graded ? Math.round(L.correct / L.graded * 100) : 100;
    const done = Math.min(L.i, L.steps.length);
    const misses = uniq(L.misses.map((m) => m.id)).slice(0, 6).map((id) => {
      const it = ITEMS.find((x) => x.id === id); const r = it.ref;
      const label = it.kind === "qa" ? r.q : (r.term || r.q || r.x.replace(/⟦(.+?)⟧/, "…"));
      return "<li>" + rich(label) + "</li>";
    }).join("");
    view('<div class="wrap">' + topbar() + '<div class="done-hero"><div class="big">' + (acc >= 80 ? "🎉" : "💪") + "</div><h1>" + (L.deadline && done < L.steps.length ? "Время вышло" : "Урок пройден") +
      '</h1><p class="sub">' + esc(L.title) + " · упражнений: " + done + "</p></div>" +
      '<div class="stats"><div><b>+' + L.xp + "</b><span>опыта</span></div><div><b>" + acc + "%</b><span>точность</span></div><div><b>" + S.streak + "</b><span>дней подряд</span></div></div>" +
      (misses ? '<div class="card" style="margin:0 0 16px"><p class="kind">Подтянуть — уже в «Слабых местах»</p><ul class="keys">' + misses + "</ul></div>" : "") +
      (L.unit ? '<button class="btn" data-unit="' + L.unit + '">Ещё урок по теме</button><div style="height:14px"></div>' : "") +
      (L.deadline ? '<button class="btn" data-go="mix">Ещё ' + MIX_MINUTES + ' минут</button><div style="height:14px"></div>' : "") +
      '<button class="btn ghost" data-go="home">На главную</button></div>');
  }

  // ---------- прогресс ----------
  function progress() {
    const all = stats(ITEMS);
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(dayAgo(i));
    const max = Math.max(10, ...days.map((d) => S.hist[d] || 0));
    const wd = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
    const week = days.map((d) => { const v = S.hist[d] || 0; return '<div class="col"><span class="v">' + (v || "") + '</span><div class="b" style="height:' + (v / max * 80) + 'px"></div><span class="d">' + wd[new Date(d + "T12:00:00").getDay()] + "</span></div>"; }).join("");
    const rows = UNITS.map((u) => ({ u, s: stats(itemsOf(u.id)) }));
    const weakest = rows.filter((r) => r.s.ok + r.s.bad >= 5).sort((a, b) => a.s.acc - b.s.acc).slice(0, 3);
    // темы внутри разделов — чтобы видеть, что именно проседает
    const topicRow = (t) => { const ts = stats(ITEMS.filter((i) => i.ref.topic === t)); return '<span class="tp">' + esc(window.TOPICS[t]) + " · " + Math.round(ts.seen / Math.max(1, ts.total) * 100) + "%" + (ts.acc !== null ? " · " + ts.acc + "% верно" : "") + "</span>"; };
    view('<div class="wrap"><button class="back" data-go="home">← Назад</button><h1>Прогресс</h1>' +
      '<div class="pgrid"><div><b>' + all.seen + " / " + all.total + "</b><span>пройдено упражнений и вопросов</span></div>" +
      "<div><b>" + all.known + "</b><span>знаю — последний ответ верный</span></div>" +
      "<div><b>" + all.mastered + "</b><span>освоено — верно в 3+ сессиях</span></div>" +
      "<div><b>" + (all.acc === null ? "—" : all.acc + "%") + "</b><span>точность за всё время</span></div>" +
      "<div><b>" + solvedCount("sql") + " / " + CS.length + "</b><span>SQL-задач решено</span></div>" +
      "<div><b>" + solvedCount("py") + " / " + CP.length + "</b><span>Python-задач решено</span></div></div>" +
      '<div class="card" style="margin:0 0 18px"><p class="kind">Опыт за 7 дней · серия ' + S.streak + ' дн.</p><div class="week">' + week + "</div></div>" +
      (weakest.length ? '<div class="card" style="margin:0 0 18px"><p class="kind">Слабые темы</p>' + weakest.map((r) =>
        '<div class="urow"><div class="h"><span>' + r.u.icon + " " + esc(r.u.title) + "</span><span>" + r.s.acc + '%</span></div><button class="linkbtn" data-unit="' + r.u.id + '">Подтянуть →</button></div>').join("") + "</div>" : "") +
      '<div class="card"><p class="kind">По разделам</p>' + legend + rows.map((r) =>
        '<div class="urow"><div class="h"><span>' + r.u.icon + " " + esc(r.u.title) + '</span><span class="mini">' + Math.round(r.s.seen / r.s.total * 100) + "%</span></div>" +
        '<div class="n">пройдено ' + r.s.seen + " из " + r.s.total + " · знаю " + r.s.known + " · освоено " + r.s.mastered +
        (r.s.acc !== null ? " · точность " + r.s.acc + "%" : "") + (r.s.weak ? " · повторить " + r.s.weak : "") + "</div>" + stackBar(r.s) +
        (r.u.topics.length > 1 ? '<div class="topics">' + r.u.topics.map(topicRow).join("") + "</div>" : "") +
        '<button class="linkbtn" data-unit="' + r.u.id + '">Урок по разделу →</button></div>').join("") + "</div></div>");
  }

  // ---------- собеседование ----------
  let I = null;
  const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  function startInterview() {
    const items = ITEMS.filter((i) => i.kind === "qa");
    const weak = shuffle(items.filter((i) => isWeak(i.id))).slice(0, 4);
    const rest = shuffle(items.filter((i) => !weak.includes(i))).slice(0, 10 - weak.length);
    I = { qs: shuffle(weak.concat(rest)).map((i) => i.ref), i: 0, scores: [], timer: null, t0: 0, rec: null, chunks: [], audioUrl: null };
    iStep();
  }
  function stopTimer() { if (I && I.timer) { clearInterval(I.timer); I.timer = null; } }
  function stopRec() { if (I && I.rec && I.rec.state === "recording") I.rec.stop(); }
  function iStep() {
    stopTimer(); stopRec();
    if (I.i >= I.qs.length) { iFinish(); return; }
    if (I.audioUrl) { URL.revokeObjectURL(I.audioUrl); I.audioUrl = null; }
    I.rec = null;
    const q = I.qs[I.i];
    view('<div class="wrap"><div class="lessonbar"><button class="x" data-act="iquit" aria-label="Выйти">×</button><div class="prog"><i style="width:' +
      (I.i / I.qs.length * 100) + '%"></i></div></div><p class="kind">Вопрос ' + (I.i + 1) + " из " + I.qs.length + " · " + esc(unitById(q.u).title) +
      '</p><p class="qtext">' + rich(q.q) + '</p><div class="timer" id="timer">0:00</div><p class="hint" style="text-align:center">Цель — связный ответ за 30–60 секунд</p>' +
      (canRecord() ? '<button class="btn ghost" data-act="rec" id="recbtn">🎙️ Записать ответ</button>' : "") + '<div id="ians"></div></div>');
    sheet("", "", '<button class="btn" data-act="ireveal">Я ответила</button>');
    I.t0 = Date.now();
    I.timer = setInterval(() => {
      const sec = Math.floor((Date.now() - I.t0) / 1000);
      const el = document.getElementById("timer"); if (!el) return;
      el.textContent = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
      el.classList.toggle("over", sec > 60);
    }, 250);
  }
  async function toggleRec(btn) {
    if (I.rec && I.rec.state === "recording") { I.rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      I.chunks = []; I.rec = new MediaRecorder(stream);
      I.rec.ondataavailable = (e) => I.chunks.push(e.data);
      I.rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        I.audioUrl = URL.createObjectURL(new Blob(I.chunks, { type: I.rec.mimeType || "audio/webm" }));
        const b = document.getElementById("recbtn"); if (b) { b.textContent = "✅ Записано"; b.disabled = true; }
        const box = document.getElementById("audio");
        if (box) box.innerHTML = '<p class="hint" style="margin:10px 0 6px">Твой ответ:</p><audio controls src="' + I.audioUrl + '" style="width:100%"></audio>';
      };
      I.rec.start(); btn.textContent = "⏹️ Остановить запись";
    } catch (e) { btn.textContent = "Микрофон недоступен"; btn.disabled = true; }
  }
  function iReveal() {
    stopTimer();
    const q = I.qs[I.i];
    document.getElementById("ians").innerHTML = '<div id="audio"></div><div class="answer" style="margin-top:14px">' + rich(q.a) + "</div>" +
      '<div class="card"><p class="kind" style="margin-bottom:4px">Что ты сказала</p>' +
      q.k.map((k, i) => '<label class="check"><input type="checkbox" data-key="' + i + '"><span>' + rich(k) + "</span></label>").join("") + "</div>";
    stopRec();
    sheet("", "", '<button class="btn" data-act="inext">Дальше</button>');
    document.getElementById("ians").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function iNext() {
    const q = I.qs[I.i];
    const boxes = [...app.querySelectorAll("[data-key]")];
    const score = boxes.length ? boxes.filter((b) => b.checked).length / boxes.length : 0;
    I.scores.push({ q, score });
    grade(q.id, score >= 0.75 ? "good" : score >= 0.5 ? "ok" : "bad");
    addXp(Math.round(4 + score * 8));
    I.i++; iStep();
  }
  function iFinish() {
    stopTimer();
    const avg = Math.round(I.scores.reduce((a, s) => a + s.score, 0) / Math.max(1, I.scores.length) * 100);
    const list = I.scores.map((s) => '<div class="cs-item"><p class="cs-q">' + rich(s.q.q) + '</p><div class="bar"><i style="width:' + Math.round(s.score * 100) +
      '%;background:' + (s.score >= 0.75 ? "var(--green)" : s.score >= 0.5 ? "var(--amber)" : "var(--red)") + '"></i></div></div>').join("");
    view('<div class="wrap">' + topbar() + '<div class="done-hero"><div class="big">🎙️</div><h1>Собеседование пройдено</h1><p class="sub">В среднем ты назвала ' + avg +
      '% ключевых пунктов. Вопросы ниже 50% попали в «Слабые места».</p></div><div class="card">' + list +
      '</div><div style="height:16px"></div><button class="btn" data-go="interview">Ещё раз</button><div style="height:14px"></div><button class="btn ghost" data-go="home">На главную</button></div>');
  }

  // ---------- шпаргалка ----------
  let cheatTab = "qa";
  function cheat(tab) {
    if (tab) cheatTab = tab;
    view('<div class="wrap"><button class="back" data-go="home">← Назад</button><h1>Шпаргалка</h1>' +
      '<div class="tabs"><button data-tab="qa" class="' + (cheatTab === "qa" ? "on" : "") + '">Ответы</button><button data-tab="defs" class="' + (cheatTab === "defs" ? "on" : "") + '">Термины и параметры</button><button data-tab="code" class="' + (cheatTab === "code" ? "on" : "") + '">Код</button></div>' +
      '<input class="search" id="cs" type="search" placeholder="Поиск" aria-label="Поиск"><div id="cslist"></div></div>');
    drawCheat("");
    document.getElementById("cs").addEventListener("input", (e) => drawCheat(e.target.value));
  }
  function drawCheat(filter) {
    const f = filter.trim().toLowerCase();
    const html = UNITS.map((u) => {
      if (cheatTab === "code") {
        const cs = DR.filter((d) => d.u === u.id && (d.t === "code" || d.t === "write" || (d.t === "ord" && d.code)))
          .map((d) => ({ q: d.q, code: d.t === "code" ? codeFill(d.x) : d.t === "write" ? d.sol : d.s.join("\n") }))
          .filter((x) => !f || (x.q + " " + x.code).toLowerCase().includes(f));
        if (!cs.length) return "";
        return '<div class="card" style="margin:0 0 14px"><h2>' + u.icon + " " + esc(u.title) + "</h2>" +
          cs.map((x) => '<div class="cs-item"><p class="cs-q">' + rich(x.q) + '</p><pre class="codeq"><code>' + esc(x.code) + "</code></pre></div>").join("") + "</div>";
      }
      if (cheatTab === "defs") {
        const ds = defsOf(u.id).filter((d) => !f || plain(d.term + " " + d.d).toLowerCase().includes(f));
        if (!ds.length) return "";
        return '<div class="card" style="margin:0 0 14px"><h2>' + u.icon + " " + esc(u.title) + "</h2>" +
          ds.map((d) => '<div class="gl"><b>' + rich(d.term) + "</b><span>" + rich(d.d) + "</span></div>").join("") + "</div>";
      }
      const items = QA.filter((q) => q.u === u.id && (!f || plain(q.q + " " + q.a + " " + q.k.join(" ")).toLowerCase().includes(f)));
      if (!items.length) return "";
      return '<div class="card" style="margin:0 0 14px"><h2>' + u.icon + " " + esc(u.title) + "</h2>" + items.map((q) =>
        '<div class="cs-item"><p class="cs-q">' + rich(q.q) + '<span class="lvl">' + "●".repeat(q.l) + "</span></p><div>" + rich(q.a) + "</div>" +
        (q.c ? "<details><summary>Код</summary><pre><code>" + esc(q.c) + "</code></pre></details>" : "") + "</div>").join("") + "</div>";
    }).join("");
    document.getElementById("cslist").innerHTML = html || '<p class="sub">Ничего не нашлось.</p>';
  }

  // ---------- профиль ----------
  function profile() {
    const groups = uniq(FIELDS.map((f) => f.group));
    view('<div class="wrap"><button class="back" data-go="home">← Назад</button><h1>Профиль</h1>' +
      '<p class="sub">Эти значения подставляются в ответы и проверяются во «впиши ответ». Сейчас стоят значения из модели проекта — замени их на свои реальные. Хранятся только в этом браузере.</p>' +
      groups.map((g) => '<p class="group">' + esc(g) + "</p>" + FIELDS.filter((f) => f.group === g).map((f) =>
        '<div class="field"><label for="f-' + f.key + '">' + esc(f.label) + '</label><input id="f-' + f.key + '" data-field="' + f.key + '" value="' +
        esc(S.profile[f.key] !== undefined ? S.profile[f.key] : f.def) + '"></div>').join("")).join("") +
      '<div class="row2" style="margin-top:24px"><button class="btn ghost" data-act="resetProfile">Вернуть значения модели</button>' +
      '<button class="btn red" data-act="resetProgress">Сбросить прогресс</button></div></div>');
    app.querySelectorAll("[data-field]").forEach((inp) => inp.addEventListener("input", (e) => { S.profile[e.target.dataset.field] = e.target.value; save(); }));
  }
  function confirmTap(btn, label, fn) {
    if (btn.dataset.armed) { fn(); return; }
    const original = btn.textContent;
    btn.dataset.armed = "1"; btn.textContent = label;
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = original; } }, 4000);
  }

  // ---------- лайвкодинг ----------
  const CS = window.CODE_SQL || [], CP = window.CODE_PY || [], CDS = window.CODE_DATASETS || {};
  const TASKS = CS.map((t) => Object.assign({ lang: "sql" }, t)).concat(CP.map((t) => Object.assign({ lang: "py" }, t)));
  const taskById = (id) => TASKS.find((t) => t.id === id);
  const SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/";
  const PYO = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  const LVL = ["", "легко", "средне", "сложно"];
  let codeTab = "sql";
  let T = null; // открытая задача: { t, hints, failed }

  function dayNum() { return Math.floor(Date.parse(localDay() + "T00:00:00Z") / DAY); }
  function dailyTask() {
    const n = dayNum();
    const list = (n % 2 === 0 ? CS : CP);
    if (!list.length) return null;
    return taskById(list[Math.floor(n / 2) % list.length].id);
  }
  const cstate = (id) => (S.code[id] || (S.code[id] = {}));
  const solvedCount = (lang) => TASKS.filter((t) => t.lang === lang && S.code[t.id] && S.code[t.id].solved).length;

  // markdown-lite: абзацы, списки «- », `код`, **жирный**, блоки ```
  function inl(t) {
    let h = esc(t);
    h = h.replace(/`([^`]+)`/g, (m, c) => "<code>" + c + "</code>");
    h = h.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    return h;
  }
  function md(src) {
    return String(src || "").split("```").map((part, i) => {
      if (i % 2 === 1) return "<pre><code>" + esc(part.replace(/^[a-z]*\n/, "").replace(/\n$/, "")) + "</code></pre>";
      return part.split(/\n{2,}/).map((block) => {
        const lines = block.split("\n").filter((l) => l.trim() !== "");
        if (!lines.length) return "";
        let html = "", list = [], para = [];
        const flushP = () => { if (para.length) { html += "<p>" + inl(para.join(" ")) + "</p>"; para = []; } };
        const flushL = () => { if (list.length) { html += '<ul class="mdl">' + list.map((x) => "<li>" + inl(x) + "</li>").join("") + "</ul>"; list = []; } };
        lines.forEach((l) => { if (/^\s*- /.test(l)) { flushP(); list.push(l.replace(/^\s*- /, "")); } else { flushL(); para.push(l); } });
        flushP(); flushL();
        return html;
      }).join("");
    }).join("");
  }

  function dataTable(cols, rows, max) {
    const lim = max || 60;
    const body = rows.slice(0, lim).map((r) => "<tr>" + r.map((v) => v === null || v === undefined ? '<td class="nul">NULL</td>' : "<td>" + esc(v) + "</td>").join("") + "</tr>").join("");
    return '<div class="rt"><table><thead><tr>' + cols.map((c) => "<th>" + esc(c) + "</th>").join("") + "</tr></thead><tbody>" + body + "</tbody></table></div>" +
      (rows.length > lim ? '<p class="mini">… ещё ' + (rows.length - lim) + " строк</p>" : "");
  }

  // ---------- экран списка ----------
  function codeList(tab) {
    if (tab) codeTab = tab;
    const dt = dailyTask();
    const list = TASKS.filter((t) => t.lang === codeTab);
    const rows = list.map((t) => {
      const st = S.code[t.id] || {};
      return '<button class="unit task-row" data-task="' + t.id + '"><span class="ic">' + (st.solved ? "✅" : (t.lang === "sql" ? "🗄️" : "🐍")) + "</span><span>" +
        '<span class="t">' + esc(t.title) + "</span>" + (dt && dt.id === t.id ? '<span class="tag today-tag">сегодня</span>' : "") +
        '<div class="p">' + LVL[t.level] + " · " + t.tags.map(esc).join(", ") + "</div></span></button>";
    }).join("");
    view('<div class="wrap"><button class="back" data-go="home">← Назад</button><h1>Лайвкодинг</h1>' +
      '<p class="sub">Задачи, которые чаще всего дают на техническом собеседовании дата-инженера. Решай в редакторе, проверка автоматическая. Решено: SQL ' +
      solvedCount("sql") + " из " + CS.length + ", Python " + solvedCount("py") + " из " + CP.length + ".</p>" +
      (dt ? '<button class="btn big" data-task="' + dt.id + '">🗓️ Задача дня: ' + esc(dt.title) + '<span class="s">' + (dt.lang === "sql" ? "SQL" : "Python") + " · " + LVL[dt.level] + "</span></button><div style=\"height:18px\"></div>" : "") +
      '<div class="tabs"><button data-ctab="sql" class="' + (codeTab === "sql" ? "on" : "") + '">SQL</button><button data-ctab="py" class="' + (codeTab === "py" ? "on" : "") + '">Python</button></div>' +
      '<div class="path">' + rows + "</div></div>");
  }

  // ---------- экран задачи ----------
  function openTask(id) {
    const t = taskById(id); if (!t) return codeList();
    T = { t, hints: 0, failed: 0 };
    const st = S.code[id] || {};
    const dt = dailyTask();
    const draft = st.draft !== undefined ? st.draft : (t.lang === "sql" ? "-- пиши запрос здесь\nSELECT " : t.starter);
    const tables = t.lang === "sql" ? '<details class="tables" open><summary>Таблицы (' + t.data.length + ")</summary>" +
      t.data.map((n) => { const d = CDS[n]; return '<p class="tname"><code>' + esc(n) + "</code> " + d.cols.map((c) => esc(c[0])).join(", ") + "</p>" + dataTable(d.cols.map((c) => c[0]), d.rows, 20); }).join("") + "</details>" : "";
    view('<div class="wrap wide"><button class="back" data-go="code">← Все задачи</button>' +
      '<p class="kind">' + (t.lang === "sql" ? "SQL" : "Python") + " · " + LVL[t.level] + (dt && dt.id === t.id ? " · задача дня" : "") + (st.solved ? " · ✅ решена" : "") + "</p>" +
      "<h1>" + esc(t.title) + '</h1><div class="card md">' + md(t.prompt) + "</div>" + tables +
      (t.lang === "sql" ? '<p class="mini dialect">Запросы выполняет SQLite прямо в браузере. Даты — строки: месяц через <code>strftime(\'%Y-%m\', d)</code>, разница дней — <code>julianday(a) - julianday(b)</code>. Варианты для PostgreSQL и ClickHouse — в разборе.</p>' :
        '<p class="mini dialect">Код выполняет Python 3.12 (Pyodide) прямо в браузере, первый запуск загружает около 10 МБ. Бесконечный цикл подвесит вкладку — тогда перезагрузи страницу, черновик сохранится.</p>') +
      '<textarea id="code" class="code-ed" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Редактор кода">' + esc(draft) + "</textarea>" +
      '<div class="row2 code-btns"><button class="btn ghost" data-act="runCode">▶ Запустить</button><button class="btn" data-act="checkCode">✓ Проверить</button></div>' +
      '<p class="mini">Ctrl + Enter — запустить.</p><div id="out" aria-live="polite"></div>' +
      '<div class="row2 code-btns"><button class="btn ghost" data-act="hint" id="hintBtn">💡 Подсказка</button><button class="btn ghost" data-act="showSol">📖 Решение и разбор</button></div>' +
      '<div id="hints"></div><div id="sol"></div></div>');
    const ed = document.getElementById("code");
    let tm = null;
    ed.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { cstate(id).draft = ed.value; save(); }, 400); });
    ed.addEventListener("keydown", (e) => {
      if (e.key === "Tab") { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText("    ", s, ed.selectionEnd, "end"); }
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runCode(false); }
    });
    updHintBtn();
  }
  function updHintBtn() {
    const b = document.getElementById("hintBtn"); if (!b || !T) return;
    const n = T.t.hints.length;
    b.textContent = T.hints >= n ? "💡 Подсказки кончились" : "💡 Подсказка " + (T.hints + 1) + " из " + n;
    b.disabled = T.hints >= n;
  }
  function showHint() {
    if (!T || T.hints >= T.t.hints.length) return;
    T.hints++;
    document.getElementById("hints").innerHTML = T.t.hints.slice(0, T.hints).map((h, i) => '<div class="tip hintbox"><b>Подсказка ' + (i + 1) + ".</b> " + inl(h) + "</div>").join("");
    updHintBtn();
  }
  function followHtml(t) {
    return (t.follow || []).length ? '<h2 style="margin-top:18px">Что спросят дальше</h2>' + t.follow.map((f) =>
      '<details class="fq"><summary>' + inl(f.q) + '</summary><div class="md">' + md(f.a) + "</div></details>").join("") : "";
  }
  function showSol() {
    if (!T) return;
    const t = T.t;
    document.getElementById("sol").innerHTML = '<div class="card sol"><p class="kind">Эталонное решение</p><pre><code>' + esc(t.solution) + "</code></pre>" +
      '<button class="linkbtn" data-act="useSol">Вставить в редактор</button><h2 style="margin-top:14px">Разбор</h2><div class="md">' + md(t.explain) + "</div>" + followHtml(t) + "</div>";
    document.getElementById("sol").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function useSol() { const ed = document.getElementById("code"); if (ed && T) { ed.value = T.t.solution; cstate(T.t.id).draft = ed.value; save(); } }

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Не загрузился " + src)); document.head.appendChild(s); });
  }
  let sqlP = null, pyP = null;
  function getSQL() {
    if (!sqlP) { sqlP = loadScript(SQLJS + "sql-wasm.js").then(() => window.initSqlJs({ locateFile: (f) => SQLJS + f })); sqlP.catch(() => { sqlP = null; }); }
    return sqlP;
  }
  const PY_RUNNER = [
    "import json, io, contextlib, traceback",
    "def __run(code, setup, tests, run_tests):",
    "    ns = {'__name__': '__main__'}",
    "    out = io.StringIO()",
    "    res = {'stdout': '', 'error': None, 'tests': []}",
    "    def fmt(e):",
    "        tb = traceback.extract_tb(e.__traceback__)",
    "        line = next((f.lineno for f in reversed(tb) if f.filename == '<code>'), None)",
    "        return type(e).__name__ + ': ' + str(e) + (' (строка ' + str(line) + ')' if line else '')",
    "    try:",
    "        with contextlib.redirect_stdout(out):",
    "            exec(compile(code, '<code>', 'exec'), ns)",
    "    except Exception as e:",
    "        res['error'] = fmt(e)",
    "    if res['error'] is None and run_tests:",
    "        if setup:",
    "            try:",
    "                with contextlib.redirect_stdout(out):",
    "                    exec(compile(setup, '<setup>', 'exec'), ns)",
    "            except Exception as e:",
    "                res['error'] = 'Ошибка при подготовке теста — проверь сигнатуру: ' + fmt(e)",
    "        if res['error'] is None:",
    "            for expr, exp in tests:",
    "                item = {'expr': expr, 'expect': exp}",
    "                try:",
    "                    with contextlib.redirect_stdout(out):",
    "                        got = eval(compile(expr, '<test>', 'eval'), ns)",
    "                    item['got'] = repr(got)[:300]",
    "                    item['ok'] = bool(got == eval(exp, ns))",
    "                except Exception as e:",
    "                    item['ok'] = False",
    "                    item['got'] = type(e).__name__ + ': ' + str(e)",
    "                res['tests'].append(item)",
    "    res['stdout'] = out.getvalue()[-3000:]",
    "    return json.dumps(res, ensure_ascii=False)"
  ].join("\n");
  function getPy() {
    if (!pyP) {
      pyP = loadScript(PYO + "pyodide.js").then(() => window.loadPyodide({ indexURL: PYO })).then((py) => { py.runPython(PY_RUNNER); return py; });
      pyP.catch(() => { pyP = null; });
    }
    return pyP;
  }

  // числа сравниваем с точностью до десятых: ROUND(…,1) и ROUND(…,2) у пользователя не должны давать «ошибку»
  function cellKey(v) {
    if (v === null || v === undefined) return "∅";
    if (typeof v === "number") return String(parseFloat(v.toFixed(1)));
    const n = Number(v);
    if (String(v).trim() !== "" && !isNaN(n) && /^-?\d+(\.\d+)?$/.test(String(v).trim())) return String(parseFloat(n.toFixed(1)));
    return String(v);
  }
  function compareSql(a, b, ordered) {
    if (a.columns.length !== b.columns.length) return "Колонок у тебя " + a.columns.length + ", а нужно " + b.columns.length + ".";
    if (a.values.length !== b.values.length) return "Строк у тебя " + a.values.length + ", а нужно " + b.values.length + ".";
    let ra = a.values.map((r) => r.map(cellKey).join("\u0001")), rb = b.values.map((r) => r.map(cellKey).join("\u0001"));
    if (!ordered) { ra = ra.slice().sort(); rb = rb.slice().sort(); }
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) {
      if (ordered && ra.slice().sort().join("\u0002") === rb.slice().sort().join("\u0002")) return "Строки верные, но порядок другой — здесь сортировка важна.";
      return "Значения отличаются от ожидаемых. Сравни с эталонным результатом.";
    }
    return null;
  }
  function execSql(SQL, t, code) {
    const db = new SQL.Database();
    try {
      t.data.forEach((n) => {
        const d = CDS[n];
        db.run("CREATE TABLE " + n + " (" + d.cols.map((c) => c[0] + " " + c[1]).join(", ") + ")");
        const st = db.prepare("INSERT INTO " + n + " VALUES (" + d.cols.map(() => "?").join(",") + ")");
        d.rows.forEach((r) => st.run(r)); st.free();
      });
      const res = db.exec(code);
      return { res: res.length ? res[res.length - 1] : { columns: [], values: [] } };
    } catch (e) { return { error: e.message || String(e) }; }
    finally { db.close(); }
  }

  function outBox(cls, html) { const o = document.getElementById("out"); if (o) o.innerHTML = '<div class="out ' + cls + '">' + html + "</div>"; }
  function onSolved() {
    const t = T.t, st = cstate(t.id);
    const first = !st.solved;
    st.solved = true; st.at = localDay();
    if (first) { const dt = dailyTask(); addXp(dt && dt.id === t.id ? 30 : 20); } else save();
    return first;
  }
  function successHtml(first) {
    return '<p class="msg">✅ Верно!' + (first ? " +" + ((dailyTask() || {}).id === T.t.id ? 30 : 20) + " опыта" : "") + "</p>" +
      '<details open><summary>Разбор и что спросят дальше</summary><div class="md">' + md(T.t.explain) + "</div>" + followHtml(T.t) + "</details>";
  }

  async function runCode(check) {
    if (!T) return;
    const t = T.t, code = document.getElementById("code").value;
    cstate(t.id).draft = code; save();
    if (t.lang === "sql") {
      outBox("wait", "Запускаю SQLite…");
      let SQL;
      try { SQL = await getSQL(); } catch (e) { outBox("bad", "<p class=\"msg\">Не загрузился движок SQL</p><p>Нужен интернет для первой загрузки sql.js с cdnjs.cloudflare.com. Решение и разбор доступны и без него.</p>"); return; }
      const r = execSql(SQL, t, code);
      if (r.error) { T.failed++; outBox("bad", '<p class="msg">Ошибка в запросе</p><pre><code>' + esc(r.error) + "</code></pre>"); return; }
      const table = r.res.columns.length ? dataTable(r.res.columns, r.res.values) : '<p class="mini">Запрос не вернул строк.</p>';
      if (!check) { outBox("info", '<p class="mini">Результат: ' + r.res.values.length + " строк</p>" + table); return; }
      const exp = execSql(SQL, t, t.solution).res;
      const why = compareSql(r.res, exp, t.ordered);
      if (!why) { const first = onSolved(); outBox("good", successHtml(first) + '<p class="mini">Твой результат:</p>' + table); return; }
      T.failed++;
      outBox("bad", '<p class="msg">Пока не совпадает</p><p>' + esc(why) + "</p>" + '<p class="mini">Твой результат:</p>' + table +
        '<details><summary>Показать ожидаемый результат</summary>' + dataTable(exp.columns, exp.values) + "</details>" +
        (T.failed >= 2 && T.hints < T.t.hints.length ? '<p class="mini">Застряла? Возьми подсказку ниже.</p>' : ""));
      return;
    }
    outBox("wait", pyP ? "Выполняю…" : "Загружаю Python — первый раз это 5–20 секунд…");
    let py;
    try { py = await getPy(); } catch (e) { outBox("bad", "<p class=\"msg\">Не загрузился Python</p><p>Нужен интернет для первой загрузки Pyodide с cdn.jsdelivr.net. Решение и разбор доступны и без него.</p>"); return; }
    let res;
    try {
      const fn = py.globals.get("__run");
      const tests = py.toPy(t.tests);
      res = JSON.parse(fn(code, t.setup || "", tests, !!check));
      tests.destroy(); fn.destroy();
    } catch (e) { outBox("bad", '<p class="msg">Ошибка выполнения</p><pre><code>' + esc(String(e.message || e).slice(-800)) + "</code></pre>"); return; }
    const so = res.stdout ? '<p class="mini">Вывод print:</p><pre><code>' + esc(res.stdout) + "</code></pre>" : "";
    if (res.error) { T.failed++; outBox("bad", '<p class="msg">Ошибка</p><pre><code>' + esc(res.error) + "</code></pre>" + so); return; }
    if (!check) { outBox("info", (so || '<p class="mini">Код выполнился без ошибок. Для вывода используй print() или нажми «Проверить».</p>')); return; }
    const okAll = res.tests.length && res.tests.every((x) => x.ok);
    const list = '<ul class="tests">' + res.tests.map((x) => '<li class="' + (x.ok ? "ok" : "bad") + '"><span>' + (x.ok ? "✓" : "✗") + "</span><div><code>" + esc(x.expr) + "</code>" +
      (x.ok ? "" : '<div class="mini">ожидалось <code>' + esc(x.expect) + "</code>, получено <code>" + esc(x.got) + "</code></div>") + "</div></li>").join("") + "</ul>";
    if (okAll) { const first = onSolved(); outBox("good", successHtml(first) + list + so); return; }
    T.failed++;
    outBox("bad", '<p class="msg">Тесты: ' + res.tests.filter((x) => x.ok).length + " из " + res.tests.length + "</p>" + list + so +
      (T.failed >= 2 && T.hints < T.t.hints.length ? '<p class="mini">Застряла? Возьми подсказку ниже.</p>' : ""));
  }

  // ---------- навигация ----------
  function go(name) {
    stopTimer(); stopRec();
    if (clockTimer && name !== "mix") { clearInterval(clockTimer); clockTimer = null; }
    ({ home, review: startReview, interview: startInterview, cheat: () => cheat(), progress, profile, mix: startMix, code: () => codeList() })[name]();
  }
  const actions = {
    reveal: revealFlash, revealFollow,
    followGood: () => { const s = cur(); if (!L.gradedIds.has(s.id)) { grade(s.id, "good"); L.gradedIds.add(s.id); } give(8); next(); },
    followBad: () => { const s = cur(); grade(s.id, "bad"); L.gradedIds.add(s.id); L.misses.push(s); give(2); next(); },
    check: () => check(false), giveup: () => check(true), next,
    pairsDone: () => { const s = cur(); give(Math.max(2, 10 - s.miss * 2)); next(); },
    writeAccept: () => { const s = cur(); L.graded++; L.correct++; record(s, true); give(15); next(); },
    writeBad: () => { const s = cur(); L.graded++; record(s, false); give(2); next(); },
    quit: () => { if (L && L.graded) finish(); else go("home"); },
    iquit: () => go("home"),
    rec: (btn) => toggleRec(btn), ireveal: iReveal, inext: iNext,
    hideTip: () => { S.tipHidden = true; save(); home(); },
    runCode: () => runCode(false), checkCode: () => runCode(true), hint: showHint, showSol, useSol,
    resetProfile: (btn) => confirmTap(btn, "Нажми ещё раз", () => { S.profile = {}; save(); profile(); }),
    resetProgress: (btn) => confirmTap(btn, "Нажми ещё раз", () => { Object.assign(S, { xp: 0, streak: 0, last: null, day: null, dayXp: 0, hist: {}, cards: {}, code: {} }); save(); home(); })
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("button");
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (d.go) return go(d.go);
    if (d.task) return openTask(d.task);
    if (d.ctab) return codeList(d.ctab);
    if (d.unit) return startUnit(+d.unit);
    if (d.tab) return cheat(d.tab);
    if (d.opt !== undefined) return pickOpt(+d.opt, el);
    if (d.rate) return rate(d.rate);
    if (d.pl !== undefined || d.pr !== undefined) return pairTap(el);
    if (d.oi !== undefined) { cur().picked.push(+d.oi); return drawOrder(); }
    if (d.ou !== undefined) { cur().picked.splice(+d.ou, 1); return drawOrder(); }
    if (d.act && actions[d.act]) actions[d.act](el);
  });
  // ---------- клавиатура ----------
  // Enter — главная кнопка внизу (проверить / дальше / показать ответ); 1–9 — варианты; Backspace — отменить шаг порядка
  const PRIMARY = ["next", "writeBad", "check", "reveal", "revealFollow", "pairsDone", "ireveal", "inext"];
  function clickPrimary() {
    if (!sheetEl) return false;
    for (const a of PRIMARY) {
      const b = sheetEl.querySelector('[data-act="' + a + '"]');
      if (b && !b.disabled) { b.click(); return true; }
    }
    return false;
  }
  function lessonKey(e) {
    if (!L || !app.querySelector('[data-act="quit"]')) return false;
    const s = cur(); if (!s) return false;
    const n = /^[1-9]$/.test(e.key) ? +e.key : 0;
    if (e.key === "Backspace" && s.type === "order" && !s.checked && s.picked.length) { s.picked.pop(); drawOrder(); return true; }
    if (!n) return false;
    if (sheetEl && sheetEl.querySelector("[data-rate]")) { const r = ["bad", "ok", "good"][n - 1]; if (r) rate(r); return true; }
    if (sheetEl && sheetEl.querySelector('[data-act="followGood"]')) { if (n === 1) actions.followBad(); if (n === 2) actions.followGood(); return true; }
    if (sheetEl && sheetEl.querySelector('[data-act="writeAccept"]')) { if (n === 1) actions.writeAccept(); return true; }
    if ((s.type === "choice" || s.type === "multi") && !s.checked) { const b = app.querySelectorAll(".opt")[n - 1]; if (b) pickOpt(n - 1, b); return true; }
    if (s.type === "order" && !s.checked) { const b = app.querySelectorAll("[data-oi]")[n - 1]; if (b) b.click(); return true; }
    if (s.type === "pairs") { const b = n <= 4 ? app.querySelectorAll("[data-pl]")[n - 1] : app.querySelectorAll("[data-pr]")[n - 5]; if (b && !b.disabled) pairTap(b); return true; }
    return false;
  }
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey && e.key !== "Enter") return;
    const a = document.activeElement;
    const tag = a && a.tagName;
    if (a && a.id === "wcode") {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey || (L && cur() && cur().checked))) { e.preventDefault(); clickPrimary(); }
      return;
    }
    if (a && a.id === "typed") {
      if (e.key === "Enter") { e.preventDefault(); if (!cur().checked) check(false); else clickPrimary(); }
      return;
    }
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.ctrlKey) return;
    if (e.key === "Enter" || (e.key === " " && sheetEl && sheetEl.querySelector('[data-act="reveal"],[data-act="revealFollow"]'))) {
      if (clickPrimary()) e.preventDefault();
      return;
    }
    if (lessonKey(e)) e.preventDefault();
  });

  home();
})();

