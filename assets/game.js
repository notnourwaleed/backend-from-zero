/* =====================================================================
   Packet Bot — a coding game for Backend from Zero
   You write JavaScript to drive a delivery robot through a server room.
   Levels 1–8: grid puzzles (move, pick, drop, look, here, holding, say)
   Levels 9–10: "you are the server" — write handle(req) and answer requests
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
    get(k, d) { try { const v = localStorage.getItem('bfz:game2:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bfz:game2:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // ---------------------------------------------------------------- art
  const ART = {
    bot: `<svg viewBox="0 0 64 64"><line x1="32" y1="6" x2="32" y2="14" stroke="#C7D2D8" stroke-width="3"/><circle cx="32" cy="6" r="4" fill="#F5C842"/><rect x="12" y="14" width="40" height="30" rx="10" fill="#6A9BF2" stroke="#E8EEF1" stroke-width="2.5"/><rect x="18" y="20" width="28" height="16" rx="6" fill="#0E151A"/><circle cx="26" cy="28" r="3.5" fill="#7EE2A8"/><circle cx="38" cy="28" r="3.5" fill="#7EE2A8"/><rect x="18" y="46" width="28" height="10" rx="4" fill="#2B3943" stroke="#E8EEF1" stroke-width="2"/><circle cx="22" cy="58" r="4" fill="#C7D2D8"/><circle cx="42" cy="58" r="4" fill="#C7D2D8"/></svg>`,
    packet: (c) => `<svg viewBox="0 0 64 64"><path d="M32 8l20 10v24L32 54 12 42V18z" fill="${c}" stroke="#E8EEF1" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 18l20 10 20-10M32 28v26" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
    server: `<svg viewBox="0 0 64 64"><rect x="12" y="6" width="40" height="15" rx="3" fill="#2B3943" stroke="#C7D2D8" stroke-width="2"/><rect x="12" y="24" width="40" height="15" rx="3" fill="#2B3943" stroke="#C7D2D8" stroke-width="2"/><rect x="12" y="42" width="40" height="15" rx="3" fill="#2B3943" stroke="#C7D2D8" stroke-width="2"/><g fill="#C7D2D8"><rect x="17" y="12" width="16" height="3" rx="1"/><rect x="17" y="30" width="16" height="3" rx="1"/><rect x="17" y="48" width="16" height="3" rx="1"/></g><g fill="#3FBC7B"><circle cx="45" cy="13.5" r="2.5"/><circle cx="45" cy="31.5" r="2.5"/><circle cx="45" cy="49.5" r="2.5"/></g></svg>`,
    client: `<svg viewBox="0 0 64 64"><rect x="10" y="12" width="44" height="30" rx="3" fill="#2B3943" stroke="#C7D2D8" stroke-width="2"/><rect x="14" y="16" width="36" height="22" rx="1.5" fill="#6A9BF2"/><path d="M4 46h56l-4 6H8z" fill="#C7D2D8"/></svg>`,
  };
  const COLORS = { p: '#F08B3E', r: '#F07A70', g: '#3FBC7B', b: '#6A9BF2' };
  const COLOR_NAME = { p: 'orange', r: 'red', g: 'green', b: 'blue' };

  // ---------------------------------------------------------------- levels
  // map symbols: # wall · . floor · R robot · p r g b packets · S server · A B C named servers
  function corridor(n, inner) { return ['#'.repeat(n + 4), '#R' + inner + 'S#', '#'.repeat(n + 4)]; }
  function randomRoute() {
    const W = 9, H = 7; let tries = 0;
    while (tries++ < 200) {
      const seen = new Set(['1,1']); let x = 1, y = 1; const route = [];
      const len = rnd(6, 9);
      for (let i = 0; i < len; i++) {
        const opts = [['right', 1, 0], ['down', 0, 1], ['up', 0, -1], ['left', -1, 0]].filter(([, dx, dy]) => {
          const nx = x + dx, ny = y + dy;
          if (nx < 1 || ny < 1 || nx > W - 2 || ny > H - 2 || seen.has(nx + ',' + ny)) return false;
          // don't touch an earlier path cell (keeps the path a clean corridor)
          return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ax, ay]) => seen.has((nx + ax) + ',' + (ny + ay))).length === 1;
        });
        if (!opts.length) break;
        const [d, dx, dy] = opts[rnd(0, opts.length - 1)];
        x += dx; y += dy; seen.add(x + ',' + y); route.push(d);
      }
      if (route.length < 6) continue;
      const rows = [];
      for (let yy = 0; yy < H; yy++) {
        let r = '';
        for (let xx = 0; xx < W; xx++) r += (xx === 1 && yy === 1) ? 'R' : (xx === x && yy === y) ? 'S' : seen.has(xx + ',' + yy) ? '.' : '#';
        rows.push(r);
      }
      return { map: rows, vars: { route } };
    }
    return { map: corridor(3, '...'), vars: { route: ['right', 'right', 'right', 'right'] } };
  }

  const LEVELS = [
    {
      id: 1, title: 'Power on', concept: 'Calling a function',
      story: 'Get the robot to the server 🖥️. Each `move(\'right\')` moves it one square.',
      map: ['#######', '#R...S#', '#######'], goal: 'reach', lines: 4,
      learn: {
        title: 'Calling a function',
        text: '`move(\'right\')` is a **function call**. The robot comes with a function called `move` — writing its name with brackets **runs** it. The value inside the brackets, `\'right\'`, is an **argument**: extra information for the function. It is text (a *string*), so it needs quotes.',
        anatomy: [['move', 'function name'], ['(', 'run it…'], ["'right'", 'argument (a string)'], [')', '…with this'], [';', 'end of the line']],
        real: "console.log('hello');             // Node gives you this function\nres.json({ message: 'hi' });       // Express gives you this one\ndb.query('SELECT * FROM TRIPS');   // and mysql2 this one",
        realNote: 'Same shape every time: name, brackets, argument. Your server is mostly calling functions other people wrote.',
      },
      starter: "// Get the robot to the server.\nmove('right');\n",
      solution: "move('right');\nmove('right');\nmove('right');\nmove('right');",
      hint: 'There are 4 squares between the robot and the server. Call `move(\'right\');` 4 times — one call per line.',
    },
    {
      id: 2, title: 'Turning corners', concept: 'Arguments',
      story: 'This time the path turns. Use the **same function** with a different argument: `\'down\'`, `\'up\'` or `\'left\'`.',
      map: ['########', '#R..####', '###.####', '###...S#', '########'], goal: 'reach', lines: 7,
      learn: {
        title: 'Same function, different argument',
        text: '`move(\'right\')` and `move(\'down\')` call the **same** function. Only the argument changes — and the function does something different with it.',
        real: "res.status(200)   // same function…\nres.status(404)   // …different argument, different result",
      },
      starter: "move('right');\nmove('right');\n// now go down…\n",
      solution: "move('right');\nmove('right');\nmove('down');\nmove('down');\nmove('right');\nmove('right');\nmove('right');",
      hint: 'Right 2, down 2, right 3.',
    },
    {
      id: 3, title: 'First delivery', concept: 'Functions without arguments',
      story: 'Pick up the packet 📦 with `pick()`, carry it to the server, and `drop()` it there.',
      map: ['########', '#R.p..S#', '########'], goal: 'deliver', lines: 7,
      learn: {
        title: 'No argument? Still brackets!',
        text: '`pick()` and `drop()` don\'t need any extra information — but you still write the brackets. The brackets are what **runs** the function. `pick` on its own does nothing.',
        real: "const app = express();      // no argument, still ()\napp.use(express.json());   // express.json() runs → gives back middleware",
      },
      starter: "move('right');\nmove('right');\npick();\n// now carry it to the server and drop() it\n",
      solution: "move('right');\nmove('right');\npick();\nmove('right');\nmove('right');\nmove('right');\ndrop();",
      hint: 'After `pick()`, the server is 3 squares further right. Then call `drop();`.',
    },
    {
      id: 4, title: 'Three packets', concept: 'Writing your own function', mustUse: /\bfunction\s+\w+\s*\(|=>/, mustText: 'your own function',
      story: 'Three packets, and every time it\'s the same steps: right, right, pick. Write **your own function** called `grab` that does those steps — then call it three times.',
      map: ['###########', '#R.p.p.p.S#', '###########'], goal: 'deliver', lines: 11,
      learn: {
        title: 'Writing your own function',
        text: '`function grab() { … }` **writes** a function: it stores the steps under the name `grab`. Nothing happens yet! The steps only run when you **call** it: `grab();`. Write once, use as many times as you want.',
        real: "function retrieveAllUsers(req, res) {   // YOU write the function…\n  res.json(users);\n}\napp.get('/users', retrieveAllUsers);     // …and Express calls it",
        realNote: 'Every controller in your project is a function you write and Express calls.',
      },
      starter: "function grab() {\n  move('right');\n  // what are the other two steps?\n}\n\ngrab();\n",
      solution: "function grab() {\n  move('right');\n  move('right');\n  pick();\n}\n\ngrab();\ngrab();\ngrab();\nmove('right');\nmove('right');\ndrop();",
      hint: 'Inside `grab`: `move(\'right\'); move(\'right\'); pick();`. Call `grab();` 3 times, then 2 more moves and `drop();`.',
    },
    {
      id: 5, title: 'Snake path', concept: 'Parameters', mustUse: /\bfunction\s+\w+\s*\(\s*\w+\s*\)|\(\s*\w+\s*\)\s*=>/, mustText: 'a function with a parameter',
      story: 'The path always goes **two squares** at a time — but in different directions. Write `walk2(dir)`: a function that moves twice in whatever direction you give it.',
      map: ['#########', '#R..#..S#', '###.#.###', '###...###', '#########'], goal: 'reach', lines: 9,
      learn: {
        title: 'Parameters',
        text: 'A **parameter** is a name you put in the brackets when you write a function: `function walk2(dir)`. When you call `walk2(\'down\')`, inside the function `dir` becomes `\'down\'`. So you can pass `dir` on to `move(dir)`.',
        anatomy: [['function', 'keyword'], ['walk2', 'its name'], ['(dir)', 'parameter'], ['{ … }', 'the steps']],
        real: "const retrieveUserById = (req, res) => {\n  // req and res are parameters —\n  // Express passes the request and response in\n};",
      },
      starter: "function walk2(dir) {\n  move(dir);\n  // one more…\n}\n\nwalk2('right');\n",
      solution: "function walk2(dir) {\n  move(dir);\n  move(dir);\n}\n\nwalk2('right');\nwalk2('down');\nwalk2('right');\nwalk2('up');\nwalk2('right');",
      hint: 'Inside: `move(dir);` twice. The path is: right, down, right, up, right — two squares each.',
    },
    {
      id: 6, title: 'The long corridor', concept: 'for loops', mustUse: /\bfor\s*\(/, mustText: 'a `for` loop',
      story: 'Ten steps to the server. Instead of ten calls, use a `for` loop to repeat one line.',
      map: corridor(9, '.........'), goal: 'reach', lines: 3,
      learn: {
        title: 'Repeating with a for loop',
        text: '`for (let i = 0; i < 10; i++) { … }` runs the code inside again and again: `i` starts at 0, the loop keeps going while `i < 10`, and `i++` adds 1 each round — so 10 rounds.',
        real: "for (let i = 0; i < users.length; i++) {\n  if (users[i].id === id) return users[i];\n}",
      },
      starter: "// Change the number so the loop repeats the right amount of times.\nfor (let i = 0; i < 3; i++) {\n  move('right');\n}\n",
      solution: "for (let i = 0; i < 10; i++) {\n  move('right');\n}",
      hint: 'Count the squares the robot has to move, including the server square. The loop runs as long as `i < number`.',
    },
    {
      id: 7, title: 'Build your own move', concept: 'Function + loop + 2 parameters', mustUse: /\bfunction\s+\w+\s*\(\s*\w+\s*,\s*\w+\s*\)|\(\s*\w+\s*,\s*\w+\s*\)\s*=>/, mustText: 'a function with two parameters',
      story: 'Write `walk(dir, steps)`: it moves `steps` squares in direction `dir`, using a loop inside. Then the whole path is three short calls.',
      map: ['##############', '#R......######', '#######.######', '#######.######', '#######.....S#', '##############'], goal: 'reach', lines: 8,
      learn: {
        title: 'Your own tool: a function with a loop inside',
        text: 'Combine everything: a function with **two parameters** (`dir` and `steps`) and a `for` loop that uses them. Now `walk(\'right\', 6)` does what six calls did. This is how programmers build bigger tools out of small ones.',
        real: "function sendError(res, status, message) {\n  return res.status(status).json({ message });\n}\nsendError(res, 404, 'User not found');",
      },
      starter: "function walk(dir, steps) {\n  for (let i = 0; i < steps; i++) {\n    // move one step in direction dir\n  }\n}\n\nwalk('right', 6);\n",
      solution: "function walk(dir, steps) {\n  for (let i = 0; i < steps; i++) {\n    move(dir);\n  }\n}\n\nwalk('right', 6);\nwalk('down', 3);\nwalk('right', 5);",
      hint: 'Inside the loop: `move(dir);`. The path: right 6, down 3, right 5.',
    },
    {
      id: 8, title: 'How far is it?', concept: 'while loops', mustUse: /\bwhile\s*\(/, mustText: 'a `while` loop', tests: 3,
      story: 'The corridor is a **different length every run**. `here()` tells you what is under the robot: `\'empty\'` or `\'server\'`. Keep moving *while* you are not on the server.',
      gen: () => { const n = rnd(4, 12); return { map: corridor(n, '.'.repeat(n)) }; }, goal: 'reach', lines: 3,
      learn: {
        title: 'while: repeat until something changes',
        text: 'A `while` loop repeats **as long as** its condition is true. Use it when you don\'t know how many times. `here()` is a function that **returns** a value — here a string you can compare with `!==` (is not equal).',
        real: "let page = 1;\nwhile (page <= totalPages) {\n  loadPage(page);\n  page++;\n}",
      },
      starter: "// The corridor changes length every time you press Run!\nwhile (here() !== 'server') {\n  // ...\n}\n",
      solution: "while (here() !== 'server') {\n  move('right');\n}",
      hint: 'Inside the loop, just `move(\'right\');`. The loop stops by itself when `here()` returns `\'server\'`.',
    },
    {
      id: 9, title: 'Packets everywhere', concept: 'if statements', mustUse: /\bif\s*\(/, mustText: 'an `if`', tests: 3,
      story: 'Packets are on **random squares** each run. Walk the corridor and pick a packet up only *if* there is one. The robot\'s bag holds many packets.',
      gen: () => { let inner = ''; for (let i = 0; i < 9; i++) inner += Math.random() < 0.45 ? 'p' : '.'; if (!inner.includes('p')) inner = 'p' + inner.slice(1); return { map: corridor(9, inner) }; },
      goal: 'deliver', lines: 7,
      learn: {
        title: 'if: only sometimes',
        text: '`if (condition) { … }` runs the code inside **only when** the condition is true. `===` checks if two things are equal.',
        real: "if (!username || !password) {\n  return res.status(400).json({ message: 'Missing fields' });\n}",
      },
      starter: "for (let i = 0; i < 10; i++) {\n  move('right');\n  // if there is a packet here, pick it up\n}\ndrop();\n",
      solution: "for (let i = 0; i < 10; i++) {\n  move('right');\n  if (here() === 'packet') {\n    pick();\n  }\n}\ndrop();",
      hint: '`if (here() === \'packet\') { pick(); }` — put it right after the move.',
    },
    {
      id: 10, title: 'Follow the route', concept: 'Arrays + for…of', mustUse: /\bfor\s*\(\s*(const|let)\s+\w+\s+of\b/, mustText: 'a `for…of` loop', tests: 3,
      story: 'Each run, the path is random — but you get `route`: an **array** of directions like `[\'right\', \'down\', …]`. Follow it!',
      gen: randomRoute, goal: 'reach', lines: 4,
      learn: {
        title: 'Arrays and for…of',
        text: 'An **array** is a list in square brackets. `for (const dir of route)` gives you each item one by one, in order — and you can pass it straight to a function: `move(dir)`.',
        real: "const [users] = await db.query('SELECT * FROM USERS');\nfor (const user of users) {\n  console.log(user.USERNAME);\n}",
      },
      starter: "console.log(route);   // look at the array first\n\nfor (const dir of route) {\n  // ...\n}\n",
      solution: "for (const dir of route) {\n  move(dir);\n}",
      hint: 'Each item of the array is a direction, so `move(dir);` is all you need inside the loop.',
    },
    {
      id: 11, title: 'You are the server', concept: 'Functions that return', kind: 'server', lines: 14,
      story: 'Now **you** are the server. Write `handle(req)`: it gets each request and must **return the right status code**.',
      learn: {
        title: 'return: the function\'s answer',
        text: '`return 200;` ends the function and gives `200` back to whoever called it. Here the game calls your `handle` once per request and checks what you return — exactly like Express calls your controller for each request.',
        real: "app.post('/users', (req, res) => {\n  if (!req.body.username) {\n    return res.status(400).json({ message: 'Missing username' });\n  }\n  return res.status(201).json({ message: 'Created' });\n});",
      },
      requests: [
        { req: { method: 'GET', path: '/users' }, want: 200 },
        { req: { method: 'GET', path: '/trips' }, want: 200 },
        { req: { method: 'GET', path: '/pizza' }, want: 404 },
        { req: { method: 'POST', path: '/users', body: {} }, want: 400, why: 'no username' },
        { req: { method: 'POST', path: '/users', body: { username: 'lina' } }, want: 201 },
      ],
      rules: ['GET /users or GET /trips → 200', 'POST /users without a username → 400', 'POST /users with a username → 201', 'anything else → 404'],
      starter: "function handle(req) {\n  // req.method, req.path and req.body are there for you\n  if (req.method === 'GET' && req.path === '/users') {\n    return 200;\n  }\n  return 404;\n}\n",
      solution: "function handle(req) {\n  if (req.method === 'GET' && (req.path === '/users' || req.path === '/trips')) {\n    return 200;\n  }\n  if (req.method === 'POST' && req.path === '/users') {\n    if (!req.body.username) return 400;\n    return 201;\n  }\n  return 404;\n}",
      hint: 'For the POST: `if (!req.body.username) return 400;` then `return 201;`. Use `||` to allow /users OR /trips.',
    },
    {
      id: 12, title: 'Find the user', concept: 'Number(), find(), 400/404/200', kind: 'server', lines: 10,
      story: 'Requests come in as `GET /users/:id`. Return an object `{ status, body }`. You have a `users` array — exactly like Chapter 3!',
      learn: {
        title: 'Returning an object',
        text: 'A function can return more than one value by returning an **object**: `{ status: 200, body: user }`. `Number()` turns the text id into a number, and `find()` searches the array.',
        real: "const retrieveUserById = (req, res) => {\n  const id = Number(req.params.id);\n  const user = users.find(u => u.id === id);\n  if (!user) return res.status(404).json({ message: 'User not found' });\n  return res.status(200).json({ data: user });\n};",
      },
      vars: { users: [{ id: 1, username: 'sara' }, { id: 2, username: 'omar' }, { id: 3, username: 'lina' }] },
      requests: [
        { req: { method: 'GET', path: '/users/2', params: { id: '2' } }, want: 200, user: 'omar' },
        { req: { method: 'GET', path: '/users/3', params: { id: '3' } }, want: 200, user: 'lina' },
        { req: { method: 'GET', path: '/users/9', params: { id: '9' } }, want: 404 },
        { req: { method: 'GET', path: '/users/abc', params: { id: 'abc' } }, want: 400 },
      ],
      rules: ['id is not a number → 400', 'no user with that id → 404', 'found → 200 and body: the user'],
      starter: "// users = [{ id: 1, username: 'sara' }, { id: 2, ... }, { id: 3, ... }]\nfunction handle(req) {\n  const id = Number(req.params.id);\n  // 400 if not a number, 404 if not found, 200 + the user if found\n  return { status: 200, body: users[0] };\n}\n",
      solution: "function handle(req) {\n  const id = Number(req.params.id);\n  if (Number.isNaN(id)) return { status: 400 };\n  const user = users.find(u => u.id === id);\n  if (!user) return { status: 404 };\n  return { status: 200, body: user };\n}",
      hint: '`Number.isNaN(id)` is true for "abc". `users.find(u => u.id === id)` gives the user or undefined.',
    },
  ];

  // ---------------------------------------------------------------- world model
  function parseMap(rows) {
    const W = { w: rows[0].length, h: rows.length, walls: new Set(), packets: new Map(), servers: new Map(), robot: null, bag: [], delivered: 0, total: 0 };
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      const k = x + ',' + y;
      if (c === '#') W.walls.add(k);
      else if (c === 'R') W.robot = { x, y };
      else if ('prgb'.includes(c)) { W.packets.set(k, c); W.total++; }
      else if (c === 'S' || 'ABC'.includes(c)) W.servers.set(k, { name: c === 'S' ? '' : c, got: [] });
    }));
    return W;
  }
  const DIRS = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
  class Halt extends Error { constructor(msg) { super(msg); this.name = 'Halt'; } }

  function makeApi(W, actions, logs) {
    let count = 0;
    const act = (a) => { actions.push(a); if (++count > 600) throw new Halt('The robot is tired: more than 600 actions. Is there a loop that never ends?'); };
    const what = (x, y) => {
      const k = x + ',' + y;
      if (x < 0 || y < 0 || x >= W.w || y >= W.h || W.walls.has(k)) return 'wall';
      if (W.servers.has(k)) return 'server';
      if (W.packets.has(k)) return 'packet';
      return 'empty';
    };
    const dirOf = (d) => {
      const key = String(d).toLowerCase();
      if (!DIRS[key]) throw new Halt(`move() needs 'right', 'left', 'up' or 'down' — you gave ${JSON.stringify(d)}.`);
      return DIRS[key];
    };
    return {
      move(d) {
        const [dx, dy] = dirOf(d);
        const nx = W.robot.x + dx, ny = W.robot.y + dy;
        if (what(nx, ny) === 'wall') { act({ t: 'bonk', d }); throw new Halt(`Bonk! There's a wall when moving ${d}.`); }
        W.robot = { x: nx, y: ny }; act({ t: 'move', x: nx, y: ny });
      },
      pick() {
        const k = W.robot.x + ',' + W.robot.y;
        if (!W.packets.has(k)) { act({ t: 'oops' }); throw new Halt('pick(): there is no packet under the robot here.'); }
        W.bag.push(W.packets.get(k)); W.packets.delete(k); act({ t: 'pick', k });
      },
      drop() {
        const k = W.robot.x + ',' + W.robot.y;
        if (!W.bag.length) { act({ t: 'oops' }); throw new Halt('drop(): the robot is not holding anything.'); }
        if (W.servers.has(k)) {
          // on a server: deliver everything in the bag
          W.servers.get(k).got.push(...W.bag); W.delivered += W.bag.length; act({ t: 'deliver', k, n: W.bag.length }); W.bag = [];
        } else {
          // on the floor: put one packet down (a square holds one packet)
          if (W.packets.has(k)) { act({ t: 'oops' }); throw new Halt('drop(): there is already a packet on this square.'); }
          const c = W.bag.shift(); W.packets.set(k, c); act({ t: 'drop', k, c });
        }
      },
      look(d) { const [dx, dy] = dirOf(d); return what(W.robot.x + dx, W.robot.y + dy); },
      here() { const k = W.robot.x + ',' + W.robot.y; return W.servers.has(k) ? 'server' : W.packets.has(k) ? 'packet' : 'empty'; },
      holding() { return W.bag.length; },
      say(msg) { act({ t: 'say', msg: String(msg) }); },
      console: { log: (...a) => logs.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')) },
    };
  }
  // stop loops that never end
  function guard(code) { return code.replace(/\b(for|while)\s*(\([^\n]*\))\s*\{/g, (m) => m + '__guard();'); }
  // the generated function adds 2 header lines + the "use strict" line before the student's code
  function lineOf(err) { const m = String(err && err.stack || '').match(/bot\.js:(\d+)/); return m ? Math.max(1, +m[1] - 3) : null; }

  function runGrid(level, code, layout) {
    const W = parseMap(layout.map);
    const actions = [], logs = [];
    const api = makeApi(W, actions, logs);
    let loops = 0;
    const __guard = () => { if (++loops > 5000) throw new Halt('A loop ran more than 5000 times — it probably never ends.'); };
    const vars = Object.assign({}, level.vars || {}, layout.vars || {});
    const names = ['move', 'pick', 'drop', 'look', 'here', 'holding', 'say', 'console', '__guard', ...Object.keys(vars)];
    const vals = [api.move, api.pick, api.drop, api.look, api.here, api.holding, api.say, api.console, __guard, ...Object.values(vars)];
    let error = null;
    try { new Function(...names, '"use strict";\n' + guard(code) + '\n//# sourceURL=bot.js').apply(null, vals); }
    catch (e) { error = e; }
    const onServer = W.servers.has(W.robot.x + ',' + W.robot.y);
    let ok = !error;
    let why = '';
    if (ok && level.goal === 'reach' && !onServer) { ok = false; why = 'The code finished, but the robot is not on the server yet.'; }
    if (ok && level.goal === 'deliver' && W.delivered < W.total) { ok = false; why = W.bag.length ? 'The robot still has packets in its bag — drop() them on the server.' : `Only ${W.delivered} of ${W.total} packet${W.total > 1 ? 's' : ''} reached the server.`; }
    return { ok, why, error, actions, logs, W };
  }

  function runServer(level, code) {
    const logs = [];
    let loops = 0;
    const __guard = () => { if (++loops > 5000) throw new Halt('A loop ran more than 5000 times — it probably never ends.'); };
    const vars = level.vars || {};
    let handle = null, error = null;
    try {
      handle = new Function('console', '__guard', ...Object.keys(vars), '"use strict";\n' + guard(code) + '\n;return typeof handle === "function" ? handle : null;\n//# sourceURL=bot.js')
        ({ log: (...a) => logs.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')) }, __guard, ...Object.values(vars).map(v => JSON.parse(JSON.stringify(v))));
      if (!handle) error = new Halt('I could not find a function called handle(req). Did you rename it?');
    } catch (e) { error = e; }
    const results = level.requests.map(r => {
      if (error) return { r, got: null, pass: false };
      let got, err = null;
      try { got = handle(JSON.parse(JSON.stringify(r.req))); } catch (e) { err = e; }
      const status = typeof got === 'number' ? got : got && got.status;
      let pass = !err && status === r.want;
      let note = '';
      if (pass && r.user) { pass = !!(got && got.body && got.body.username === r.user); if (!pass) note = `status is right, but body should be the user ${r.user}`; }
      if (err) note = `${err.name}: ${err.message}`;
      return { r, got, status, pass, note };
    });
    return { error, results, logs, ok: !error && results.every(x => x.pass) };
  }

  function stars(level, code, ok) {
    if (!ok) return 0;
    const lines = code.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//')).length;
    let s = 1;
    if (lines <= level.lines) s++;
    if (!level.mustUse || level.mustUse.test(code)) s++;
    return s;
  }

  // ---------------------------------------------------------------- UI
  function init() {
    const root = $('#game');
    if (!root) return;
    let cur = store.get('level', 0);
    let editor = null, playing = null, speed = store.get('speed', 380);

    const levelList = h('div', { class: 'pb-levels' });
    const title = h('h2', { class: 'pb-title' });
    const concept = h('div', { class: 'pb-concept' });
    const story = h('p', { class: 'pb-story' });
    const goals = h('div', { class: 'pb-goals' });
    const board = h('div', { class: 'pb-board' });
    const bubble = h('div', { class: 'pb-msg', hidden: true });
    const editorWrap = h('div', { class: 'pb-editor' });
    const runBtn = h('button', { class: 'btn' }, '▶ Run');
    const resetBtn = h('button', { class: 'btn ghost small' }, '↺ Reset map');
    const restoreBtn = h('button', { class: 'btn ghost small' }, 'Start code again');
    const speedSel = h('select', { class: 'pb-speed', 'aria-label': 'Robot speed' }, [['Slow', 650], ['Normal', 380], ['Fast', 160]].map(([n, v]) => h('option', { value: v }, n)));
    speedSel.value = String(speed);
    const out = h('div', { class: 'pb-out' });
    const hintD = h('details', { class: 'hint' }, h('summary', null, 'Hint'), h('div', { class: 'pb-hint' }));
    const solD = h('details', { class: 'solution' }, h('summary', null, 'Show solution (try it yourself first!)'), h('pre', null, h('code', { class: 'pb-sol language-javascript' })));

    const learn = h('div', { class: 'pb-learn' });
    root.append(levelList,
      h('div', { class: 'pb-head' }, h('div', null, concept, title), goals),
      learn,
      story,
      h('div', { class: 'pb-main' },
        h('div', { class: 'pb-left' }, h('div', { class: 'pb-board-wrap' }, board, bubble)),
        h('div', { class: 'pb-right' }, editorWrap,
          h('div', { class: 'pb-ctrl' }, runBtn, resetBtn, restoreBtn, h('label', { class: 'pb-speed-l' }, 'Speed ', speedSel)),
          out, hintD, solD)),
      apiCard());

    speedSel.addEventListener('change', () => { speed = +speedSel.value; store.set('speed', speed); });
    runBtn.addEventListener('click', () => run());
    resetBtn.addEventListener('click', () => { stop(); drawLevel(); });
    restoreBtn.addEventListener('click', () => { if (confirm('Replace your code with the starting code for this level?')) { setCode(LEVELS[cur].starter); } });

    function paintLevels() {
      levelList.innerHTML = '';
      LEVELS.forEach((L, i) => {
        const s = store.get('stars' + L.id, 0);
        levelList.append(h('button', { class: 'pb-lv' + (i === cur ? ' on' : '') + (s ? ' done' : ''), title: L.title, onclick: () => { stop(); cur = i; store.set('level', i); load(); } },
          h('b', null, L.id), h('span', { class: 'pb-lv-stars' }, '★'.repeat(s) + '☆'.repeat(3 - s))));
      });
    }
    function setCode(c) { if (editor && editor.setValue) editor.setValue(c); else editor.value = c; }
    function getCode() { return editor && editor.getValue ? editor.getValue() : editor.value; }
    function makeEditor() {
      editorWrap.innerHTML = '';
      if (window.CodeMirror) {
        editor = window.CodeMirror(editorWrap, { value: '', mode: 'javascript', lineNumbers: true, tabSize: 2, indentUnit: 2, viewportMargin: Infinity, extraKeys: { Tab: c => c.replaceSelection('  '), 'Ctrl-Enter': () => run(), 'Cmd-Enter': () => run() } });
        editor.on('change', () => store.set('code' + LEVELS[cur].id, editor.getValue()));
      } else {
        editor = h('textarea', { class: 'pb-ta', spellcheck: 'false' });
        editor.addEventListener('input', () => store.set('code' + LEVELS[cur].id, editor.value));
        editorWrap.append(editor);
      }
    }

    let layout = null;
    function newLayout(L) { return L.gen ? L.gen() : { map: L.map }; }
    function drawGrid(W) {
      board.innerHTML = '';
      board.className = 'pb-board';
      board.style.gridTemplateColumns = `repeat(${W.w}, 1fr)`;
      board.style.aspectRatio = `${W.w} / ${W.h}`;
      for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
        const k = x + ',' + y;
        const cell = h('div', { class: 'pb-cell' + (W.walls.has(k) ? ' wall' : ''), 'data-k': k });
        if (W.servers.has(k)) cell.append(h('span', { class: 'pb-server', html: ART.server }, W.servers.get(k).name ? h('i', null, W.servers.get(k).name) : null));
        if (W.packets.has(k)) cell.append(h('span', { class: 'pb-packet', html: ART.packet(COLORS[W.packets.get(k)]) }));
        board.append(cell);
      }
      const bot = h('div', { class: 'pb-bot', html: ART.bot }, h('span', { class: 'pb-bag' }));
      board.append(bot);
      placeBot(bot, W.robot, W, true);
    }
    function placeBot(bot, p, W, instant) {
      bot.style.transition = instant ? 'none' : `left ${speed * 0.85}ms ease, top ${speed * 0.85}ms ease`;
      bot.style.left = (p.x / W.w * 100) + '%';
      bot.style.top = (p.y / W.h * 100) + '%';
      bot.style.width = (100 / W.w) + '%';
      bot.style.height = (100 / W.h) + '%';
    }
    function drawServerLevel(L) {
      board.innerHTML = '';
      board.className = 'pb-board pb-srv';
      board.style.gridTemplateColumns = '';
      board.style.aspectRatio = '';
      const list = h('div', { class: 'pb-reqs' });
      L.requests.forEach((r, i) => list.append(h('div', { class: 'pb-req', 'data-i': i },
        h('span', { class: 'pb-req-ico', html: ART.client }),
        h('code', { class: 'pb-req-line' }, h('b', { class: 'm-' + r.req.method }, r.req.method), ' ' + r.req.path + (r.req.body ? ' ' + JSON.stringify(r.req.body) : '')),
        h('span', { class: 'pb-req-arrow' }, '→'),
        h('span', { class: 'pb-req-bot', html: ART.bot }),
        h('span', { class: 'pb-req-res' }, '…'))));
      board.append(list, h('div', { class: 'pb-rules' }, h('b', null, 'The rules'), h('ul', null, L.rules.map(t => h('li', null, t)))));
    }
    function drawLevel() {
      const L = LEVELS[cur];
      out.innerHTML = ''; bubble.hidden = true;
      if (L.kind === 'server') drawServerLevel(L);
      else { layout = newLayout(L); drawGrid(parseMap(layout.map)); }
    }
    function load() {
      const L = LEVELS[cur];
      paintLevels();
      concept.textContent = `Level ${L.id} · ${L.concept}`;
      title.textContent = L.title;
      story.innerHTML = '🎯 ' + mdx(L.story);
      paintLearn(L);
      const goalItems = [h('li', null, '★ Solve it'), h('li', null, `★ In ${L.lines} lines or fewer`), h('li', { html: mdx(L.mustText ? `★ Use ${L.mustText}` : '★ Free star') })];
      goals.innerHTML = ''; goals.append(h('ul', null, goalItems));
      $('.pb-hint', hintD).innerHTML = mdx(L.hint);
      hintD.open = false; solD.open = false;
      const sol = $('.pb-sol', solD); sol.textContent = L.solution;
      if (window.hljs) { sol.removeAttribute('data-highlighted'); try { window.hljs.highlightElement(sol); } catch (e) { /* ignore */ } }
      if (!editor) makeEditor();
      setCode(store.get('code' + L.id, L.starter));
      drawLevel();
    }
    // "📘 The JavaScript idea" card: what the concept is, the parts of the code, and the same idea in a real server
    function paintLearn(L) {
      learn.innerHTML = '';
      const c = L.learn;
      if (!c) { learn.hidden = true; return; }
      learn.hidden = false;
      learn.append(h('div', { class: 'pb-learn-h' }, '📘 The JavaScript idea: ', h('b', null, c.title)), h('p', { html: mdx(c.text) }));
      if (c.anatomy) learn.append(h('div', { class: 'pb-anat' }, c.anatomy.map(([code, label], i) => h('span', { class: 'pb-anat-part p' + (i % 5) }, h('code', null, code), h('small', null, label)))));
      const realCode = h('code', { class: 'language-javascript' }, c.real);
      if (window.hljs) { try { window.hljs.highlightElement(realCode); } catch (e) { /* ignore */ } }
      learn.append(h('details', { class: 'pb-real', open: L.id <= 5 ? true : null },
        h('summary', null, '🖥️ The same idea in your real server'),
        h('pre', null, realCode),
        c.realNote ? h('p', { class: 'pb-real-note', html: mdx(c.realNote) }) : null));
    }
    function mdx(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>'); }
    function stop() { if (playing) { playing.forEach(clearTimeout); playing = null; } runBtn.disabled = false; }

    function say(msg, tone) { out.innerHTML = ''; out.append(h('div', { class: 'pb-result ' + (tone || '') , html: msg })); }

    function run(useCode) {
      stop();
      const L = LEVELS[cur];
      const code = useCode !== undefined ? useCode : getCode();
      if (L.kind === 'server') return runServerUI(L, code);
      // first map: the one on screen (new random one for random levels)
      if (L.gen) layout = newLayout(L);
      const first = runGrid(L, code, layout);
      let allOk = first.ok, failMsg = '';
      if (first.ok && L.tests) {
        for (let i = 1; i < L.tests; i++) {
          const r = runGrid(L, code, newLayout(L));
          if (!r.ok) { allOk = false; failMsg = `It worked on this map, but not on random map ${i + 1}: ${r.why || (r.error && r.error.message) || ''} Make your code work for <b>any</b> map.`; break; }
        }
      }
      animate(L, first, () => finish(L, code, first, allOk, failMsg));
      return { ok: allOk };
    }
    function animate(L, res, done) {
      const W = parseMap(layout.map);
      drawGrid(W);
      const bot = $('.pb-bot', board), bag = $('.pb-bag', bot);
      runBtn.disabled = true;
      out.innerHTML = '';
      if (res.logs.length) out.append(h('pre', { class: 'pb-log' }, res.logs.join('\n')));
      playing = [];
      let t = 200, bagN = 0;
      res.actions.forEach(a => {
        playing.push(setTimeout(() => {
          bubble.hidden = true;
          if (a.t === 'move') placeBot(bot, a, W);
          if (a.t === 'bonk') { bot.classList.remove('bonk'); void bot.offsetWidth; bot.classList.add('bonk'); }
          if (a.t === 'oops') { bot.classList.remove('bonk'); void bot.offsetWidth; bot.classList.add('bonk'); }
          if (a.t === 'pick') { const c = $(`.pb-cell[data-k="${a.k}"] .pb-packet`, board); if (c) { c.classList.add('gone'); setTimeout(() => c.remove(), 250); } bagN++; bag.textContent = bagN; bag.classList.add('on'); }
          if (a.t === 'drop') { const cell = $(`.pb-cell[data-k="${a.k}"]`, board); cell.append(h('span', { class: 'pb-packet', html: ART.packet(COLORS[a.c]) })); bagN--; bag.textContent = bagN; bag.classList.toggle('on', bagN > 0); }
          if (a.t === 'deliver') { const s = $(`.pb-cell[data-k="${a.k}"] .pb-server`, board); if (s) { s.classList.remove('got'); void s.offsetWidth; s.classList.add('got'); } bagN = 0; bag.classList.remove('on'); }
          if (a.t === 'say') { bubble.hidden = false; bubble.textContent = a.msg; }
        }, t));
        t += a.t === 'say' ? speed * 3 : speed;
      });
      playing.push(setTimeout(() => { playing = null; runBtn.disabled = false; done(); }, t + 250));
    }
    function finish(L, code, res, allOk, failMsg) {
      if (res.error) {
        const ln = lineOf(res.error);
        const name = res.error instanceof Halt ? '' : res.error.name + ': ';
        say(`<b>✗ ${name}${esc(res.error.message)}</b>${ln ? ` <span class="pb-ln">(line ${ln})</span>` : ''}`, 'bad');
      } else if (!res.ok) say(`<b>✗ Not yet.</b> ${esc(res.why)}`, 'bad');
      else if (!allOk) say(`<b>✗ Almost!</b> ${failMsg}`, 'bad');
      else win(L, code);
      if (res.logs.length) out.prepend(h('pre', { class: 'pb-log' }, res.logs.join('\n')));
    }
    function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
    function win(L, code) {
      const s = stars(L, code, true);
      const best = Math.max(s, store.get('stars' + L.id, 0));
      store.set('stars' + L.id, best);
      paintLevels();
      const missing = [];
      const lines = code.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//')).length;
      if (lines > L.lines) missing.push(`make it ${L.lines} lines or fewer (yours: ${lines})`);
      if (L.mustUse && !L.mustUse.test(code)) missing.push(`use ${mdx(L.mustText)}`);
      say(`<div class="pb-win"><span class="pb-stars">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</span><b>Level ${L.id} complete!</b>${L.tests ? ` Tested on ${L.tests} different maps.` : ''}${missing.length ? `<br>For 3 stars: ${missing.join(' and ')}.` : ' Perfect!'}</div>`, 'good');
      if (cur < LEVELS.length - 1) out.append(h('button', { class: 'btn small', onclick: () => { cur++; store.set('level', cur); load(); window.scrollTo({ top: root.offsetTop - 70, behavior: 'smooth' }); } }, 'Next level →'));
      else out.append(h('p', null, '🏆 You finished every level! Try to get 3 stars on all of them.'));
      confetti();
    }
    function runServerUI(L, code) {
      const res = runServer(L, code);
      drawServerLevel(L);
      out.innerHTML = '';
      runBtn.disabled = true;
      playing = [];
      res.results.forEach((x, i) => playing.push(setTimeout(() => {
        const row = $(`.pb-req[data-i="${i}"]`, board);
        row.classList.add('sent');
        playing.push(setTimeout(() => {
          const cell = $('.pb-req-res', row);
          const shown = x.status === undefined || x.status === null ? '—' : x.status;
          cell.textContent = x.pass ? `${shown} ✓` : `${shown} ✗ (want ${x.r.want})`;
          row.classList.add(x.pass ? 'pass' : 'fail');
          if (x.note) row.append(h('div', { class: 'pb-req-note' }, x.note));
        }, speed));
      }, 200 + i * speed * 2)));
      playing.push(setTimeout(() => {
        playing = null; runBtn.disabled = false;
        if (res.error) { const ln = lineOf(res.error); say(`<b>✗ ${res.error instanceof Halt ? '' : res.error.name + ': '}${esc(res.error.message)}</b>${ln ? ` <span class="pb-ln">(line ${ln})</span>` : ''}`, 'bad'); }
        else if (!res.ok) say(`<b>✗ Not yet.</b> ${res.results.filter(x => !x.pass).length} request(s) got the wrong answer — look at the red ones.`, 'bad');
        else win(L, code);
        if (res.logs.length) out.prepend(h('pre', { class: 'pb-log' }, res.logs.join('\n')));
      }, 200 + res.results.length * speed * 2 + speed));
      return { ok: res.ok };
    }
    function confetti() {
      const box = h('div', { class: 'pb-confetti', 'aria-hidden': 'true' });
      const colors = ['#F08B3E', '#3FBC7B', '#6A9BF2', '#A88BF5', '#F07AA8', '#F2B33D'];
      for (let i = 0; i < 60; i++) box.append(h('i', { style: { left: (Math.random() * 100) + '%', background: colors[i % colors.length], animationDelay: (Math.random() * 300) + 'ms', animationDuration: (1000 + Math.random() * 900) + 'ms' } }));
      root.append(box); setTimeout(() => box.remove(), 2400);
    }
    function apiCard() {
      const rows = [
        ["move('right')", "one step: 'right', 'left', 'up' or 'down'"],
        ['pick()', 'pick up the packet under the robot (the bag holds many)'],
        ['drop()', 'drop everything — on a server, that delivers it'],
        ["look('right')", "what's next to the robot: 'wall', 'empty', 'packet' or 'server'"],
        ['here()', "what's under the robot: 'empty', 'packet' or 'server'"],
        ['holding()', 'how many packets are in the bag'],
        ["say('hi')", 'the robot shows a speech bubble'],
        ['console.log(x)', 'print something under the board'],
      ];
      return h('details', { class: 'pb-api', open: true }, h('summary', null, '🤖 Robot commands'),
        h('table', null, h('tbody', null, rows.map(([c, d]) => h('tr', null, h('td', null, h('code', null, c)), h('td', null, d))))));
    }

    // self-test: ?selftest runs every level's solution (grid levels on 5 random maps)
    window.__packetBotSelfTest = () => LEVELS.map(L => {
      if (L.kind === 'server') return `L${L.id} ${runServer(L, L.solution).ok ? 'PASS' : 'FAIL'} · starter ${runServer(L, L.starter).ok ? 'passes (bad!)' : 'fails (good)'}`;
      let ok = true; for (let i = 0; i < 5; i++) { const r = runGrid(L, L.solution, newLayout(L)); if (!r.ok) { ok = false; break; } }
      const st = stars(L, L.solution, true);
      const starterOk = runGrid(L, L.starter, newLayout(L)).ok;
      return `L${L.id} ${ok ? 'PASS' : 'FAIL'} ${st}★ · starter ${starterOk ? 'passes (bad!)' : 'fails (good)'}`;
    });
    load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
