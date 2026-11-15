/* =====================================================================
   Card table — a review game for Backend from Zero
   A question card lands on the table; you get a hand of answer cards.
   Drag the right one onto the table (or tap it, then tap the table).
   ===================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) { if (k === null || k === undefined || k === false) continue; e.append(k.nodeType ? k : document.createTextNode(String(k))); }
    return e;
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('bfz:cards:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bfz:cards:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  // ---------------------------------------------------------------- decks
  // q: question · code: optional code, "____" is where the card goes · cards: choices · a: index of the right one · why: explanation
  const DECKS = [
    { id: 'js', title: 'JavaScript basics', chapter: 'Chapter 1', color: '#3FBC7B', icon: '🟨', qs: [
      { q: 'Which keyword makes a box that can **not** get a new value?', cards: ['const', 'let', 'var', 'function'], a: 0, why: '`const` keeps the same value forever. Use `let` only when the value will change.' },
      { q: 'What does this print?', code: "console.log('5' === 5);", cards: ['false', 'true', "'5'", 'an error'], a: 0, why: "`'5'` is text and `5` is a number. `===` checks the type too, so it's `false`." },
      { q: 'Turn the text from the URL into a number:', code: 'const id = ____(req.params.id);', cards: ['Number', 'String', 'toNumber', 'parse'], a: 0, why: '`Number("3")` gives the number `3`. Everything from a URL is text.' },
      { q: 'Find the **first** admin:', code: "const admin = users.____(u => u.role === 'admin');", cards: ['find', 'filter', 'map', 'push'], a: 0, why: '`find` gives the first match. `filter` would give an array of *all* matches.' },
      { q: 'Take `username` out of the body:', code: 'const ____ = req.body;', cards: ['{ username }', '[username]', 'username()', '"username"'], a: 0, why: 'Curly braces destructure an object by key name: `const { username } = req.body`.' },
      { q: 'What does this print?', code: 'const nums = [5, 12, 8];\nconsole.log(nums[0]);', cards: ['5', '12', '8', 'undefined'], a: 0, why: 'Array positions start at 0, so `nums[0]` is the first item: `5`.' },
      { q: 'Run this part only if something fails:', code: 'try {\n  riskyThing();\n} ____ (error) {\n  console.log(error.message);\n}', cards: ['catch', 'else', 'finally', 'error'], a: 0, why: '`try { … } catch (error) { … }` — the catch block runs when the try block throws.' },
    ] },
    { id: 'web', title: 'How the web works', chapter: 'Chapter 2', color: '#6A9BF2', icon: '🌍', qs: [
      { q: 'A user wants to **change** their email. Which method?', cards: ['PUT', 'GET', 'POST', 'DELETE'], a: 0, why: 'Update = `PUT` (or `PATCH`). `POST` creates, `GET` only reads.' },
      { q: 'A new user was saved. Which status code?', cards: ['201', '200', '400', '404'], a: 0, why: '`201 Created` — something new was made.' },
      { q: 'Someone logs in with the **wrong password**.', cards: ['401', '400', '404', '500'], a: 0, why: '`401 Unauthorized` = wrong login details.' },
      { q: 'Your MySQL server crashed, so the query failed.', cards: ['500', '400', '404', '200'], a: 0, why: '`5xx` = the server\'s own fault. The client did nothing wrong.' },
      { q: 'Someone registers with an email that already exists.', cards: ['409', '400', '401', '201'], a: 0, why: '`409 Conflict` = it already exists.' },
      { q: 'Which one is valid JSON?', cards: ['{ "name": "sara" }', "{ name: 'sara' }", "{ 'name': 'sara' }", '{ "name": "sara", }'], a: 0, why: 'JSON needs double quotes on keys and text, and no comma after the last item.' },
      { q: 'In `http://localhost:5000/users/3`, what is `5000`?', cards: ['the port', 'the path', 'the route parameter', 'the query string'], a: 0, why: 'The port is the "door" your server listens at.' },
    ] },
    { id: 'express', title: 'Express', chapter: 'Chapters 3–4', color: '#A88BF5', icon: '🚂', qs: [
      { q: 'Answer **GET** /hello:', code: "app.____('/hello', (req, res) => {\n  res.json({ message: 'Hello' });\n});", cards: ['get', 'post', 'listen', 'use'], a: 0, why: '`app.get(path, function)` adds a route for GET requests.' },
      { q: 'Without this line, `req.body` is undefined:', code: 'app.use(express.____());', cards: ['json', 'body', 'parse', 'read'], a: 0, why: '`express.json()` reads the JSON body into `req.body`.' },
      { q: 'Answer with a 404:', code: "res.____(404).json({ message: 'Not found' });", cards: ['status', 'code', 'send', 'error'], a: 0, why: '`res.status(code)` sets the status, then `.json(...)` sends the body.' },
      { q: 'For `GET /users/7`, where is the `7`?', cards: ['req.params.id', 'req.body.id', 'req.query.id', 'res.id'], a: 0, why: 'A `:id` in the route path ends up in `req.params.id` — as text!' },
      { q: 'What is the full URL?', code: "app.use('/users', userRouter);\nuserRouter.get('/:id', getUser);\n// full URL: ____", cards: ['/users/:id', '/:id', '/users', '/:id/users'], a: 0, why: 'The prefix from `app.use` + the router path.' },
      { q: 'Share the function with other files:', code: 'module.____ = { retrieveAllUsers };', cards: ['exports', 'export', 'share', 'require'], a: 0, why: '`module.exports` is what a file gives away; `require` takes it.' },
      { q: 'Why `return` before an early `res.status(...)`?', cards: ['One request = one response: stop the function', 'It makes the server faster', 'Express needs it to start', 'So the response is sent twice'], a: 0, why: 'Without `return`, the code keeps going and tries to answer again: "Cannot set headers after they are sent".' },
    ] },
    { id: 'async', title: 'Async & MySQL', chapter: 'Chapter 5', color: '#F2B33D', icon: '⏳', qs: [
      { q: 'Wait for the database:', code: "const [trips] = ____ db.query('SELECT * FROM TRIPS');", cards: ['await', 'async', 'return', 'wait'], a: 0, why: '`await` waits for the promise and gives you the real result.' },
      { q: 'You forgot `await`. What do you get?', cards: ['Promise { <pending> }', 'the rows', 'an error right away', 'an empty array'], a: 0, why: 'Without `await` you get the promise itself — the "ticket", not the food.' },
      { q: 'Allow `await` inside this function:', code: '____ function retrieveAllTrips(req, res) {\n  const [trips] = await db.query(...);\n}', cards: ['async', 'await', 'const', 'return'], a: 0, why: '`await` only works inside a function marked `async`.' },
      { q: 'Put the value in safely:', code: "db.query('SELECT * FROM TRIPS WHERE ID = ____', [id]);", cards: ['?', '${id}', 'id', ':id'], a: 0, why: 'The `?` placeholder is filled safely by MySQL from the array.' },
      { q: 'After an INSERT, which gives the new row\'s id?', cards: ['result.insertId', 'result.affectedRows', 'rows[0].ID', 'req.params.id'], a: 0, why: '`const [result] = await db.query(INSERT…)` → `result.insertId`.' },
      { q: 'Where does `DB_PASSWORD` belong?', cards: ['.env (listed in .gitignore)', 'db.js', 'package.json', 'README.md'], a: 0, why: 'Secrets go in `.env`, which is never uploaded.' },
      { q: 'This must run **before** createPool:', code: 'dotenv.____();', cards: ['config', 'load', 'start', 'env'], a: 0, why: '`dotenv.config()` loads `.env` into `process.env`.' },
    ] },
    { id: 'sql', title: 'SQL', chapter: 'Chapters 6 & 8', color: '#3DC6D2', icon: '🗄️', qs: [
      { q: 'Only the trips in Italy:', code: "SELECT * FROM TRIPS ____ COUNTRY = 'Italy';", cards: ['WHERE', 'IF', 'WHEN', 'FILTER'], a: 0, why: '`WHERE` keeps only the rows that match.' },
      { q: 'Most expensive first:', code: 'SELECT * FROM TRIPS ORDER BY COST ____;', cards: ['DESC', 'ASC', 'UP', 'BIG'], a: 0, why: '`DESC` = big to small. `ASC` = small to big.' },
      { q: 'Add a new trip:', code: "INSERT ____ TRIPS (DESTINATION, COUNTRY, COST)\nVALUES ('Lisbon', 'Portugal', 780);", cards: ['INTO', 'TO', 'IN', 'ON'], a: 0, why: '`INSERT INTO table (columns) VALUES (values)`.' },
      { q: 'What does `UPDATE TRIPS SET COST = 0;` do?', cards: ['Every trip now costs 0', 'Only the first trip changes', 'Nothing — it is an error', 'Only the last trip changes'], a: 0, why: 'No `WHERE` = every single row. Always write the WHERE first!' },
      { q: 'One account per email:', code: 'EMAIL VARCHAR(255) ____ NOT NULL', cards: ['UNIQUE', 'PRIMARY', 'DEFAULT', 'KEY'], a: 0, why: '`UNIQUE` refuses duplicates (MySQL says `ER_DUP_ENTRY`).' },
      { q: 'Every trip, even ones nobody reviewed:', code: 'SELECT t.DESTINATION, r.RATING\nFROM TRIPS AS t\n____ REVIEWS AS r ON t.ID = r.TRIP_ID;', cards: ['LEFT JOIN', 'INNER JOIN', 'WHERE', 'GROUP BY'], a: 0, why: '`LEFT JOIN` keeps every row of the left table; missing ratings become NULL.' },
      { q: 'One row per country:', code: 'SELECT COUNTRY, COUNT(*) FROM TRIPS ____ COUNTRY;', cards: ['GROUP BY', 'ORDER BY', 'WHERE', 'JOIN'], a: 0, why: '`GROUP BY` puts rows with the same country together.' },
    ] },
    { id: 'security', title: 'Security & cookies', chapter: 'Chapters 7–8', color: '#F07AA8', icon: '🛡️', qs: [
      { q: 'Store passwords safely:', code: 'const hashed = await bcrypt.____(password, 12);', cards: ['hash', 'compare', 'encrypt', 'save'], a: 0, why: '`bcrypt.hash` turns the password into a hash that can\'t be turned back.' },
      { q: 'How do you check a typed password at login?', cards: ['bcrypt.compare(typed, user.PASSWORD)', 'typed === user.PASSWORD', 'bcrypt.hash(typed) === user.PASSWORD', 'decrypt the saved password'], a: 0, why: 'Hashes are different every time, so only `bcrypt.compare` can check them.' },
      { q: 'Why is this dangerous?', code: "`UPDATE USERS SET USERNAME = '${name}'`", cards: ['SQL injection: the user\'s text becomes SQL', 'It is slow', 'Strings need double quotes', 'It isn\'t dangerous'], a: 0, why: 'A quote in their text closes your string — the rest becomes their SQL. Use `?`.' },
      { q: 'Wrong email *or* wrong password — what do you answer?', cards: ['The same: "Invalid email or password."', '"Email not found"', '"Wrong password for sara"', 'Nothing'], a: 0, why: 'Different messages would tell attackers which emails have accounts.' },
      { q: 'Fill `req.cookies`:', code: 'app.use(____());', cards: ['cookieParser', 'express.json', 'cookies', 'readCookies'], a: 0, why: '`cookie-parser` reads the Cookie header into `req.cookies`.' },
      { q: '`maxAge: 24 * 60 * 60 * 1000` lasts…', cards: ['1 day', '1 hour', '24 seconds', '24 minutes'], a: 0, why: 'Milliseconds: ×1000 = 1 s, ×60 = 1 min, ×60 = 1 h, ×24 = 1 day.' },
      { q: 'Which one should **never** be sent to the client?', cards: ['the PASSWORD hash', 'the USERNAME', 'the DESTINATION', 'the status code'], a: 0, why: 'Select only the columns you need — never the password, not even hashed.' },
    ] },
  ];

  // ---------------------------------------------------------------- game
  function init() {
    const root = $('#cards');
    if (!root) return;
    let deck = null, order = [], qi = 0, score = 0, streak = 0, tries = 0, selected = null, busy = false;

    function home() {
      root.innerHTML = '';
      root.append(h('p', { class: 'ct-intro' }, 'Pick a deck. A question card lands on the table — drag the right answer card onto it (or tap a card, then tap the table).'));
      const grid = h('div', { class: 'ct-decks' });
      DECKS.forEach(d => {
        const best = store.get('best:' + d.id, null);
        grid.append(h('button', { class: 'ct-deck', style: { '--deck': d.color }, onclick: () => start(d) },
          h('span', { class: 'ct-deck-icon' }, d.icon),
          h('span', { class: 'ct-deck-ch' }, d.chapter),
          h('b', null, d.title),
          h('span', { class: 'ct-deck-meta' }, `${d.qs.length} cards`),
          h('span', { class: 'ct-deck-stars' }, best ? '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) + `  ${best.score} pts` : 'not played yet')));
      });
      root.append(grid);
    }

    function start(d) {
      deck = d; order = shuffle(d.qs.map((_, i) => i)); qi = 0; score = 0; streak = 0;
      root.innerHTML = '';
      root.append(
        h('div', { class: 'ct-top', style: { '--deck': d.color } },
          h('button', { class: 'btn ghost small', onclick: home }, '← Decks'),
          h('b', { class: 'ct-deck-title' }, d.icon + ' ' + d.title),
          h('span', { class: 'ct-progress' }), h('span', { class: 'ct-score' }), h('span', { class: 'ct-streak' })),
        h('div', { class: 'ct-table', style: { '--deck': d.color } }, h('div', { class: 'ct-q' })),
        h('div', { class: 'ct-feedback', 'aria-live': 'polite' }),
        h('div', { class: 'ct-hand', role: 'group', 'aria-label': 'Your answer cards' }));
      deal();
    }

    function paintTop() {
      $('.ct-progress', root).textContent = `Card ${Math.min(qi + 1, order.length)} / ${order.length}`;
      $('.ct-score', root).textContent = `${score} pts`;
      $('.ct-streak', root).textContent = streak >= 2 ? `🔥 ${streak}` : '';
    }

    function deal() {
      busy = false; tries = 0; selected = null;
      paintTop();
      const q = deck.qs[order[qi]];
      const qBox = $('.ct-q', root);
      qBox.innerHTML = '';
      const card = h('div', { class: 'ct-qcard ct-deal' }, h('div', { class: 'ct-qcard-label' }, 'Question'), h('p', { class: 'ct-qtext', html: md(q.q) }));
      let slot;
      if (q.code) {
        const parts = q.code.split('____');
        const pre = h('pre', { class: 'ct-code' });
        parts.forEach((p, i) => {
          pre.append(document.createTextNode(p));
          if (i < parts.length - 1) { slot = h('button', { class: 'ct-slot inline', title: 'Drop the right card here' }, '?'); pre.append(slot); }
        });
        card.append(pre);
      }
      if (!slot) { slot = h('button', { class: 'ct-slot block', title: 'Drop the right card here' }, 'Place your answer card here'); card.append(slot); }
      slot.addEventListener('click', () => { if (selected) play(selected); });
      qBox.append(card);
      $('.ct-feedback', root).innerHTML = '';
      const hand = $('.ct-hand', root);
      hand.innerHTML = '';
      const cards = shuffle(q.cards.map((text, i) => ({ text, right: i === q.a })));
      cards.forEach((c, i) => {
        // card size follows the text: short answers get small cards (always playing-card shaped, 5:7)
        const len = c.text.length;
        const size = len <= 6 ? 'sz-xs' : len <= 12 ? 'sz-s' : len <= 22 ? 'sz-m' : 'sz-l';
        const el = h('button', { class: 'ct-card ct-deal ' + size, style: { '--i': i, '--n': cards.length, animationDelay: (120 + i * 90) + 'ms' } },
          h('span', { class: 'ct-corner tl' }, '✦'), h('span', { class: 'ct-card-text' }, c.text), h('span', { class: 'ct-corner br' }, '✦'));
        el._c = c;
        hand.append(el);
        enableDrag(el);
      });
    }

    // ---- drag & tap
    function enableDrag(el) {
      let sx = 0, sy = 0, moved = false, dragging = false;
      el.addEventListener('pointerdown', (e) => {
        if (busy || el.classList.contains('used')) return;
        sx = e.clientX; sy = e.clientY; moved = false; dragging = true;
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* some devices refuse — dragging still works */ }
      });
      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 8) return;
        moved = true;
        el.classList.add('dragging');
        const isOver = over(e);
        // the card gets smaller as it reaches the question, ready to drop into the gap
        el.style.transform = `translate(${dx}px, ${dy}px) rotate(${isOver ? 0 : dx / 30}deg) scale(${isOver ? 0.85 : 1.04})`;
        slotEl().classList.toggle('hover', isOver);
      });
      const end = (e) => {
        if (!dragging) return;
        dragging = false;
        el.classList.remove('dragging');
        slotEl().classList.remove('hover');
        if (moved) {
          if (over(e)) play(el);
          else { el.style.transform = ''; }
        } else select(el);
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', () => { dragging = false; el.classList.remove('dragging'); el.style.transform = ''; });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (selected === el) play(el); else select(el); } });
    }
    const slotEl = () => $('.ct-slot', root);
    function over(e) {
      const r = $('.ct-qcard', root).getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }
    function select(el) {
      if (busy || el.classList.contains('used')) return;
      $$('.ct-card', root).forEach(c => c.classList.toggle('selected', c === el));
      selected = el;
      slotEl().classList.add('ready');
      $('.ct-feedback', root).innerHTML = '<span class="ct-tip">Now tap the table to place it — or tap the card again.</span>';
    }

    function play(el) {
      if (busy || el.classList.contains('used')) return;
      busy = true;
      const slot = slotEl();
      slot.classList.remove('ready', 'hover');
      const c = el._c;
      // The card flies into the gap and RESHAPES into a chip the size of the gap.
      // Its text stays at normal code size the whole way, so you can always read it.
      const from = el.getBoundingClientRect();
      const to = chipTarget(slot, c.text);
      const chip = h('div', { class: 'ct-fly' + (to.inline ? '' : ' wrap') }, h('span', null, c.text));
      Object.assign(chip.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
      document.body.append(chip);
      el.style.transition = 'none';
      el.classList.add('flying');                         // the real card waits invisibly in the hand
      void chip.offsetWidth;
      chip.classList.add('go');
      Object.assign(chip.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
      setTimeout(() => {
        if (c.right) { chip.remove(); el.classList.remove('flying'); el.style.transition = ''; right(el, slot, c); }
        else {
          chip.classList.add('bad');
          slot.classList.add('nope');
          setTimeout(() => {
            // fly back to the hand, growing into a card again
            el.style.transform = '';
            const back = el.getBoundingClientRect();
            chip.classList.remove('bad');
            Object.assign(chip.style, { left: back.left + 'px', top: back.top + 'px', width: back.width + 'px', height: back.height + 'px' });
            setTimeout(() => { chip.remove(); el.classList.remove('flying'); el.style.transition = ''; wrong(el, slot, c); }, 430);
          }, 550);
        }
      }, 450);
    }
    // where (and how big) the chip should be: the gap, widened to fit the text at code size
    function chipTarget(slot, text) {
      const r = slot.getBoundingClientRect();
      const inline = slot.classList.contains('inline');
      // measure the text at code size: one line for a gap inside code, wrapped for a big gap
      const probe = h('span', { class: 'ct-fly-probe' + (inline ? '' : ' wrap') }, text);
      if (!inline) probe.style.width = (r.width - 20) + 'px';
      document.body.append(probe);
      const p = probe.getBoundingClientRect();
      probe.remove();
      const width = inline ? Math.max(r.width, Math.min(p.width + 24, window.innerWidth - 24)) : r.width;
      const height = inline ? Math.max(r.height, 26) : Math.max(r.height, p.height + 16);
      return { left: r.left + r.width / 2 - width / 2, top: r.top + r.height / 2 - height / 2, width, height, inline };
    }
    function right(el, slot, c) {
      const pts = tries === 0 ? 10 : tries === 1 ? 5 : 2;
      score += pts; streak = tries === 0 ? streak + 1 : 0;
      el.classList.add('used', 'gone');
      slot.textContent = c.text;
      slot.classList.add('filled', 'good');
      $('.ct-qcard', root).classList.add('solved');
      paintTop();
      const q = deck.qs[order[qi]];
      const last = qi === order.length - 1;
      $('.ct-feedback', root).innerHTML = '';
      $('.ct-feedback', root).append(h('div', { class: 'ct-right' },
        h('b', null, `✓ Correct! +${pts}`), streak >= 3 ? h('span', { class: 'ct-fire' }, ` 🔥 ${streak} in a row!`) : null,
        h('p', { html: md(q.why) }),
        h('button', { class: 'btn', onclick: () => { qi++; if (last) finish(); else deal(); } }, last ? 'See my score' : 'Next card →')));
      $$('.ct-card', root).forEach(x => { if (x !== el) x.classList.add('dim'); });
      pop(pts);
    }
    function wrong(el, slot, c) {
      tries++; streak = 0;
      paintTop();
      el.classList.add('bad');
      setTimeout(() => {
        el.style.transform = '';
        el.classList.remove('bad');
        el.classList.add('used', 'wrong');
        slot.classList.remove('nope');
        busy = false; selected = null;
        $$('.ct-card', root).forEach(x => x.classList.remove('selected'));
        $('.ct-feedback', root).innerHTML = '';
        $('.ct-feedback', root).append(h('div', { class: 'ct-wrong' }, h('b', null, `✗ Not “${c.text}”.`), ' Try another card — ', h('span', null, tries === 1 ? 'the next try is worth 5 points.' : 'keep going!')));
      }, 650);
    }
    function pop(pts) {
      const t = $('.ct-table', root);
      const p = h('div', { class: 'ct-pop' }, '+' + pts);
      t.append(p); setTimeout(() => p.remove(), 1100);
    }
    function finish() {
      const max = order.length * 10;
      const pct = score / max;
      const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : 1;
      const best = store.get('best:' + deck.id, null);
      if (!best || score > best.score) store.set('best:' + deck.id, { score, stars });
      root.innerHTML = '';
      root.append(h('div', { class: 'ct-end', style: { '--deck': deck.color } },
        h('div', { class: 'ct-end-stars' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
        h('h3', null, `${deck.title}: ${score} / ${max} points`),
        h('p', null, stars === 3 ? 'Excellent — you know this chapter!' : stars === 2 ? 'Good job! Play again for 3 stars.' : `Read ${deck.chapter} again, then try another round.`),
        h('div', { class: 'row', style: { justifyContent: 'center' } },
          h('button', { class: 'btn', onclick: () => start(deck) }, '↺ Play again'),
          h('button', { class: 'btn ghost', onclick: home }, 'Other decks'))));
    }

    window.__cardsSelfTest = () => DECKS.map(d => `${d.id}: ${d.qs.length} q, ${d.qs.every(q => q.cards.length === 4 && q.a >= 0 && q.a < 4 && q.why && (!q.code || q.code.includes('____') || q.q)) ? 'ok' : 'BAD'}`);
    home();
  }

  // ---------------------------------------------------------------- tabs on the game page
  function tabs() {
    const bar = $('#mode-tabs');
    if (!bar) return;
    const show = (m) => {
      $$('#mode-tabs button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
      $('#game').hidden = m !== 'bot';
      $('#cards').hidden = m !== 'cards';
      try { localStorage.setItem('bfz:game-mode', m); } catch (e) { /* ignore */ }
    };
    $$('#mode-tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.mode)));
    let m = 'bot';
    try { m = localStorage.getItem('bfz:game-mode') || 'bot'; } catch (e) { /* ignore */ }
    if (location.hash === '#cards') m = 'cards';
    show(m);
  }
  function boot() { init(); tabs(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
