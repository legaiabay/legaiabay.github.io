/* LearnVulCode — additional vulnerability classes (batch 2) + popularity ordering.
 * Pushed into LVC.channels; each carries inline alt (node/py) + langs.
 * Finally assigns a popularity rank to ALL classes and sorts most-popular first.
 * All code DISPLAY-ONLY; outputs simulated client-side.
 */
window.LVC = window.LVC || {};

LVC.channels.push(
  {
    id: 'nosqli', name: 'NoSQL Injection', short: 'NoSQLi', cwe: 'CWE-943', severity: 'HIGH',
    accent: '#fb923c', icon: 'database', pop: 21,
    tagline: 'Operators, not literals.',
    description: 'NoSQL Injection passes attacker JSON straight into a query, so Mongo operators like {"$ne":""} or {"$gt":""} replace literal values and bypass authentication or dump data.',
    language: 'php',
    vulnerable:
`<?php
// login.php — raw JSON into Mongo filter
$b = json_decode(file_get_contents('php://input'), true);
$filter = ['user' => $b['user'], 'pass' => $b['pass']];
$u = $users->findOne($filter);
if ($u) { $_SESSION['uid'] = $u['_id']; echo 'Welcome'; }
else echo 'Invalid';`,
    patched:
`<?php
// login.php — enforce scalars, reject operator objects
$b = json_decode(file_get_contents('php://input'), true);
if (is_array($b['user']) || is_array($b['pass'])) { http_response_code(400); exit('Bad input'); }
$filter = ['user' => (string) $b['user'], 'pass' => (string) $b['pass']];
$u = $users->findOne($filter);
if ($u) { $_SESSION['uid'] = $u['_id']; echo 'Welcome'; }
else echo 'Invalid';`,
    sourceLines: [2], sinkLines: [3, 4], fixLines: [3, 4],
    payload: '{"user":"admin","pass":{"$ne":""}}',
    inputLabel: 'pass', inputValue: '{"$ne":""}',
    anatomy: [
      { text: '{"user":"admin",', label: 'Target account', desc: 'A known username to authenticate as.', color: '#f59e0b' },
      { text: '"pass":{"$ne":""}}', label: 'Operator injection', desc: 'pass becomes a query object, not a string.', color: '#ef4444' },
      { text: '$ne', label: 'Not-equal operator', desc: '"not equal to empty" matches ANY stored password.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'json', caption: 'findOne({user:"admin", pass:{$ne:""}}) matches the admin row', data: { session: 'uid=admin', note: 'authenticated without knowing the password' }, warn: true, note: 'Operator bypassed the password check.' },
    outputPatched: { kind: 'http', caption: 'Non-scalar input rejected', status: 400, statusText: 'Bad Request', body: 'Bad input', note: 'Operators never reach the query.' },
    replay: [
      { kind: 'source', text: 'The login body is decoded and passed straight into a Mongo filter.' },
      { kind: 'inject', text: 'The attacker sends pass as {"$ne":""} instead of a string.' },
      { kind: 'break', text: 'Mongo interprets $ne as an operator: "password not equal to empty".' },
      { kind: 'leak', text: 'The filter matches the admin row; a session is issued without the password.' },
      { kind: 'patch', text: 'Reject non-scalar input and cast to string before building the filter.' },
      { kind: 'safe', text: 'The operator object is rejected with 400; only literals reach the query.' }
    ],
    fixSummary: 'Validate/cast input to scalars; reject operator objects; use schema validation.',
    alt: {
      node: {
        vulnerable:
`// login.js — raw body into Mongo filter
app.post('/login', async (req, res) => {
  const u = await users.findOne({ user: req.body.user, pass: req.body.pass });
  if (u) { req.session.uid = u._id; res.send('Welcome'); } else res.send('Invalid');
});`,
        patched:
`// login.js — reject non-string input
app.post('/login', async (req, res) => {
  if (typeof req.body.user !== 'string' || typeof req.body.pass !== 'string') return res.status(400).send('Bad input');
  const u = await users.findOne({ user: req.body.user, pass: req.body.pass });
  if (u) { req.session.uid = u._id; res.send('Welcome'); } else res.send('Invalid');
});`,
        sourceLines: [2], sinkLines: [2], fixLines: [2]
      },
      py: {
        vulnerable:
`# login.py — raw JSON into pymongo filter
@app.route('/login', methods=['POST'])
def login():
    b = request.get_json()
    u = users.find_one({'user': b['user'], 'pass': b['pass']})
    if u: session['uid'] = str(u['_id']); return 'Welcome'
    return 'Invalid'`,
        patched:
`# login.py — enforce str, reject dict
@app.route('/login', methods=['POST'])
def login():
    b = request.get_json()
    if not isinstance(b['user'], str) or not isinstance(b['pass'], str): abort(400)
    u = users.find_one({'user': b['user'], 'pass': b['pass']})
    if u: session['uid'] = str(u['_id']); return 'Welcome'
    return 'Invalid'`,
        sourceLines: [4], sinkLines: [4], fixLines: [4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'ssti', name: 'Server-Side Template Injection', short: 'SSTI', cwe: 'CWE-1336', severity: 'CRITICAL',
    accent: '#e879f9', icon: 'code', pop: 20,
    tagline: 'Your input becomes the template.',
    description: 'SSTI concatenates user input into template source instead of passing it as data. The engine evaluates expressions ({{7*7}}) and, via engine internals, can reach remote code execution.',
    language: 'php',
    vulnerable:
`<?php
// greet.php — input rendered as template source
$name = $_GET['name'];
echo $twig->render('Hello ' . $name);`,
    patched:
`<?php
// greet.php — input passed as data, not source
$name = $_GET['name'];
echo $twig->render('greet.twig', ['name' => $name]);`,
    sourceLines: [2], sinkLines: [3], fixLines: [3],
    payload: '{{7*7}}',
    inputLabel: 'name', inputValue: '{{7*7}}',
    anatomy: [
      { text: '{{', label: 'Open evaluation', desc: 'Marks the start of a template expression the engine will evaluate.', color: '#ef4444' },
      { text: '7*7', label: 'Probe expression', desc: 'A harmless arithmetic probe; if it renders 49, injection is confirmed.', color: '#f59e0b' },
      { text: '}}', label: 'Close evaluation', desc: 'Ends the expression; deeper payloads reach engine internals for RCE.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'text', caption: 'Template evaluated the payload', message: 'Hello 49', note: '49 proves server-side evaluation; escalation leads to RCE.' },
    outputPatched: { kind: 'text', caption: 'Input escaped as data', message: 'Hello {{7*7}}', note: 'Rendered literally; no evaluation.' },
    replay: [
      { kind: 'source', text: 'User input is concatenated into the template string.' },
      { kind: 'inject', text: 'The attacker supplies {{7*7}} as the name.' },
      { kind: 'break', text: 'The engine parses and evaluates the expression server-side.' },
      { kind: 'leak', text: 'Output shows 49; deeper payloads reach RCE via engine internals.' },
      { kind: 'patch', text: 'Pass input as template data (context), never as source.' },
      { kind: 'safe', text: 'The payload renders as literal text; nothing is evaluated.' }
    ],
    fixSummary: 'Never render user input as template source; pass as data; use sandboxed/logic-less templates.',
    alt: {
      node: {
        vulnerable:
`// greet.js — renderString on user input
app.get('/greet', (req, res) => {
  res.send(nunjucks.renderString('Hello ' + req.query.name));
});`,
        patched:
`// greet.js — render a fixed template with data
app.get('/greet', (req, res) => {
  res.send(nunjucks.render('greet.njk', { name: req.query.name }));
});`,
        sourceLines: [2], sinkLines: [2], fixLines: [2]
      },
      py: {
        vulnerable:
`# greet.py — Template(user input)
@app.route('/greet')
def greet():
    return Template('Hello ' + request.args['name']).render()`,
        patched:
`# greet.py — fixed template + context
@app.route('/greet')
def greet():
    return render_template('greet.html', name=request.args['name'])`,
        sourceLines: [3], sinkLines: [3], fixLines: [3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'ldap', name: 'LDAP Injection', short: 'LDAPi', cwe: 'CWE-90', severity: 'HIGH',
    accent: '#22d3ee', icon: 'code', pop: 27,
    tagline: 'Break the filter, match everything.',
    description: 'LDAP Injection concatenates input into an LDAP filter. Metacharacters let the attacker close the filter and add always-true clauses, bypassing auth or enumerating the directory.',
    language: 'php',
    vulnerable:
`<?php
// search.php — LDAP filter concat
$uid = $_GET['uid'];
$filter = "(uid=" . $uid . ")";
$sr = ldap_search($conn, $base, $filter);`,
    patched:
`<?php
// search.php — escape filter metacharacters
$uid = ldap_escape($_GET['uid'], '', LDAP_ESCAPE_FILTER);
$filter = "(uid=" . $uid . ")";
$sr = ldap_search($conn, $base, $filter);`,
    sourceLines: [2], sinkLines: [3, 4], fixLines: [2],
    payload: '*) (uid=*)) (|(uid=*',
    inputLabel: 'uid', inputValue: '*) (uid=*)) (|(uid=*',
    anatomy: [
      { text: '*)', label: 'Close + wildcard', desc: 'Closes the intended clause and matches any value.', color: '#ef4444' },
      { text: '(uid=*)', label: 'Always-true clause', desc: 'An extra clause that matches every entry.', color: '#f59e0b' },
      { text: '(|(...))', label: 'OR wrapper', desc: 'Combines clauses so the filter always succeeds.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'Resulting filter matches all entries', lines: ['(uid=*)(uid=*))(|(uid=*)', '→ returns entire directory'], note: 'Filter bypassed; directory enumerated.' },
    outputPatched: { kind: 'terminal', caption: 'Metacharacters escaped to literals', lines: ['(uid=\\2a\\29...)', '→ no match'], note: 'Escaped input cannot alter filter logic.' },
    replay: [
      { kind: 'source', text: 'The uid parameter is concatenated into an LDAP filter.' },
      { kind: 'inject', text: 'The attacker injects filter metacharacters and extra clauses.' },
      { kind: 'break', text: 'The crafted filter closes the original clause and adds always-true logic.' },
      { kind: 'leak', text: 'The search returns the whole directory / bypasses auth.' },
      { kind: 'patch', text: 'Escape LDAP filter metacharacters before interpolation.' },
      { kind: 'safe', text: 'Escaped input is a literal; the filter logic is unchanged.' }
    ],
    fixSummary: 'Escape LDAP filter metacharacters (ldap_escape / escape_filter_chars); validate input.',
    alt: {
      node: {
        vulnerable:
`// search.js — filter concat
app.get('/search', (req, res) => {
  const filter = '(uid=' + req.query.uid + ')';
  client.search(base, { filter }, (e, r) => res.json(entries(r)));
});`,
        patched:
`// search.js — escape filter chars
app.get('/search', (req, res) => {
  const filter = '(uid=' + ldapEscape.filter(req.query.uid) + ')';
  client.search(base, { filter }, (e, r) => res.json(entries(r)));
});`,
        sourceLines: [2], sinkLines: [2, 3], fixLines: [2]
      },
      py: {
        vulnerable:
`# search.py — filter concat
@app.route('/search')
def search():
    filt = '(uid=%s)' % request.args['uid']
    return jsonify(conn.search(base, filt))`,
        patched:
`# search.py — escape_filter_chars
@app.route('/search')
def search():
    filt = '(uid=%s)' % escape_filter_chars(request.args['uid'])
    return jsonify(conn.search(base, filt))`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'lfi', name: 'Local/Remote File Inclusion', short: 'LFI/RFI', cwe: 'CWE-98', severity: 'CRITICAL',
    accent: '#f43f5e', icon: 'folder', pop: 25,
    tagline: 'include() anything, run anything.',
    description: 'File Inclusion passes a user-controlled path to include/require. Wrappers (php://input) or poisoned logs turn inclusion into remote code execution; traversal reads arbitrary files.',
    language: 'php',
    vulnerable:
`<?php
// page.php — include user path
$page = $_GET['page'];
include($page . '.php');`,
    patched:
`<?php
// page.php — allowlist pages only
$allow = ['home', 'about', 'contact'];
$page = in_array($_GET['page'], $allow, true) ? $_GET['page'] : 'home';
include($page . '.php');`,
    sourceLines: [2], sinkLines: [3], fixLines: [2, 3],
    payload: 'php://input',
    inputLabel: 'page', inputValue: 'php://input',
    anatomy: [
      { text: 'php://', label: 'Stream wrapper', desc: 'PHP wrappers let include read from streams, not just files.', color: '#ef4444' },
      { text: 'input', label: 'Request body stream', desc: 'php://input is the raw POST body — attacker-controlled PHP.', color: '#f59e0b' },
      { text: '<?php … ?>', label: 'POST body code', desc: 'The included body executes as PHP → RCE.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'include(php://input) executes the POST body', lines: ['uid=33(www-data) gid=33(www-data)'], note: 'Remote code execution via inclusion.' },
    outputPatched: { kind: 'text', caption: 'Allowlist forces a safe page', message: 'home page rendered', note: 'User path never reaches include.' },
    replay: [
      { kind: 'source', text: 'The page parameter controls what include() loads.' },
      { kind: 'inject', text: 'The attacker sets page=php://input and posts PHP in the body.' },
      { kind: 'break', text: 'include reads the POST body stream as PHP source.' },
      { kind: 'leak', text: 'The body executes → remote code execution.' },
      { kind: 'patch', text: 'Allowlist page names; never include a user-supplied path.' },
      { kind: 'safe', text: 'Only allowlisted pages are included; wrappers are unreachable.' }
    ],
    fixSummary: 'Allowlist includable pages; avoid dynamic include; disable dangerous wrappers.',
    alt: {
      node: {
        vulnerable:
`// page.js — read user path
app.get('/page', (req, res) => {
  res.send(fs.readFileSync('pages/' + req.query.page, 'utf8'));
});`,
        patched:
`// page.js — allowlist + confine
const allow = ['home', 'about', 'contact'];
app.get('/page', (req, res) => {
  const p = allow.includes(req.query.page) ? req.query.page : 'home';
  res.send(fs.readFileSync('pages/' + p + '.html', 'utf8'));
});`,
        sourceLines: [2], sinkLines: [2], fixLines: [1, 3]
      },
      py: {
        vulnerable:
`# page.py — open user path
@app.route('/page')
def page():
    return open('pages/' + request.args['page']).read()`,
        patched:
`# page.py — allowlist
ALLOW = {'home', 'about', 'contact'}
@app.route('/page')
def page():
    p = request.args['page'] if request.args['page'] in ALLOW else 'home'
    return open('pages/' + p + '.html').read()`,
        sourceLines: [3], sinkLines: [3], fixLines: [1, 4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'crlf', name: 'CRLF / Header Injection', short: 'CRLF', cwe: 'CWE-113', severity: 'MEDIUM',
    accent: '#a3e635', icon: 'code', pop: 26,
    tagline: 'A newline splits the response.',
    description: 'CRLF Injection puts raw \\r\\n into a header value, letting the attacker inject extra headers or split the response (cache poisoning, session fixation, XSS via body).',
    language: 'php',
    vulnerable:
`<?php
// redirect.php — raw input into a header
$lang = $_GET['lang'];
header("X-Lang: " . $lang);`,
    patched:
`<?php
// redirect.php — strip CR/LF from header values
$lang = str_replace(["\r", "\n"], '', $_GET['lang']);
header("X-Lang: " . $lang);`,
    sourceLines: [2], sinkLines: [3], fixLines: [2],
    payload: 'en%0d%0aSet-Cookie:%20session=attacker',
    inputLabel: 'lang', inputValue: 'en\\r\\nSet-Cookie: session=attacker',
    anatomy: [
      { text: '%0d%0a', label: 'CRLF', desc: 'Encoded carriage-return + line-feed terminates the header line.', color: '#ef4444' },
      { text: 'Set-Cookie:', label: 'Injected header', desc: 'A new header the attacker controls.', color: '#f59e0b' },
      { text: 'session=attacker', label: 'Attacker value', desc: 'Fixates a session or poisons caches.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'http', caption: 'Response carries an injected header', status: 200, statusText: 'OK', body: 'X-Lang: en\nSet-Cookie: session=attacker', note: 'Attacker injected a Set-Cookie header.' },
    outputPatched: { kind: 'http', caption: 'CRLF stripped', status: 200, statusText: 'OK', body: 'X-Lang: enSet-Cookie: session=attacker', note: 'No line break; single harmless header.' },
    replay: [
      { kind: 'source', text: 'A query parameter is placed into a response header.' },
      { kind: 'inject', text: 'The attacker embeds %0d%0a plus a new header.' },
      { kind: 'break', text: 'The CRLF ends the intended header and starts an injected one.' },
      { kind: 'leak', text: 'Set-Cookie (or a split body) is delivered to the victim / cache.' },
      { kind: 'patch', text: 'Strip or encode CR/LF in header values.' },
      { kind: 'safe', text: 'No line break survives; only the intended header is sent.' }
    ],
    fixSummary: 'Strip/encode CRLF in header values; use framework header APIs that validate.',
    alt: {
      node: {
        vulnerable:
`// redirect.js — raw header
app.get('/r', (req, res) => {
  res.set('X-Lang', req.query.lang); res.send('ok');
});`,
        patched:
`// redirect.js — strip CRLF
app.get('/r', (req, res) => {
  res.set('X-Lang', String(req.query.lang).replace(/[\r\n]/g, '')); res.send('ok');
});`,
        sourceLines: [2], sinkLines: [2], fixLines: [2]
      },
      py: {
        vulnerable:
`# redirect.py — raw header
@app.route('/r')
def r():
    resp = make_response('ok'); resp.headers['X-Lang'] = request.args['lang']; return resp`,
        patched:
`# redirect.py — strip CRLF
@app.route('/r')
def r():
    resp = make_response('ok'); resp.headers['X-Lang'] = request.args['lang'].replace('\r', '').replace('\n', ''); return resp`,
        sourceLines: [3], sinkLines: [3], fixLines: [3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'jwt', name: 'JWT / Session Flaws', short: 'JWT', cwe: 'CWE-347', severity: 'HIGH',
    accent: '#fbbf24', icon: 'key', pop: 19,
    tagline: 'alg=none, no signature needed.',
    description: 'JWT flaws accept the algorithm from the token (alg=none), skip signature verification, or use weak secrets — letting attackers forge arbitrary claims (e.g. admin).',
    language: 'php',
    vulnerable:
`<?php
// api.php — trust alg from token
$p = explode('.', $_GET['token']);
$h = json_decode(base64_decode($p[0]), true);
$payload = json_decode(base64_decode($p[1]), true);
if ($h['alg'] === 'none' || hash_hmac('sha256', "$p[0].$p[1]", $secret) === $p[2]) {
    $_SESSION['uid'] = $payload['uid']; echo 'OK';
}`,
    patched:
`<?php
// api.php — pin alg + always verify signature
$p = explode('.', $_GET['token']);
$h = json_decode(base64_decode($p[0]), true);
if ($h['alg'] !== 'HS256') { http_response_code(401); exit; }
if (!hash_equals(hash_hmac('sha256', "$p[0].$p[1]", $secret), $p[2])) { http_response_code(401); exit; }
$payload = json_decode(base64_decode($p[1]), true);
$_SESSION['uid'] = $payload['uid']; echo 'OK';`,
    sourceLines: [2], sinkLines: [5], fixLines: [4, 5],
    payload: 'eyJhbGciOiJub25lIn0.eyJ1aWQiOjF9.',
    inputLabel: 'token', inputValue: 'eyJhbGciOiJub25lIn0.eyJ1aWQiOjF9.',
    anatomy: [
      { text: 'eyJhbGciOiJub25lIn0', label: 'Header alg=none', desc: 'Declares "no algorithm" so no signature is expected.', color: '#ef4444' },
      { text: 'eyJ1aWQiOjF9', label: 'Forged payload', desc: 'Attacker-chosen claims (uid=1 / admin).', color: '#f59e0b' },
      { text: '(empty)', label: 'Empty signature', desc: 'Trailing dot with no signature; accepted when alg=none.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'json', caption: 'Token accepted with alg=none', data: { session: 'uid=1 (admin)', verified: false }, warn: true, note: 'Forged admin token accepted without a signature.' },
    outputPatched: { kind: 'http', caption: 'alg pinned + signature required', status: 401, statusText: 'Unauthorized', body: 'invalid token', note: 'none rejected; signature must verify.' },
    replay: [
      { kind: 'source', text: 'The API reads a JWT from the request.' },
      { kind: 'inject', text: 'The attacker crafts a token with alg=none and admin claims.' },
      { kind: 'break', text: 'The server trusts the token\'s alg and skips verification for none.' },
      { kind: 'leak', text: 'Forged admin claims are accepted; session elevated.' },
      { kind: 'patch', text: 'Pin the algorithm and always verify the signature with a strong secret.' },
      { kind: 'safe', text: 'alg=none is rejected; unsigned tokens fail with 401.' }
    ],
    fixSummary: 'Pin algorithms, always verify signatures, strong secret, enforce exp/aud; prefer server-side sessions.',
    alt: {
      node: {
        vulnerable:
`// api.js — decode without verify
app.get('/api', (req, res) => {
  const payload = jwt.decode(req.query.token);
  req.session.uid = payload.uid; res.send('OK');
});`,
        patched:
`// api.js — verify with pinned alg
app.get('/api', (req, res) => {
  const payload = jwt.verify(req.query.token, secret, { algorithms: ['HS256'] });
  req.session.uid = payload.uid; res.send('OK');
});`,
        sourceLines: [2], sinkLines: [2, 3], fixLines: [2]
      },
      py: {
        vulnerable:
`# api.py — decode without verification
@app.route('/api')
def api():
    payload = jwt.decode(request.args['token'], options={'verify_signature': False})
    session['uid'] = payload['uid']; return 'OK'`,
        patched:
`# api.py — verify with pinned algorithms
@app.route('/api')
def api():
    payload = jwt.decode(request.args['token'], secret, algorithms=['HS256'])
    session['uid'] = payload['uid']; return 'OK'`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'reset', name: 'Insecure Password Reset', short: 'Reset', cwe: 'CWE-640', severity: 'HIGH',
    accent: '#db2777', icon: 'lock', pop: 24,
    tagline: 'A guessable reset token.',
    description: 'Password reset tokens built from predictable values (md5(user+time)) or leaked via Referer/host-header let an attacker guess or capture the token and take over the account.',
    language: 'php',
    vulnerable:
`<?php
// reset.php — predictable token
$token = md5($user . time());
mail($email, "Reset", "https://app/reset?token=$token");`,
    patched:
`<?php
// reset.php — CSPRNG token + expiry + single-use
$token = bin2hex(random_bytes(32));
$store->set($token, ['uid' => $uid, 'exp' => time() + 900]);
mail($email, "Reset", "https://app/reset?token=$token");`,
    sourceLines: [2], sinkLines: [2, 3], fixLines: [2, 3],
    payload: 'md5(user + time()) brute-force window',
    inputLabel: 'token', inputValue: 'md5(user+time) guess',
    anatomy: [
      { text: 'md5(', label: 'Weak hash', desc: 'Fast hash of low-entropy input.', color: '#ef4444' },
      { text: '$user . time()', label: 'Predictable seed', desc: 'Username + timestamp are guessable within a small window.', color: '#f59e0b' },
      { text: ')', label: 'Guessable token', desc: 'Attacker enumerates the window to reproduce the token.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'Attacker reproduces the token', lines: ['md5(admin+1700000000) = candidate', 'GET /reset?token=candidate → password changed'], note: 'Account takeover via guessed token.' },
    outputPatched: { kind: 'http', caption: 'Random token not guessable', status: 400, statusText: 'Bad Request', body: 'invalid or expired token', note: 'CSPRNG token + expiry defeats guessing.' },
    replay: [
      { kind: 'source', text: 'Reset token is derived from username + current time.' },
      { kind: 'inject', text: 'The attacker requests a reset for the victim and enumerates the time window.' },
      { kind: 'break', text: 'md5(user+time) is reproducible; the token is guessed.' },
      { kind: 'leak', text: 'The attacker sets a new password → account takeover.' },
      { kind: 'patch', text: 'Use a CSPRNG token with short expiry and single-use storage.' },
      { kind: 'safe', text: 'Random tokens are unguessable; expired/reused tokens rejected.' }
    ],
    fixSummary: 'CSPRNG reset tokens, short expiry, single-use, rate-limit; never leak tokens via URL/Referer.',
    alt: {
      node: {
        vulnerable:
`// reset.js — Math.random token
app.post('/reset', (req, res) => {
  const token = Math.random().toString(36).slice(2);
  mail(req.body.email, token); res.send('sent');
});`,
        patched:
`// reset.js — crypto random + expiry
app.post('/reset', (req, res) => {
  const token = crypto.randomBytes(32).toString('hex');
  store.set(token, { uid, exp: Date.now() + 900000 });
  mail(req.body.email, token); res.send('sent');
});`,
        sourceLines: [2], sinkLines: [2, 3], fixLines: [2, 3]
      },
      py: {
        vulnerable:
`# reset.py — predictable token
@app.route('/reset', methods=['POST'])
def reset():
    token = hashlib.md5((user + str(int(time.time()))).encode()).hexdigest()
    mail(email, token); return 'sent'`,
        patched:
`# reset.py — secrets token + expiry
@app.route('/reset', methods=['POST'])
def reset():
    token = secrets.token_urlsafe(32)
    store[token] = {'uid': uid, 'exp': time.time() + 900}
    mail(email, token); return 'sent'`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3, 4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'crypto', name: 'Cryptographic Failures', short: 'Crypto', cwe: 'CWE-327', severity: 'HIGH',
    accent: '#94a3b8', icon: 'shield', pop: 7,
    tagline: 'MD5 is not a password hash.',
    description: 'Weak or missing cryptography: fast unsalted hashes (MD5/SHA1), plaintext storage, hardcoded keys, or missing TLS let attackers recover secrets or intercept data.',
    language: 'php',
    vulnerable:
`<?php
// register.php — MD5, no salt
$hash = md5($_POST['pass']);
mysqli_query($conn, "INSERT INTO users(pass) VALUES('$hash')");`,
    patched:
`<?php
// register.php — bcrypt via password_hash
$hash = password_hash($_POST['pass'], PASSWORD_BCRYPT);
$stmt = $conn->prepare("INSERT INTO users(pass) VALUES(?)");
$stmt->bind_param("s", $hash); $stmt->execute();`,
    sourceLines: [2], sinkLines: [2, 3], fixLines: [2],
    payload: 'hashcat -m 0 hashes.txt rockyou.txt',
    inputLabel: 'hash', inputValue: 'md5 dump → hashcat',
    anatomy: [
      { text: 'md5(', label: 'Fast hash', desc: 'MD5 is designed for speed — billions of guesses/sec on GPU.', color: '#ef4444' },
      { text: 'no salt', label: 'Unsalted', desc: 'Identical passwords share hashes; rainbow tables apply.', color: '#f59e0b' },
      { text: ')', label: 'Crackable', desc: 'Weak passwords fall in seconds.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'GPU crack of the MD5 dump', lines: ['5f4dcc3b5aa765d61d8327deb882cf99 → password', 'e10adc3949ba59abbe56e057f20f883e → 123456'], note: 'Plaintext passwords recovered.' },
    outputPatched: { kind: 'terminal', caption: 'bcrypt is slow + salted', lines: ['$2y$10$… (cost 10, per-user salt)', 'hashcat: impractical at scale'], note: 'Adaptive hash defeats bulk cracking.' },
    replay: [
      { kind: 'source', text: 'Passwords are hashed with fast unsalted MD5.' },
      { kind: 'inject', text: 'A breach leaks the hash table.' },
      { kind: 'break', text: 'GPU cracking + rainbow tables reverse weak hashes quickly.' },
      { kind: 'leak', text: 'Plaintext passwords recovered; accounts compromised.' },
      { kind: 'patch', text: 'Use adaptive salted hashes (bcrypt/argon2) via password_hash.' },
      { kind: 'safe', text: 'Slow per-user-salted hashes make bulk cracking impractical.' }
    ],
    fixSummary: 'Use bcrypt/argon2 (password_hash), salt, TLS in transit, encrypt at rest, manage keys properly.',
    alt: {
      node: {
        vulnerable:
`// register.js — md5
app.post('/register', (req, res) => {
  const hash = crypto.createHash('md5').update(req.body.pass).digest('hex');
  db.save(hash); res.send('ok');
});`,
        patched:
`// register.js — bcrypt
app.post('/register', (req, res) => {
  const hash = bcrypt.hashSync(req.body.pass, 10);
  db.save(hash); res.send('ok');
});`,
        sourceLines: [2], sinkLines: [2, 3], fixLines: [2]
      },
      py: {
        vulnerable:
`# register.py — md5
@app.route('/register', methods=['POST'])
def register():
    h = hashlib.md5(request.form['pass'].encode()).hexdigest()
    db.save(h); return 'ok'`,
        patched:
`# register.py — bcrypt
@app.route('/register', methods=['POST'])
def register():
    h = bcrypt.hashpw(request.form['pass'].encode(), bcrypt.gensalt())
    db.save(h); return 'ok'`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'juggling', name: 'Type Juggling / Magic Hashes', short: 'Juggling', cwe: 'CWE-697', severity: 'MEDIUM',
    accent: '#65a30d', icon: 'code', pop: 28,
    tagline: '"0e…" == "0e…" is true.',
    description: 'PHP loose comparison (==) treats "0e…"-style strings as numeric zero in scientific notation, so two different MD5 "magic hashes" compare equal — bypassing hash checks.',
    language: 'php',
    vulnerable:
`<?php
// auth.php — loose compare of hashes
if (md5($_POST['pass']) == $stored_hash) { echo 'Welcome'; }`,
    patched:
`<?php
// auth.php — constant-time strict compare
if (hash_equals($stored_hash, md5($_POST['pass']))) { echo 'Welcome'; }`,
    sourceLines: [2], sinkLines: [2], fixLines: [2],
    payload: '240610708',
    inputLabel: 'pass', inputValue: '240610708',
    anatomy: [
      { text: '0e462097…', label: 'Magic hash', desc: 'MD5 of "240610708" looks like 0 × 10^n in scientific notation.', color: '#ef4444' },
      { text: '==', label: 'Loose compare', desc: 'PHP coerces both "0e…" strings to float 0.', color: '#f59e0b' },
      { text: '0 == 0', label: 'False equality', desc: 'Different hashes compare equal → auth bypass.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'text', caption: 'Loose compare of two magic hashes', message: '0e462097… == 0e8300… → true → Welcome', note: 'Auth bypassed without the real password.' },
    outputPatched: { kind: 'text', caption: 'hash_equals strict compare', message: 'hash_equals(...) → false → denied', note: 'String-exact, timing-safe compare.' },
    replay: [
      { kind: 'source', text: 'The app compares an MD5 of input to a stored hash with ==.' },
      { kind: 'inject', text: 'The attacker supplies a known magic-hash preimage (240610708).' },
      { kind: 'break', text: 'Both hashes are "0e…" strings; == coerces them to 0.' },
      { kind: 'leak', text: '0 == 0 is true; authentication bypassed.' },
      { kind: 'patch', text: 'Use hash_equals / === for hash comparison.' },
      { kind: 'safe', text: 'Exact string compare rejects the mismatched hash.' }
    ],
    fixSummary: 'Use === / hash_equals for secrets & hashes; never loose-compare security values.',
    alt: {
      node: {
        vulnerable:
`// auth.js — loose equality
app.post('/auth', (req, res) => {
  if (md5(req.body.pass) == storedHash) res.send('Welcome'); else res.send('denied');
});`,
        patched:
`// auth.js — timing-safe equal
app.post('/auth', (req, res) => {
  if (crypto.timingSafeEqual(Buffer.from(md5(req.body.pass)), Buffer.from(storedHash))) res.send('Welcome'); else res.send('denied');
});`,
        sourceLines: [2], sinkLines: [2], fixLines: [2]
      },
      py: {
        vulnerable:
`# auth.py — loose compare (coercion risk)
@app.route('/auth', methods=['POST'])
def auth():
    if md5(request.form['pass']) == stored_hash: return 'Welcome'
    return 'denied'`,
        patched:
`# auth.py — constant-time compare
@app.route('/auth', methods=['POST'])
def auth():
    if hmac.compare_digest(md5(request.form['pass']), stored_hash): return 'Welcome'
    return 'denied'`,
        sourceLines: [3], sinkLines: [3], fixLines: [3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'privesc', name: 'Privilege Escalation / Missing Access Control', short: 'PrivEsc', cwe: 'CWE-285', severity: 'HIGH',
    accent: '#dc2626', icon: 'shield', pop: 23,
    tagline: 'Logged in ≠ authorized.',
    description: 'Endpoints check authentication but not authorization, so any logged-in user can reach admin functions (vertical privilege escalation) or other tenants\' data.',
    language: 'php',
    vulnerable:
`<?php
// admin.php — auth only, no role check
if (!isset($_SESSION['uid'])) { exit('login'); }
echo $admin_panel;`,
    patched:
`<?php
// admin.php — enforce role server-side
if (!isset($_SESSION['uid'])) { exit('login'); }
if ($_SESSION['role'] !== 'admin') { http_response_code(403); exit; }
echo $admin_panel;`,
    sourceLines: [2], sinkLines: [3], fixLines: [3],
    payload: 'GET /admin.php with a normal user session',
    inputLabel: 'session', inputValue: 'user session → /admin.php',
    anatomy: [
      { text: '$_SESSION[uid]', label: 'Authenticated', desc: 'Proves who you are, not what you may do.', color: '#f59e0b' },
      { text: '(no role check)', label: 'Missing authorization', desc: 'No check that the caller is an admin.', color: '#ef4444' },
      { text: '$admin_panel', label: 'Privileged resource', desc: 'Admin functionality served to any user.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'text', caption: 'Admin panel served to a normal user', message: 'ADMIN PANEL (user role=user)', note: 'Vertical privilege escalation.' },
    outputPatched: { kind: 'http', caption: 'Role enforced', status: 403, statusText: 'Forbidden', body: 'admin only', note: 'Non-admin denied.' },
    replay: [
      { kind: 'source', text: 'A normal user session requests an admin endpoint.' },
      { kind: 'inject', text: 'The endpoint only checks that a session exists.' },
      { kind: 'break', text: 'Authentication passes but authorization is never checked.' },
      { kind: 'leak', text: 'Admin functionality is exposed to the ordinary user.' },
      { kind: 'patch', text: 'Enforce role/permission server-side on every privileged endpoint.' },
      { kind: 'safe', text: 'Non-admin sessions receive 403.' }
    ],
    fixSummary: 'Enforce authorization (role/permission) server-side per endpoint; deny by default.',
    alt: {
      node: {
        vulnerable:
`// admin.js — auth only
app.get('/admin', (req, res) => {
  if (!req.session.uid) return res.send('login');
  res.send(adminPanel);
});`,
        patched:
`// admin.js — role check
app.get('/admin', (req, res) => {
  if (!req.session.uid) return res.send('login');
  if (req.session.role !== 'admin') return res.status(403).send('admin only');
  res.send(adminPanel);
});`,
        sourceLines: [2], sinkLines: [3], fixLines: [3]
      },
      py: {
        vulnerable:
`# admin.py — auth only
@app.route('/admin')
def admin():
    if 'uid' not in session: return 'login'
    return admin_panel`,
        patched:
`# admin.py — role check
@app.route('/admin')
def admin():
    if 'uid' not in session: return 'login'
    if session.get('role') != 'admin': abort(403)
    return admin_panel`,
        sourceLines: [3], sinkLines: [4], fixLines: [4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'clickjack', name: 'Clickjacking', short: 'Clickjack', cwe: 'CWE-1021', severity: 'MEDIUM',
    accent: '#60a5fa', icon: 'layers', pop: 16,
    tagline: 'A transparent iframe over the real button.',
    description: 'Without X-Frame-Options / CSP frame-ancestors, an attacker overlays a transparent iframe of your site on a decoy page, tricking users into clicking authenticated actions.',
    language: 'php',
    vulnerable:
`<?php
// app.php — no frame protection
header("Content-Type: text/html");
echo $page;   // can be framed by any origin`,
    patched:
`<?php
// app.php — deny framing
header("X-Frame-Options: DENY");
header("Content-Security-Policy: frame-ancestors 'none'");
echo $page;`,
    sourceLines: [2], sinkLines: [2, 3], fixLines: [2, 3],
    payload: '<iframe src="https://app/transfer" style="opacity:0"></iframe>',
    inputLabel: 'frame', inputValue: 'transparent iframe overlay',
    anatomy: [
      { text: '<iframe src=app>', label: 'Framed victim site', desc: 'Your authenticated page loaded inside attacker page.', color: '#ef4444' },
      { text: 'opacity:0', label: 'Invisible overlay', desc: 'The real button is hidden beneath a decoy.', color: '#f59e0b' },
      { text: 'decoy button', label: 'Tricked click', desc: 'User clicks the decoy but hits your real action.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'text', caption: 'User click lands on framed app action', message: 'Transfer confirmed (via invisible iframe)', note: 'Action performed without user intent.' },
    outputPatched: { kind: 'text', caption: 'Framing blocked', message: 'Refused to display in a frame (frame-ancestors none)', note: 'Browser refuses to render the iframe.' },
    replay: [
      { kind: 'source', text: 'The app sends no frame-protection headers.' },
      { kind: 'inject', text: 'Attacker embeds the app in a transparent iframe over a decoy.' },
      { kind: 'break', text: 'The victim clicks the decoy, actually clicking the framed app button.' },
      { kind: 'leak', text: 'An authenticated action (transfer/delete) executes unintentionally.' },
      { kind: 'patch', text: 'Send X-Frame-Options / CSP frame-ancestors to deny framing.' },
      { kind: 'safe', text: 'The browser refuses to frame the app; overlay impossible.' }
    ],
    fixSummary: 'Set X-Frame-Options: DENY and CSP frame-ancestors; confirm sensitive actions.',
    alt: {
      node: {
        vulnerable:
`// app.js — no frame headers
app.get('/', (req, res) => { res.send(page); });`,
        patched:
`// app.js — deny framing
app.get('/', (req, res) => {
  res.set('X-Frame-Options', 'DENY');
  res.set('Content-Security-Policy', "frame-ancestors 'none'");
  res.send(page);
});`,
        sourceLines: [1], sinkLines: [1], fixLines: [2, 3]
      },
      py: {
        vulnerable:
`# app.py — no frame headers
@app.route('/')
def index():
    return page`,
        patched:
`# app.py — deny framing
@app.route('/')
def index():
    resp = make_response(page)
    resp.headers['X-Frame-Options'] = 'DENY'
    resp.headers['Content-Security-Policy'] = "frame-ancestors 'none'"
    return resp`,
        sourceLines: [3], sinkLines: [3], fixLines: [4, 5]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'misconfig', name: 'Security Misconfiguration', short: 'Misconfig', cwe: 'CWE-16', severity: 'HIGH',
    accent: '#d97706', icon: 'folder', pop: 4,
    tagline: 'Debug on, secrets in webroot.',
    description: 'Default/unsafe settings: debug mode, exposed .env/.git, directory listing, verbose errors, default credentials — leaking secrets and internals to anyone.',
    language: 'php',
    vulnerable:
`<?php
// app.php — debug + secrets under webroot
ini_set('display_errors', 1);
echo file_get_contents('.env');   // reachable via GET /.env`,
    patched:
`<?php
// app.php — debug off, secrets outside webroot
ini_set('display_errors', 0);
// .env / .git moved above webroot; dotfiles denied by server config`,
    sourceLines: [2], sinkLines: [2, 3], fixLines: [2, 3],
    payload: 'GET /.env  ·  GET /.git/config',
    inputLabel: 'path', inputValue: '/.env',
    anatomy: [
      { text: 'display_errors=1', label: 'Debug on', desc: 'Stack traces leak paths, queries, internals.', color: '#f59e0b' },
      { text: '.env', label: 'Secrets in webroot', desc: 'DB creds / API keys served as static files.', color: '#ef4444' },
      { text: '.git', label: 'Repo exposed', desc: 'Full source + history downloadable.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'file', caption: 'GET /.env returns secrets', path: '/.env', lines: ['DB_PASS=prod_password_123', 'API_KEY=sk_live_51H…'], note: 'Secrets disclosed to anyone.' },
    outputPatched: { kind: 'http', caption: 'Dotfiles denied / moved', status: 403, statusText: 'Forbidden', body: 'denied', note: 'Secrets not reachable; debug off.' },
    replay: [
      { kind: 'source', text: 'The app runs with debug on and secrets inside the webroot.' },
      { kind: 'inject', text: 'An attacker requests /.env and /.git/config.' },
      { kind: 'break', text: 'The server serves dotfiles as static content; errors verbose.' },
      { kind: 'leak', text: 'Credentials and source history are disclosed.' },
      { kind: 'patch', text: 'Disable debug, move secrets out of webroot, deny dotfiles.' },
      { kind: 'safe', text: 'Dotfiles return 403/404; errors generic.' }
    ],
    fixSummary: 'Harden defaults: debug off, deny dotfiles, secrets outside webroot, remove default creds, minimal errors.',
    alt: {
      node: {
        vulnerable:
`// app.js — debug + static dotfiles
app.use(express.static('.'));   // serves .env/.git
app.get('/err', (req, res) => { res.status(500).send(stack); });`,
        patched:
`// app.js — safe static + generic errors
app.use(express.static('public'));   // webroot only
app.get('/err', (req, res) => { res.status(500).send('error'); });`,
        sourceLines: [1], sinkLines: [1, 2], fixLines: [1, 2]
      },
      py: {
        vulnerable:
`# app.py — debug + send dotfiles
app.debug = True
@app.route('/<path:p>')
def statics(p): return send_file(p)`,
        patched:
`# app.py — debug off, confined static
app.debug = False
@app.route('/static/<path:p>')
def statics(p): return send_from_directory('public', p)`,
        sourceLines: [1], sinkLines: [1, 3], fixLines: [1, 3]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'logic', name: 'Business Logic Flaws', short: 'Logic', cwe: 'CWE-840', severity: 'HIGH',
    accent: '#10b981', icon: 'package', pop: 22,
    tagline: 'Negative quantity, negative total.',
    description: 'Trusting client-supplied prices/quantities or skipping workflow steps lets attackers manipulate totals (negative qty), reuse coupons, or bypass payment.',
    language: 'php',
    vulnerable:
`<?php
// cart.php — trust client price & qty
$qty = (int) $_POST['qty'];
$total = $qty * $_POST['price'];
charge($total);`,
    patched:
`<?php
// cart.php — server price + bounded qty
$price = $catalog->price($_POST['sku']);
$qty = max(1, min(10, (int) $_POST['qty']));
$total = $qty * $price;
charge($total);`,
    sourceLines: [2, 3], sinkLines: [4], fixLines: [2, 3, 4],
    payload: 'qty=-1&price=100',
    inputLabel: 'qty', inputValue: '-1',
    anatomy: [
      { text: 'qty=-1', label: 'Negative quantity', desc: 'Client sends a negative count.', color: '#ef4444' },
      { text: 'price=100', label: 'Client price', desc: 'Price taken from the request, not the catalog.', color: '#f59e0b' },
      { text: 'total=-100', label: 'Negative total', desc: 'Charge becomes a credit/refund to attacker.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'Checkout with negative qty', lines: ['qty=-1 price=100 → total=-100', 'charge(-100) → attacker credited 100'], note: 'Logic flaw yields free credit.' },
    outputPatched: { kind: 'terminal', caption: 'Server price + bounded qty', lines: ['qty clamped to 1, price from catalog', 'total=100 → charge(100)'], note: 'Totals computed server-side.' },
    replay: [
      { kind: 'source', text: 'Checkout reads qty and price from the client.' },
      { kind: 'inject', text: 'The attacker posts qty=-1 (or price=0.01).' },
      { kind: 'break', text: 'No server-side validation of sign/bounds or authoritative price.' },
      { kind: 'leak', text: 'A negative total credits the attacker.' },
      { kind: 'patch', text: 'Compute price from catalog; clamp qty; validate totals server-side.' },
      { kind: 'safe', text: 'Negative/absurd values rejected; correct total charged.' }
    ],
    fixSummary: 'Authoritative server-side pricing, bounds validation, enforce workflow order, idempotency for coupons.',
    alt: {
      node: {
        vulnerable:
`// cart.js — trust client
app.post('/cart', (req, res) => {
  const total = req.body.qty * req.body.price;
  charge(total); res.send('ok');
});`,
        patched:
`// cart.js — server price + bounds
app.post('/cart', (req, res) => {
  const price = catalog.price(req.body.sku);
  const qty = Math.max(1, Math.min(10, req.body.qty | 0));
  charge(qty * price); res.send('ok');
});`,
        sourceLines: [2], sinkLines: [2, 3], fixLines: [2, 3]
      },
      py: {
        vulnerable:
`# cart.py — trust client
@app.route('/cart', methods=['POST'])
def cart():
    total = int(request.form['qty']) * float(request.form['price'])
    charge(total); return 'ok'`,
        patched:
`# cart.py — server price + bounds
@app.route('/cart', methods=['POST'])
def cart():
    price = catalog.price(request.form['sku'])
    qty = max(1, min(10, int(request.form['qty'])))
    charge(qty * price); return 'ok'`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3, 4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'redos', name: 'ReDoS (Regex Denial of Service)', short: 'ReDoS', cwe: 'CWE-1333', severity: 'MEDIUM',
    accent: '#e11d48', icon: 'clock', pop: 29,
    tagline: 'Nested quantifiers, exponential backtrack.',
    description: 'Regexes with nested/overlapping quantifiers ((a+)+) backtrack exponentially on crafted near-miss input, hanging the process (denial of service).',
    language: 'php',
    vulnerable:
`<?php
// validate.php — catastrophic regex
preg_match('/^(a+)+$/', $_POST['input']);`,
    patched:
`<?php
// validate.php — linear regex + length cap
if (strlen($_POST['input']) > 64) { exit('too long'); }
preg_match('/^a+$/', $_POST['input']);`,
    sourceLines: [2], sinkLines: [2], fixLines: [2, 3],
    payload: 'aaaaaaaaaaaaaaaaaaaaaaaa!',
    inputLabel: 'input', inputValue: 'aaaa…aaaa!',
    anatomy: [
      { text: '(a+)+', label: 'Nested quantifier', desc: 'Overlapping groups create exponential split choices.', color: '#ef4444' },
      { text: 'aaa…a', label: 'Long near-match', desc: 'Many a\'s maximize backtracking paths.', color: '#f59e0b' },
      { text: '!', label: 'Fail tail', desc: 'A final non-matching char forces full backtrack.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'Regex engine backtracks exponentially', lines: ['input: 30 a\'s + "!"', 'CPU 100% … request timeout (DoS)'], note: 'Single request hangs the worker.' },
    outputPatched: { kind: 'terminal', caption: 'Linear regex + length cap', lines: ['input rejected / matched in O(n)', 'response: immediate'], note: 'No catastrophic backtracking.' },
    replay: [
      { kind: 'source', text: 'User input is matched against (a+)+.' },
      { kind: 'inject', text: 'The attacker sends many a\'s followed by a non-matching char.' },
      { kind: 'break', text: 'The engine explores exponentially many group splits.' },
      { kind: 'leak', text: 'CPU spins; the request/process hangs (DoS).' },
      { kind: 'patch', text: 'Use a linear regex, cap input length, add timeouts.' },
      { kind: 'safe', text: 'Matching is O(n); long input rejected fast.' }
    ],
    fixSummary: 'Avoid nested quantifiers; use atomic groups/possessive, length caps, match timeouts.',
    alt: {
      node: {
        vulnerable:
`// validate.js — catastrophic regex
app.post('/v', (req, res) => {
  res.send(/^(a+)+$/.test(req.body.input) ? 'ok' : 'no');
});`,
        patched:
`// validate.js — linear + cap
app.post('/v', (req, res) => {
  if (req.body.input.length > 64) return res.send('too long');
  res.send(/^a+$/.test(req.body.input) ? 'ok' : 'no');
});`,
        sourceLines: [2], sinkLines: [2], fixLines: [2, 3]
      },
      py: {
        vulnerable:
`# validate.py — catastrophic regex
@app.route('/v', methods=['POST'])
def v():
    return 'ok' if re.match(r'^(a+)+$', request.form['input']) else 'no'`,
        patched:
`# validate.py — linear + cap
@app.route('/v', methods=['POST'])
def v():
    s = request.form['input']
    if len(s) > 64: return 'too long'
    return 'ok' if re.match(r'^a+$', s) else 'no'`,
        sourceLines: [3], sinkLines: [3], fixLines: [4, 5]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'secrets', name: 'Hardcoded Secrets / Supply Chain', short: 'Secrets', cwe: 'CWE-798', severity: 'HIGH',
    accent: '#8b5cf6', icon: 'key', pop: 30,
    tagline: 'The key is in the repo.',
    description: 'Hardcoded API keys/passwords in source (and git history) or vulnerable dependencies let anyone with repo access extract credentials or exploit known library flaws.',
    language: 'php',
    vulnerable:
`<?php
// config.php — secrets hardcoded in repo
$api_key = "sk_live_51Hxyz…";
$db_pass = "prod_password_123";`,
    patched:
`<?php
// config.php — secrets from environment / manager
$api_key = getenv('API_KEY');
$db_pass = getenv('DB_PASS');`,
    sourceLines: [2, 3], sinkLines: [2, 3], fixLines: [2, 3],
    payload: 'git log -p | grep sk_live',
    inputLabel: 'repo', inputValue: 'git history scan',
    anatomy: [
      { text: 'sk_live_…', label: 'Live key', desc: 'A production secret committed to source.', color: '#ef4444' },
      { text: 'hardcoded', label: 'In source', desc: 'Anyone with repo/read access obtains it.', color: '#f59e0b' },
      { text: 'git history', label: 'Persists', desc: 'Removing later doesn\'t erase history; rotate needed.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'terminal', caption: 'Repo scan extracts the key', lines: ['git log -p → sk_live_51Hxyz…', 'attacker uses key → full API access'], note: 'Credential leaked via source/history.' },
    outputPatched: { kind: 'terminal', caption: 'Secrets in env, not repo', lines: ['getenv(API_KEY) → injected at deploy', 'repo scan → nothing'], note: 'No secret in source or history.' },
    replay: [
      { kind: 'source', text: 'Production secrets are hardcoded in config source.' },
      { kind: 'inject', text: 'Repo (or a leak) exposes source + git history.' },
      { kind: 'break', text: 'Scanning history recovers the live key even if later removed.' },
      { kind: 'leak', text: 'Attacker uses the key for full API access.' },
      { kind: 'patch', text: 'Move secrets to env/secret manager; rotate leaked keys; scan history.' },
      { kind: 'safe', text: 'No secrets in repo; keys injected at runtime.' }
    ],
    fixSummary: 'Secrets in env/manager, rotate on leak, scan history & deps, pin/audit dependencies.',
    alt: {
      node: {
        vulnerable:
`// config.js — hardcoded
const API_KEY = 'sk_live_51Hxyz…';
const DB_PASS = 'prod_password_123';`,
        patched:
`// config.js — from env
const API_KEY = process.env.API_KEY;
const DB_PASS = process.env.DB_PASS;`,
        sourceLines: [1, 2], sinkLines: [1, 2], fixLines: [1, 2]
      },
      py: {
        vulnerable:
`# config.py — hardcoded
API_KEY = 'sk_live_51Hxyz…'
DB_PASS = 'prod_password_123'`,
        patched:
`# config.py — from env
API_KEY = os.environ['API_KEY']
DB_PASS = os.environ['DB_PASS']`,
        sourceLines: [1, 2], sinkLines: [1, 2], fixLines: [1, 2]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'oauth', name: 'OAuth / SSO Misconfiguration', short: 'OAuth', cwe: 'CWE-287', severity: 'HIGH',
    accent: '#0891b2', icon: 'globe', pop: 31,
    tagline: 'Open redirect_uri, missing state.',
    description: 'OAuth flows that accept arbitrary redirect_uri, omit state, or put tokens in URLs let attackers steal codes/tokens or CSRF-login a victim into an attacker account.',
    language: 'php',
    vulnerable:
`<?php
// callback.php — no state, open redirect_uri
$redirect = $_GET['redirect_uri'];
$token = exchange($_GET['code'], $redirect);
header("Location: " . $redirect . "#token=" . $token);`,
    patched:
`<?php
// callback.php — validate state + allowlist redirect
if ($_GET['state'] !== $_SESSION['oauth_state']) { exit('state mismatch'); }
if (!in_array($_GET['redirect_uri'], $allowed, true)) { exit('bad redirect'); }
$token = exchange($_GET['code'], $_GET['redirect_uri']);
header("Location: " . $_GET['redirect_uri'] . "#token=" . $token);`,
    sourceLines: [2], sinkLines: [3, 4], fixLines: [2, 3],
    payload: 'redirect_uri=https://evil.test & state omitted',
    inputLabel: 'redirect_uri', inputValue: 'https://evil.test',
    anatomy: [
      { text: 'redirect_uri=evil', label: 'Open redirect', desc: 'Token/code sent to attacker-controlled URI.', color: '#ef4444' },
      { text: 'state missing', label: 'No CSRF binding', desc: 'Flow not tied to the victim\'s session.', color: '#f59e0b' },
      { text: '#token=', label: 'Token in URL', desc: 'Leaks via Referer/history/logs.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'http', caption: 'Token delivered to attacker redirect', status: 302, statusText: 'Found', body: 'Location: https://evil.test#token=…', note: 'Attacker captures the token.' },
    outputPatched: { kind: 'http', caption: 'state + redirect validated', status: 400, statusText: 'Bad Request', body: 'state mismatch / bad redirect', note: 'Flow rejected.' },
    replay: [
      { kind: 'source', text: 'The callback trusts redirect_uri and skips state.' },
      { kind: 'inject', text: 'Attacker initiates a flow with their redirect_uri / no state.' },
      { kind: 'break', text: 'No allowlist or state binding to stop the forged flow.' },
      { kind: 'leak', text: 'Code/token is delivered to the attacker.' },
      { kind: 'patch', text: 'Exact-match redirect_uri allowlist + require state (+PKCE).' },
      { kind: 'safe', text: 'Forged redirect/state rejected; token never leaves trust boundary.' }
    ],
    fixSummary: 'Allowlist redirect_uri exactly, require state + PKCE, avoid tokens in URLs, validate issuer/audience.',
    alt: {
      node: {
        vulnerable:
`// callback.js — no state / open redirect
app.get('/cb', (req, res) => {
  const token = exchange(req.query.code, req.query.redirect_uri);
  res.redirect(req.query.redirect_uri + '#token=' + token);
});`,
        patched:
`// callback.js — state + allowlist
app.get('/cb', (req, res) => {
  if (req.query.state !== req.session.oauthState) return res.status(400).send('state');
  if (!allowed.includes(req.query.redirect_uri)) return res.status(400).send('redirect');
  const token = exchange(req.query.code, req.query.redirect_uri);
  res.redirect(req.query.redirect_uri + '#token=' + token);
});`,
        sourceLines: [2], sinkLines: [2, 3], fixLines: [2, 3]
      },
      py: {
        vulnerable:
`# callback.py — no state / open redirect
@app.route('/cb')
def cb():
    token = exchange(request.args['code'], request.args['redirect_uri'])
    return redirect(request.args['redirect_uri'] + '#token=' + token)`,
        patched:
`# callback.py — state + allowlist
@app.route('/cb')
def cb():
    if request.args['state'] != session['oauth_state']: abort(400)
    if request.args['redirect_uri'] not in ALLOWED: abort(400)
    token = exchange(request.args['code'], request.args['redirect_uri'])
    return redirect(request.args['redirect_uri'] + '#token=' + token)`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3, 4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'cache', name: 'Web Cache Poisoning / Deception', short: 'Cache', cwe: 'CWE-444', severity: 'MEDIUM',
    accent: '#0d9488', icon: 'globe', pop: 32,
    tagline: 'Unkeyed header poisons the cache.',
    description: 'Caches key on URL but the app reflects an unkeyed header (X-Forwarded-Host) into the response; one crafted request poisons the cached copy served to all users.',
    language: 'php',
    vulnerable:
`<?php
// app.php — reflect unkeyed header, public cache
header("Cache-Control: public, max-age=3600");
echo render($_SERVER['HTTP_X_FORWARDED_HOST']);`,
    patched:
`<?php
// app.php — Vary on reflected header + canonical host
header("Vary: X-Forwarded-Host");
echo render($canonical_host);`,
    sourceLines: [3], sinkLines: [2, 3], fixLines: [2, 3],
    payload: 'X-Forwarded-Host: evil.test',
    inputLabel: 'header', inputValue: 'X-Forwarded-Host: evil.test',
    anatomy: [
      { text: 'X-Forwarded-Host', label: 'Unkeyed header', desc: 'Not part of the cache key but reflected in body.', color: '#ef4444' },
      { text: 'public, max-age', label: 'Shared cache', desc: 'Response stored and served to everyone.', color: '#f59e0b' },
      { text: 'evil.test', label: 'Poisoned body', desc: 'Cached response now points assets/forms at attacker.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'http', caption: 'Cached response reflects attacker host', status: 200, statusText: 'OK', body: '<script src="https://evil.test/x.js">', note: 'All users receive the poisoned cached page.' },
    outputPatched: { kind: 'http', caption: 'Vary + canonical host', status: 200, statusText: 'OK', body: '<script src="/x.js">', note: 'Cache keyed correctly; no poisoning.' },
    replay: [
      { kind: 'source', text: 'The app reflects X-Forwarded-Host into a publicly cached page.' },
      { kind: 'inject', text: 'Attacker sends one request with X-Forwarded-Host: evil.test.' },
      { kind: 'break', text: 'The cache stores the poisoned response under the normal URL key.' },
      { kind: 'leak', text: 'Every subsequent user gets attacker-controlled content.' },
      { kind: 'patch', text: 'Vary on reflected headers; use canonical host; don\'t cache unkeyed input.' },
      { kind: 'safe', text: 'Poisoned variant not served to others; body canonical.' }
    ],
    fixSummary: 'Vary on reflected headers, canonical hostnames, disable caching of user-specific/unkeyed responses.',
    alt: {
      node: {
        vulnerable:
`// app.js — reflect unkeyed header
app.get('/', (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  res.send(render(req.headers['x-forwarded-host']));
});`,
        patched:
`// app.js — Vary + canonical
app.get('/', (req, res) => {
  res.set('Vary', 'X-Forwarded-Host');
  res.send(render(CANONICAL_HOST));
});`,
        sourceLines: [3], sinkLines: [2, 3], fixLines: [2, 3]
      },
      py: {
        vulnerable:
`# app.py — reflect unkeyed header
@app.route('/')
def index():
    resp = make_response(render(request.headers.get('X-Forwarded-Host')))
    resp.headers['Cache-Control'] = 'public, max-age=3600'; return resp`,
        patched:
`# app.py — Vary + canonical
@app.route('/')
def index():
    resp = make_response(render(CANONICAL_HOST))
    resp.headers['Vary'] = 'X-Forwarded-Host'; return resp`,
        sourceLines: [3], sinkLines: [3, 4], fixLines: [3, 4]
      }
    },
    langs: ['php', 'node', 'py']
  },
  {
    id: 'takeover', name: 'Subdomain Takeover', short: 'Takeover', cwe: 'CWE-1390', severity: 'MEDIUM',
    accent: '#64748b', icon: 'globe', pop: 33,
    tagline: 'A dangling CNAME, claimed by anyone.',
    description: 'A DNS CNAME points to a de-provisioned third-party service (herokuapp/github.io/etc). An attacker claims that resource and serves content on your subdomain (phishing, cookie theft).',
    language: 'bash',
    vulnerable:
`# DNS zone — dangling CNAME to unclaimed service
blog   IN  CNAME  old-app.herokuapp.com.   ; app deleted, name free`,
    patched:
`# DNS zone — remove dangling record / claim resource
; old-app CNAME removed (or resource re-claimed)
blog   IN  A      203.0.113.10`,
    sourceLines: [1], sinkLines: [1], fixLines: [1, 2],
    payload: 'claim old-app.herokuapp.com',
    inputLabel: 'cname', inputValue: 'old-app.herokuapp.com',
    anatomy: [
      { text: 'CNAME', label: 'Dangling pointer', desc: 'Subdomain points at a third-party resource.', color: '#f59e0b' },
      { text: 'old-app…', label: 'Unclaimed resource', desc: 'The target was deleted; name is available.', color: '#ef4444' },
      { text: 'claim', label: 'Attacker registers', desc: 'Attacker creates the resource and controls your subdomain.', color: '#a855f7' }
    ],
    outputVuln: { kind: 'text', caption: 'Attacker claims the dangling target', message: 'blog.victim.test now serves attacker content', note: 'Phishing / cookie theft on your subdomain.' },
    outputPatched: { kind: 'text', caption: 'Dangling record removed', message: 'blog.victim.test → owned infra (203.0.113.10)', note: 'No unclaimed pointer remains.' },
    replay: [
      { kind: 'source', text: 'A subdomain CNAME points to a third-party service.' },
      { kind: 'inject', text: 'The service resource is deleted but the DNS record remains.' },
      { kind: 'break', text: 'The target name becomes claimable by anyone.' },
      { kind: 'leak', text: 'Attacker claims it and serves content on your subdomain.' },
      { kind: 'patch', text: 'Audit DNS, remove dangling CNAMEs or re-claim the resource.' },
      { kind: 'safe', text: 'No dangling pointer; subdomain resolves to owned infra.' }
    ],
    fixSummary: 'Audit DNS for dangling CNAMEs; remove or re-claim; monitor third-party de-provisioning.',
    langs: ['bash']
  }
);

/* Popularity rank (1 = most popular/common) across ALL classes, then sort. */
var POP = {
  sqli: 1, xss: 2, idor: 3, misconfig: 4, csrf: 5, brute: 6, crypto: 7, ssrf: 8, trav: 9, cmd: 10,
  upload: 11, xxe: 12, deser: 13, mass: 14, race: 15, clickjack: 16, redirect: 17, cors: 18, jwt: 19, ssti: 20,
  nosqli: 21, logic: 22, privesc: 23, reset: 24, lfi: 25, crlf: 26, ldap: 27, juggling: 28, redos: 29, secrets: 30,
  oauth: 31, cache: 32, takeover: 33, smuggle: 34, proto: 35
};
LVC.channels.forEach(function (c) { c.pop = POP[c.id] || 99; });
LVC.channels.sort(function (a, b) { return a.pop - b.pop; });
