/* LearnVulCode — channel content (single source of truth).
 * All code is DISPLAY-ONLY. All outputs are client-side mocks. Nothing is executed server-side.
 * UI language: English. Example language: PHP (v1).
 */
window.LVC = window.LVC || {};

LVC.channels = [
  /* ============================ 1. SQL INJECTION ============================ */
  {
    id: 'sqli',
    name: 'SQL Injection',
    short: 'SQLi',
    cwe: 'CWE-89',
    severity: 'CRITICAL',
    accent: '#3b82f6',
    icon: 'database',
    banner: 'typing',
    tagline: "Turn a query's data into code.",
    description:
      "SQL Injection happens when untrusted input is concatenated straight into a SQL string. " +
      "The database cannot tell the developer's code apart from the attacker's data, so a crafted " +
      "payload can rewrite the query — dumping, modifying, or deleting entire tables.",
    language: 'php',
    vulnerable:
`<?php
// search.php — look up a user by name
$name = $_GET['name'];
$sql  = "SELECT * FROM users WHERE name = '$name'";
$res  = mysqli_query($conn, $sql);
while ($row = mysqli_fetch_assoc($res)) {
    echo $row['name'] . ' — ' . $row['email'];
}`,
    patched:
`<?php
// search.php — a prepared statement separates code from data
$stmt = $conn->prepare("SELECT * FROM users WHERE name = ?");
$stmt->bind_param("s", $_GET['name']);
$stmt->execute();
$res = $stmt->get_result();
while ($row = $res->fetch_assoc()) {
    echo htmlspecialchars($row['name']) . ' — ' . htmlspecialchars($row['email']);
}`,
    sourceLines: [2],
    sinkLines: [3, 4],
    fixLines: [2, 3, 4],
    payload: "' OR 1=1 -- ",
    inputLabel: 'name',
    inputValue: "' OR 1=1 --",
    anatomy: [
      { text: "'", label: 'Close the string', desc: "Ends the developer's quoted value early, breaking out of the data context.", color: '#ef4444' },
      { text: ' OR 1=1', label: 'Always-true condition', desc: 'Makes the WHERE clause match every row in the table.', color: '#f59e0b' },
      { text: ' --', label: 'Comment out the rest', desc: 'MySQL treats everything after -- as a comment, removing the trailing quote.', color: '#94a3b8' }
    ],
    outputVuln: {
      kind: 'table',
      caption: "Resulting query:  SELECT * FROM users WHERE name = '' OR 1=1 -- '",
      columns: ['id', 'name', 'email', 'role'],
      rows: [
        ['1', 'admin', 'admin@corp.test', 'administrator'],
        ['2', 'alice', 'alice@corp.test', 'user'],
        ['3', 'bob', 'bob@corp.test', 'user']
      ],
      note: '3 of 3 rows returned — the entire users table is dumped.'
    },
    outputPatched: {
      kind: 'table',
      caption: 'Resulting query:  SELECT * FROM users WHERE name = ?   (bound literal)',
      columns: ['id', 'name', 'email', 'role'],
      rows: [],
      note: "0 rows — no user is literally named \"' OR 1=1 --\". The payload is inert data."
    },
    replay: [
      { kind: 'source', text: "Untrusted input arrives via $_GET['name']. It is never validated." },
      { kind: 'inject', text: 'The value is concatenated directly into the SQL string — data becomes code.' },
      { kind: 'break', text: 'The payload closes the quote, adds OR 1=1 (always true), and comments out the rest.' },
      { kind: 'leak', text: 'The WHERE clause now matches every row. The whole users table is dumped.' },
      { kind: 'patch', text: 'A prepared statement sends the query and the data separately. The payload is bound as a literal value.' },
      { kind: 'safe', text: 'No user is literally named "\' OR 1=1 --". Zero rows returned. Injection neutralized.' }
    ],
    fixSummary: 'Use prepared statements (parameterized queries). Never concatenate input into SQL.'
  },

  /* ============================ 2. XSS (REFLECTED) ============================ */
  {
    id: 'xss',
    name: 'Cross-Site Scripting',
    short: 'XSS',
    cwe: 'CWE-79',
    severity: 'HIGH',
    accent: '#f97316',
    icon: 'script',
    banner: 'blink',
    tagline: 'Run your script in their browser.',
    description:
      "Reflected XSS occurs when input is echoed back into a page without output encoding. " +
      "The browser parses the attacker's markup as real HTML, so injected JavaScript runs in the " +
      "victim's session — able to steal cookies, tokens, or act as the user.",
    language: 'php',
    vulnerable:
`<?php
// greet.php — reflect the name back into the page
$name = $_GET['name'];
echo "<h1>Hello, " . $name . "!</h1>";`,
    patched:
`<?php
// greet.php — encode output for the HTML context
$name = $_GET['name'];
echo "<h1>Hello, " . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . "!</h1>";`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [3],
    payload: '<img src=x onerror=alert(1)>',
    inputLabel: 'name',
    inputValue: '<img src=x onerror=alert(1)>',
    anatomy: [
      { text: '<img', label: 'Inject a tag', desc: 'Breaks out of the text context and introduces a new HTML element.', color: '#ef4444' },
      { text: ' src=x', label: 'Broken source', desc: 'The image fails to load, which fires the error handler.', color: '#f59e0b' },
      { text: ' onerror=alert(1)', label: 'Event handler', desc: "Attacker JavaScript runs in the victim's browser session.", color: '#a855f7' },
      { text: '>', label: 'Close tag', desc: 'Completes the injected element.', color: '#94a3b8' }
    ],
    outputVuln: {
      kind: 'alert',
      caption: 'Browser renders:  <h1>Hello, <img src=x onerror=alert(1)>!</h1>',
      title: 'JavaScript executed',
      message: 'alert(1)',
      note: "The payload ran in the victim's browser. An attacker could steal the session cookie."
    },
    outputPatched: {
      kind: 'text',
      caption: 'Browser renders the payload as plain text:',
      message: 'Hello, <img src=x onerror=alert(1)>!',
      note: 'htmlspecialchars() encoded < > " \' into entities. No tag is created, no script runs.'
    },
    replay: [
      { kind: 'source', text: 'The name parameter is read from the URL — fully attacker-controlled.' },
      { kind: 'inject', text: 'It is echoed straight into the HTML without any encoding.' },
      { kind: 'break', text: 'The browser parses <img onerror=...> as real markup, not as text.' },
      { kind: 'leak', text: 'The image fails to load and onerror fires — attacker JavaScript executes.' },
      { kind: 'patch', text: 'htmlspecialchars() converts < > " \' into harmless HTML entities.' },
      { kind: 'safe', text: 'The payload renders as visible text. No tag is created, no script runs.' }
    ],
    fixSummary: 'Encode output for its context (htmlspecialchars for HTML). Never echo raw input.'
  },

  /* ============================ 3. IDOR ============================ */
  {
    id: 'idor',
    name: 'Insecure Direct Object Reference',
    short: 'IDOR',
    cwe: 'CWE-639',
    severity: 'HIGH',
    accent: '#a855f7',
    icon: 'idcard',
    banner: 'idflip',
    tagline: "Someone else's id, someone else's data.",
    description:
      "IDOR is an authorization failure: the app exposes a direct reference to an object (a database id) " +
      "and trusts the user to supply it. Changing the id to another user's record returns their private " +
      "data, because the server never checks whether the caller owns the resource.",
    language: 'php',
    vulnerable:
`<?php
// api/profile.php — fetch a profile by id
$id = $_GET['id'];
$res = mysqli_query($conn, "SELECT * FROM users WHERE id = $id");
echo json_encode(mysqli_fetch_assoc($res)); // no ownership check`,
    patched:
`<?php
// api/profile.php — authorize against the session, not just the id
$id = (int) $_GET['id'];
$stmt = $conn->prepare("SELECT * FROM users WHERE id = ? AND owner_id = ?");
$stmt->bind_param("ii", $id, $_SESSION['user_id']);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
if (!$user) { http_response_code(403); exit(json_encode(["error" => "Forbidden"])); }
echo json_encode($user);`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [3, 4, 7],
    payload: '?id=1002',
    inputLabel: 'id',
    inputValue: '1002',
    anatomy: [
      { text: '?id=', label: 'User-controlled key', desc: 'The app trusts a request parameter to locate a resource.', color: '#f59e0b' },
      { text: '1002', label: "Someone else's record", desc: 'Swapping your id (1001) for the victim\'s (1002). No authorization check stops it.', color: '#ef4444' }
    ],
    outputVuln: {
      kind: 'json',
      caption: 'GET /api/profile.php?id=1002  (you are authenticated as user 1001)',
      data: { id: 1002, name: 'Alice Victim', email: 'alice@corp.test', role: 'user', private_note: 'SSN 123-45-6789' },
      warn: true,
      note: "200 OK — another user's private profile is returned in full."
    },
    outputPatched: {
      kind: 'http',
      caption: 'GET /api/profile.php?id=1002  (session owner_id = 1001)',
      status: 403,
      statusText: 'Forbidden',
      body: '{ "error": "Forbidden" }',
      note: 'The query is scoped to the session owner. The id does not match → access denied.'
    },
    replay: [
      { kind: 'source', text: 'The id parameter comes from the request — the user controls which record is fetched.' },
      { kind: 'inject', text: 'The query looks up id=1002 with no check that it belongs to the caller.' },
      { kind: 'break', text: 'Authentication says who you are; authorization is missing — it never asks if you may see this.' },
      { kind: 'leak', text: "Another user's private profile is returned in full." },
      { kind: 'patch', text: "The query is scoped to the session's owner_id, and a 403 is returned when it does not match." },
      { kind: 'safe', text: "Requesting someone else's id now returns 403 Forbidden." }
    ],
    fixSummary: 'Enforce server-side authorization on every object reference. Scope queries to the authenticated owner.'
  },

  /* ============================ 4. COMMAND INJECTION ============================ */
  {
    id: 'cmd',
    name: 'OS Command Injection',
    short: 'CmdInj',
    cwe: 'CWE-78',
    severity: 'CRITICAL',
    accent: '#22c55e',
    icon: 'terminal',
    banner: 'terminal',
    tagline: 'One semicolon, a whole new command.',
    description:
      "Command Injection occurs when untrusted input is concatenated into a shell command. " +
      "Shell metacharacters like ; | && let the attacker append arbitrary commands, which the " +
      "server executes with its own privileges — often leading to full system compromise.",
    language: 'php',
    vulnerable:
`<?php
// ping.php — network diagnostic tool
$host = $_GET['host'];
$output = shell_exec("ping -c 2 " . $host);
echo "<pre>$output</pre>";`,
    patched:
`<?php
// ping.php — validate the host, then escape the argument
$host = $_GET['host'];
if (!filter_var($host, FILTER_VALIDATE_IP)) { exit("Invalid host"); }
$output = shell_exec("ping -c 2 " . escapeshellarg($host));
echo "<pre>" . htmlspecialchars($output) . "</pre>";`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [3, 4],
    payload: '127.0.0.1; cat /etc/passwd',
    inputLabel: 'host',
    inputValue: '127.0.0.1; cat /etc/passwd',
    anatomy: [
      { text: '127.0.0.1', label: 'Legitimate argument', desc: 'A valid host so the first command behaves normally.', color: '#22c55e' },
      { text: ';', label: 'Command separator', desc: 'The shell ends ping and starts a brand-new command.', color: '#ef4444' },
      { text: ' cat /etc/passwd', label: 'Injected command', desc: 'Reads the system password file — arbitrary command execution.', color: '#f59e0b' }
    ],
    outputVuln: {
      kind: 'terminal',
      caption: 'Shell runs:  ping -c 2 127.0.0.1; cat /etc/passwd',
      lines: [
        'PING 127.0.0.1 (127.0.0.1): 56 data bytes',
        '64 bytes from 127.0.0.1: icmp_seq=0 ttl=64 time=0.04 ms',
        '--- 127.0.0.1 ping statistics ---',
        '2 packets transmitted, 2 received, 0% packet loss',
        'root:x:0:0:root:/root:/bin/bash',
        'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
        'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin'
      ],
      note: 'The injected command executed — /etc/passwd is leaked to the attacker.'
    },
    outputPatched: {
      kind: 'terminal',
      caption: 'Validation runs first:  filter_var($host, FILTER_VALIDATE_IP)',
      lines: ['Invalid host'],
      note: 'The malformed host is rejected. escapeshellarg() would also neutralize any metacharacters.'
    },
    replay: [
      { kind: 'source', text: 'The host parameter is taken from the URL and passed to a shell command.' },
      { kind: 'inject', text: 'It is concatenated into shell_exec() with no escaping.' },
      { kind: 'break', text: 'The semicolon terminates ping; the shell then runs cat /etc/passwd as a second command.' },
      { kind: 'leak', text: "The server executes the attacker's command and returns the password file." },
      { kind: 'patch', text: 'Validate the host is a real IP, and wrap the argument in escapeshellarg().' },
      { kind: 'safe', text: 'The malformed host is rejected. Even if it passed, the argument would be one quoted literal — no second command.' }
    ],
    fixSummary: 'Avoid shell calls; if unavoidable, allowlist-validate input and use escapeshellarg().'
  },

  /* ============================ 5. PATH TRAVESAL ============================ */
  {
    id: 'trav',
    name: 'Path Traversal',
    short: 'Traversal',
    cwe: 'CWE-22',
    severity: 'HIGH',
    accent: '#14b8a6',
    icon: 'folder',
    banner: 'breadcrumb',
    tagline: 'Climb out of the folder with ../',
    description:
      "Path Traversal (Directory Traversal) happens when a user-supplied filename is joined to a base path " +
      "without confinement. Sequences of ../ climb out of the intended directory, letting the attacker " +
      "read arbitrary files on the server — config, secrets, or /etc/passwd.",
    language: 'php',
    vulnerable:
`<?php
// download.php — serve a report file
$file = $_GET['file'];
$path = "/var/www/reports/" . $file;
echo file_get_contents($path);`,
    patched:
`<?php
// download.php — confine reads to the reports directory
$file = basename($_GET['file']);
$path = "/var/www/reports/" . $file;
$real = realpath($path);
if ($real === false || strpos($real, "/var/www/reports/") !== 0) {
    http_response_code(400); exit("Invalid file");
}
echo file_get_contents($real);`,
    sourceLines: [2],
    sinkLines: [3, 4],
    fixLines: [2, 4, 5],
    payload: '../../../etc/passwd',
    inputLabel: 'file',
    inputValue: '../../../etc/passwd',
    anatomy: [
      { text: '../', label: 'Up one level', desc: 'reports/ → www/', color: '#f59e0b' },
      { text: '../', label: 'Up again', desc: 'www/ → var/', color: '#f59e0b' },
      { text: '../', label: 'Reach the root', desc: 'var/ → /', color: '#ef4444' },
      { text: 'etc/passwd', label: 'Target file', desc: 'Now resolves to /etc/passwd, outside the reports directory.', color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'file',
      caption: 'Resolved path:  /var/www/reports/../../../etc/passwd  →  /etc/passwd',
      path: '/etc/passwd',
      lines: [
        'root:x:0:0:root:/root:/bin/bash',
        'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
        'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin',
        'mysql:x:27:27:MySQL:/var/lib/mysql:/bin/false'
      ],
      note: 'file_get_contents() read a file far outside the intended directory.'
    },
    outputPatched: {
      kind: 'http',
      caption: 'realpath() check:  result must stay inside /var/www/reports/',
      status: 400,
      statusText: 'Bad Request',
      body: 'Invalid file',
      note: 'basename() strips the directories and realpath() confinement rejects the escape.'
    },
    replay: [
      { kind: 'source', text: 'The file parameter is read from the URL and appended to a base path.' },
      { kind: 'inject', text: 'No normalization or confinement — ../ sequences are honored by the filesystem.' },
      { kind: 'break', text: 'Three ../ climb out of /var/www/reports/ all the way to the filesystem root.' },
      { kind: 'leak', text: 'file_get_contents() reads /etc/passwd and returns it to the attacker.' },
      { kind: 'patch', text: 'basename() strips directory parts, and realpath() is checked to stay inside the reports directory.' },
      { kind: 'safe', text: 'The traversal is rejected with 400. Reads can never escape the allowed directory.' }
    ],
    fixSummary: 'Canonicalize with realpath() and verify it stays within the allowed base directory; prefer basename allowlists.'
  },

  /* ============================ 6. CSRF ============================ */
  {
    id: 'csrf',
    name: 'Cross-Site Request Forgery',
    short: 'CSRF',
    cwe: 'CWE-352',
    severity: 'HIGH',
    accent: '#ec4899',
    icon: 'shield',
    banner: 'csrf',
    tagline: "Their cookies, your request.",
    description:
      "Cross-Site Request Forgery tricks a logged-in victim's browser into sending a state-changing request " +
      "they never intended. Cookies are attached automatically, so the server executes the action with the " +
      "victim's identity — unless it verifies an unpredictable CSRF token.",
    language: 'php',
    vulnerable:
`<?php
// transfer.php — state-changing action, cookie-only auth
session_start();
$to = $_POST['to'];
$amount = (int) $_POST['amount'];
transfer($_SESSION['user_id'], $to, $amount);
echo "Transfer complete";`,
    patched:
`<?php
// transfer.php — require a valid per-session CSRF token
session_start();
if (!hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'] ?? '')) {
    http_response_code(403); exit("Invalid CSRF token");
}
$to = $_POST['to'];
$amount = (int) $_POST['amount'];
transfer($_SESSION['user_id'], $to, $amount);
echo "Transfer complete";`,
    sourceLines: [3, 4],
    sinkLines: [5],
    fixLines: [3, 4, 5],
    payload: '<form action="/transfer.php" method="POST">…</form><script>forms[0].submit()</script>',
    inputLabel: 'csrf_token',
    inputValue: '(none — forged request)',
    anatomy: [
      { text: '<form action="/transfer.php">', label: 'Forged request', desc: "Points at the victim site's state-changing endpoint.", color: '#ef4444' },
      { text: '<input name="to" value="attacker">', label: "Attacker's payload", desc: 'Sets the transfer recipient to the attacker.', color: '#f59e0b' },
      { text: 'forms[0].submit()', label: 'Auto-submit', desc: "Fires when the victim visits the attacker's page — carrying the victim's cookies.", color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'http',
      caption: "POST /transfer.php  (victim's session cookie attached, no token)",
      status: 200,
      statusText: 'OK',
      body: 'Transfer complete',
      note: 'The forged request succeeds — $1000 is sent to the attacker as the victim.'
    },
    outputPatched: {
      kind: 'http',
      caption: 'POST /transfer.php  (csrf_token missing / invalid)',
      status: 403,
      statusText: 'Forbidden',
      body: 'Invalid CSRF token',
      note: 'hash_equals() rejects the request. The attacker cannot guess the per-session token.'
    },
    replay: [
      { kind: 'source', text: 'The endpoint trusts the session cookie alone. Any cross-site POST carries the victim\'s cookies automatically.' },
      { kind: 'inject', text: 'An attacker page auto-submits a forged POST to /transfer.php with to=attacker&amount=1000.' },
      { kind: 'break', text: 'There is no CSRF token check — the server cannot tell a legitimate request from a forged one.' },
      { kind: 'leak', text: "The transfer executes with the victim's identity. $1000 goes to the attacker." },
      { kind: 'patch', text: 'A per-session CSRF token is required and compared with hash_equals(). The forged request has no valid token.' },
      { kind: 'safe', text: 'The forged POST is rejected with 403. The attacker cannot guess the token.' }
    ],
    fixSummary: 'Require an unpredictable per-session CSRF token on state-changing requests; add SameSite cookies.'
  },

  /* ============================ 7. SSRF ============================ */
  {
    id: 'ssrf',
    name: 'Server-Side Request Forgery',
    short: 'SSRF',
    cwe: 'CWE-918',
    severity: 'HIGH',
    accent: '#06b6d4',
    icon: 'globe',
    banner: 'ssrf',
    tagline: 'Make the server fetch its own secrets.',
    description:
      "Server-Side Request Forgery abuses a server's ability to fetch URLs. Pointing the fetcher at internal " +
      "addresses — like cloud metadata 169.254.169.254 — reaches services never exposed to the internet, " +
      "letting an attacker steal credentials or pivot inside the network.",
    language: 'php',
    vulnerable:
`<?php
// fetch.php — preview a remote URL
$url = $_GET['url'];
$body = file_get_contents($url);
echo $body;`,
    patched:
`<?php
// fetch.php — block internal / metadata targets
$url = $_GET['url'];
$host = parse_url($url, PHP_URL_HOST);
$ip = gethostbyname($host);
if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
    http_response_code(400); exit("Internal URLs are blocked");
}
echo htmlspecialchars(file_get_contents($url));`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [3, 4, 5, 6],
    payload: 'http://169.254.169.254/latest/meta-data/iam/',
    inputLabel: 'url',
    inputValue: 'http://169.254.169.254/latest/meta-data/iam/',
    anatomy: [
      { text: 'http://', label: 'Scheme', desc: 'The server fetches this URL itself — from inside the trusted network.', color: '#94a3b8' },
      { text: '169.254.169.254', label: 'Link-local metadata IP', desc: 'Cloud instance metadata, reachable only from inside the cloud — not the public internet.', color: '#ef4444' },
      { text: '/latest/meta-data/iam/', label: 'IAM credentials path', desc: 'Returns temporary cloud credentials the attacker can steal.', color: '#f59e0b' }
    ],
    outputVuln: {
      kind: 'json',
      caption: 'Server fetched http://169.254.169.254/latest/meta-data/iam/ from inside the cloud',
      data: { AccessKeyId: 'ASIAEXAMPLEKEY', SecretAccessKey: 'wJalrXUtnFEMI/K7MDENG', Token: 'FwoGZXIvYXdzEBYaD…', Expiration: '2026-12-15T18:00:00Z' },
      warn: true,
      note: 'Cloud IAM credentials leaked to the attacker via the server.'
    },
    outputPatched: {
      kind: 'http',
      caption: 'Resolved IP checked against private / reserved ranges',
      status: 400,
      statusText: 'Bad Request',
      body: 'Internal URLs are blocked',
      note: 'The link-local metadata IP is rejected before any fetch happens.'
    },
    replay: [
      { kind: 'source', text: 'The url parameter is attacker-controlled and passed to a server-side fetch.' },
      { kind: 'inject', text: 'file_get_contents() requests the URL from the server — inside the trusted network.' },
      { kind: 'break', text: '169.254.169.254 is the cloud metadata address, reachable only internally. The server can reach it; the attacker cannot.' },
      { kind: 'leak', text: 'The metadata service returns temporary IAM credentials, which the app echoes back.' },
      { kind: 'patch', text: 'Resolve the host and reject private / reserved IP ranges before fetching.' },
      { kind: 'safe', text: 'The internal metadata IP is blocked with 400. The server never fetches it.' }
    ],
    fixSummary: 'Allowlist schemes/hosts and block private, reserved, and link-local IP ranges before any server-side fetch.'
  },

  /* ============================ 8. XXE ============================ */
  {
    id: 'xxe',
    name: 'XML External Entity',
    short: 'XXE',
    cwe: 'CWE-611',
    severity: 'HIGH',
    accent: '#6366f1',
    icon: 'code',
    banner: 'xxe',
    tagline: 'An entity that reads your files.',
    description:
      "XML External Entity injection occurs when a parser processes attacker-supplied DOCTYPE and entity " +
      "declarations. An external entity can read local files or make network requests, and the resolved " +
      "content is often reflected back — leaking secrets or enabling SSRF.",
    language: 'php',
    vulnerable:
`<?php
// import.php — parse uploaded XML
$xml = $_POST['xml'];
$doc = new DOMDocument();
$doc->loadXML($xml, LIBXML_NOENT);
echo $doc->textContent;`,
    patched:
`<?php
// import.php — disable external entities and network access
$xml = $_POST['xml'];
$doc = new DOMDocument();
$doc->loadXML($xml, LIBXML_NONET);
echo htmlspecialchars($doc->textContent);`,
    sourceLines: [2],
    sinkLines: [4],
    fixLines: [4, 5],
    payload: '<!DOCTYPE r [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><r>&xxe;</r>',
    inputLabel: 'xml',
    inputValue: '<!DOCTYPE r [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><r>&xxe;</r>',
    anatomy: [
      { text: '<!DOCTYPE r [', label: 'DOCTYPE declaration', desc: 'Introduces a custom entity definition the parser will process.', color: '#94a3b8' },
      { text: '<!ENTITY xxe SYSTEM "file:///etc/passwd">', label: 'External entity', desc: 'Defines xxe to read a local file via the SYSTEM identifier.', color: '#ef4444' },
      { text: '&xxe;', label: 'Entity reference', desc: "When parsed, the reference is replaced with the file's contents.", color: '#f59e0b' }
    ],
    outputVuln: {
      kind: 'file',
      caption: 'Parser resolved &xxe; → file:///etc/passwd',
      path: '/etc/passwd',
      lines: [
        'root:x:0:0:root:/root:/bin/bash',
        'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
        'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin'
      ],
      note: 'The external entity read a local file and its contents were echoed back.'
    },
    outputPatched: {
      kind: 'text',
      caption: 'External entities disabled — &xxe; is not resolved',
      message: '(entity not expanded — no file read)',
      note: 'LIBXML_NONET blocks network/file access; without LIBXML_NOENT the entity is never substituted.'
    },
    replay: [
      { kind: 'source', text: 'User-supplied XML is parsed by the application.' },
      { kind: 'inject', text: 'loadXML() is called with LIBXML_NOENT, which substitutes external entities.' },
      { kind: 'break', text: 'The DOCTYPE defines xxe as SYSTEM file:///etc/passwd; the reference &xxe; triggers a file read.' },
      { kind: 'leak', text: 'The parser reads /etc/passwd and its contents are echoed back.' },
      { kind: 'patch', text: 'External entity substitution is removed and LIBXML_NONET blocks network / file access.' },
      { kind: 'safe', text: 'The entity is never resolved. No file is read; the output stays empty.' }
    ],
    fixSummary: 'Disable external entity processing (no LIBXML_NOENT; use LIBXML_NONET / libxml_disable_entity_loader).'
  },

  /* ============================ 9. INSECURE DESERIALIZATION ============================ */
  {
    id: 'deser',
    name: 'Insecure Deserialization',
    short: 'Deser',
    cwe: 'CWE-502',
    severity: 'CRITICAL',
    accent: '#84cc16',
    icon: 'package',
    banner: 'deser',
    tagline: 'Data that rebuilds itself into code.',
    description:
      "Insecure Deserialization turns attacker-controlled serialized data into live objects. PHP's unserialize() " +
      "invokes magic methods (__wakeup, __destruct) that can chain through existing classes ('gadgets') into " +
      "arbitrary code execution.",
    language: 'php',
    vulnerable:
`<?php
// prefs.php — restore user preferences from a cookie
$data = $_COOKIE['prefs'];
$prefs = unserialize($data);
echo "Hello, " . $prefs['name'];`,
    patched:
`<?php
// prefs.php — use JSON, never unserialize untrusted data
$data = $_COOKIE['prefs'];
$prefs = json_decode($data, true);
if (!is_array($prefs)) { exit("Invalid data"); }
echo "Hello, " . htmlspecialchars($prefs['name'] ?? '');`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [3, 4, 5],
    payload: 'O:8:"EvilObj":1:{s:3:"cmd";s:2:"id";}',
    inputLabel: 'prefs (cookie)',
    inputValue: 'O:8:"EvilObj":1:{s:3:"cmd";s:2:"id";}',
    anatomy: [
      { text: 'O:8:"EvilObj"', label: 'Object injection', desc: 'Forces PHP to instantiate an attacker-chosen class.', color: '#ef4444' },
      { text: 's:3:"cmd";s:2:"id"', label: 'Gadget property', desc: 'Sets a property that a magic method (__wakeup / __destruct) will act on.', color: '#f59e0b' },
      { text: '__destruct() → exec()', label: 'Gadget chain', desc: 'Existing class methods chain into arbitrary command execution.', color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'terminal',
      caption: "unserialize() triggered __destruct() → system('id')",
      lines: ['uid=0(root) gid=0(root) groups=0(root)'],
      note: 'Arbitrary command executed on the server — remote code execution.'
    },
    outputPatched: {
      kind: 'text',
      caption: 'json_decode() — no object instantiation, no magic methods',
      message: 'Invalid data',
      note: 'The payload is just invalid JSON. No objects are built, no code runs.'
    },
    replay: [
      { kind: 'source', text: 'A cookie value is fully attacker-controlled.' },
      { kind: 'inject', text: 'unserialize() rebuilds PHP objects from that string, invoking magic methods.' },
      { kind: 'break', text: 'The attacker injects a crafted object whose __wakeup / __destruct runs a gadget chain.' },
      { kind: 'leak', text: 'The chain reaches system() / exec() — arbitrary commands run as the server.' },
      { kind: 'patch', text: 'Use json_decode() for data interchange. No objects are instantiated, no magic methods fire.' },
      { kind: 'safe', text: 'The payload is just invalid JSON. No code executes.' }
    ],
    fixSummary: 'Never unserialize untrusted data; use JSON. If unavoidable, sign the payload and allowlist classes.'
  },

  /* ============================ 10. FILE UPLOAD ============================ */
  {
    id: 'upload',
    name: 'Unrestricted File Upload',
    short: 'Upload',
    cwe: 'CWE-434',
    severity: 'CRITICAL',
    accent: '#d946ef',
    icon: 'upload',
    banner: 'upload',
    tagline: 'An avatar that is really a webshell.',
    description:
      "Unrestricted File Upload lets an attacker place an executable file (e.g., a PHP webshell) where the server " +
      "will run it. Trusting the client filename / MIME without an allowlist turns an upload form into remote " +
      "code execution.",
    language: 'php',
    vulnerable:
`<?php
// upload.php — save an uploaded avatar
$name = $_FILES['file']['name'];
move_uploaded_file($_FILES['file']['tmp_name'], "uploads/" . $name);
echo "Saved uploads/$name";`,
    patched:
`<?php
// upload.php — allowlist extensions, rename, store outside webroot
$ext = strtolower(pathinfo($_FILES['file']['name'], PATHINFO_EXTENSION));
if (!in_array($ext, ['jpg','png','gif'], true)) { exit("Type not allowed"); }
$name = bin2hex(random_bytes(8)) . '.' . $ext;
move_uploaded_file($_FILES['file']['tmp_name'], "/var/private/uploads/" . $name);
echo "Saved";`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [2, 3, 4, 5],
    payload: 'shell.php',
    inputLabel: 'file',
    inputValue: 'shell.php',
    anatomy: [
      { text: 'shell.php', label: 'Executable extension', desc: 'A .php file the web server will execute, not serve as an image.', color: '#ef4444' },
      { text: "<?php system($_GET['cmd']); ?>", label: 'Webshell content', desc: 'Runs any command passed via ?cmd=.', color: '#f59e0b' },
      { text: 'uploads/shell.php', label: 'Web-accessible path', desc: 'Stored under the webroot, so the attacker can request it directly.', color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'terminal',
      caption: 'GET /uploads/shell.php?cmd=id',
      lines: ['uid=33(www-data) gid=33(www-data) groups=33(www-data)'],
      note: 'The uploaded webshell executes — remote code execution.'
    },
    outputPatched: {
      kind: 'text',
      caption: 'Extension allowlist rejects .php',
      message: 'Type not allowed',
      note: 'Only jpg / png / gif accepted; files are renamed and stored outside the webroot.'
    },
    replay: [
      { kind: 'source', text: 'The uploaded filename and content are attacker-controlled.' },
      { kind: 'inject', text: 'move_uploaded_file() saves it under the webroot with the original name.' },
      { kind: 'break', text: 'No extension allowlist — shell.php is accepted and stays executable.' },
      { kind: 'leak', text: 'Requesting /uploads/shell.php?cmd=id runs the webshell → RCE.' },
      { kind: 'patch', text: 'Allowlist image extensions, rename to a random name, and store outside the webroot.' },
      { kind: 'safe', text: 'shell.php is rejected. Even if stored, it is not web-accessible nor executable.' }
    ],
    fixSummary: 'Allowlist extensions, validate content, rename randomly, and store uploads outside the webroot (no execution).'
  },

  /* ============================ 11. MASS ASSIGNMENT ============================ */
  {
    id: 'mass',
    name: 'Mass Assignment',
    short: 'MassAssign',
    cwe: 'CWE-915',
    severity: 'HIGH',
    accent: '#f59e0b',
    icon: 'layers',
    banner: 'mass',
    tagline: 'One extra field, instant admin.',
    description:
      "Mass Assignment occurs when a framework binds all request parameters to a model without filtering. An attacker " +
      "adds sensitive fields (is_admin, role, balance) to the payload, and the app persists them — leading to " +
      "privilege escalation.",
    language: 'php',
    vulnerable:
`<?php
// profile.php — update the current user
$data = json_decode(file_get_contents('php://input'), true);
$user = User::find($_SESSION['user_id']);
$user->fill($data)->save();
echo "Updated";`,
    patched:
`<?php
// profile.php — only allow safe, editable fields
$data = json_decode(file_get_contents('php://input'), true);
$user = User::find($_SESSION['user_id']);
$user->fill(array_intersect_key($data, array_flip(['name','email'])))->save();
echo "Updated";`,
    sourceLines: [2],
    sinkLines: [4],
    fixLines: [4],
    payload: '{"name":"bob","is_admin":true}',
    inputLabel: 'body',
    inputValue: '{"name":"bob","is_admin":true}',
    anatomy: [
      { text: '{"name":"bob",', label: 'Legitimate field', desc: 'A normal field the user is allowed to edit.', color: '#22c55e' },
      { text: '"is_admin":true', label: 'Privilege field', desc: 'A sensitive field the user should never control — but fill() binds it anyway.', color: '#ef4444' },
      { text: '}', label: 'Auto-binding', desc: 'fill() mass-assigns every key, with no allowlist of editable attributes.', color: '#f59e0b' }
    ],
    outputVuln: {
      kind: 'json',
      caption: 'PATCH /profile.php — fill() bound is_admin',
      data: { id: 7, name: 'bob', email: 'bob@corp.test', is_admin: true },
      warn: true,
      note: 'The user escalated themselves to administrator.'
    },
    outputPatched: {
      kind: 'json',
      caption: 'Only name / email allowed; is_admin ignored',
      data: { id: 7, name: 'bob', email: 'bob@corp.test', is_admin: false },
      note: 'array_intersect_key() strips is_admin before binding. The user stays non-admin.'
    },
    replay: [
      { kind: 'source', text: 'The request body is decoded into an associative array.' },
      { kind: 'inject', text: 'fill($data) mass-assigns every key onto the user model.' },
      { kind: 'break', text: 'There is no allowlist — the attacker adds is_admin:true to the body.' },
      { kind: 'leak', text: 'save() persists is_admin=true. The user is now an administrator.' },
      { kind: 'patch', text: 'array_intersect_key() restricts binding to an explicit allowlist (name, email).' },
      { kind: 'safe', text: 'is_admin is stripped before binding. The user stays non-admin.' }
    ],
    fixSummary: 'Use an explicit allowlist of editable fields (fillable / guarded); never bind the whole request to a model.'
  },

  /* ============================ 12. RACE CONDITION ============================ */
  {
    id: 'race',
    name: 'Race Condition',
    short: 'Race',
    cwe: 'CWE-362',
    severity: 'HIGH',
    accent: '#ef4444',
    icon: 'clock',
    banner: 'race',
    tagline: 'Two requests, one stale balance.',
    description:
      "Race Conditions (TOCTOU) exploit the gap between checking a condition and acting on it. Parallel requests read " +
      "the same stale state and both act — double-spending balances, reusing coupons, or bypassing limits.",
    language: 'php',
    vulnerable:
`<?php
// withdraw.php — check balance, then deduct
$bal = get_balance($_SESSION['user_id']);
if ($bal >= 100) {
    set_balance($_SESSION['user_id'], $bal - 100);
    payout(100);
}`,
    patched:
`<?php
// withdraw.php — atomic conditional update (single statement)
$ok = query("UPDATE accounts SET balance = balance - 100 WHERE user_id = ? AND balance >= 100", $_SESSION['user_id']);
if (affected_rows() === 1) { payout(100); }
else { exit("Insufficient funds"); }`,
    sourceLines: [2],
    sinkLines: [4, 5],
    fixLines: [2, 3],
    payload: '2× concurrent POST /withdraw.php',
    inputLabel: 'request',
    inputValue: 'withdraw 100 ×2 (parallel)',
    anatomy: [
      { text: 'POST /withdraw.php', label: 'Request A', desc: 'Reads balance=100, passes the check.', color: '#f59e0b' },
      { text: 'POST /withdraw.php', label: 'Request B (parallel)', desc: 'Reads the same balance=100 before A writes — also passes.', color: '#ef4444' },
      { text: 'check → act gap', label: 'TOCTOU window', desc: 'Time-of-check to time-of-use: both act on stale state, double-spending.', color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'terminal',
      caption: 'Two parallel withdrawals, balance started at 100',
      lines: ['A: balance 100 → 0, payout 100', 'B: balance 100 → 0, payout 100', 'Total paid out: 200 (balance only had 100)'],
      note: 'Double spend — 200 paid out from a 100 balance.'
    },
    outputPatched: {
      kind: 'terminal',
      caption: 'Atomic UPDATE ... WHERE balance >= 100',
      lines: ['A: 1 row affected → payout 100', 'B: 0 rows affected → Insufficient funds', 'Total paid out: 100'],
      note: 'Check-and-deduct is one indivisible step. Only one request wins.'
    },
    replay: [
      { kind: 'source', text: 'Two withdrawal requests arrive at the same time.' },
      { kind: 'inject', text: 'Both read balance=100 before either writes (check-then-act).' },
      { kind: 'break', text: 'Both pass the >=100 check during the time-of-check → time-of-use gap.' },
      { kind: 'leak', text: 'Both deduct and pay out — 200 paid from a 100 balance (double spend).' },
      { kind: 'patch', text: 'A single atomic UPDATE ... WHERE balance>=100 makes check-and-deduct one indivisible step.' },
      { kind: 'safe', text: 'Only one request affects a row; the second gets 0 rows → Insufficient funds.' }
    ],
    fixSummary: 'Make check-and-act atomic: conditional UPDATE, transactions / row locks, or unique constraints.'
  },

  /* ============================ 13. HTTP REQUEST SMUGGLING ============================ */
  {
    id: 'smuggle',
    name: 'HTTP Request Smuggling',
    short: 'Smuggling',
    cwe: 'CWE-444',
    severity: 'HIGH',
    accent: '#0ea5e9',
    icon: 'layers',
    banner: 'smuggle',
    tagline: 'Two servers, one ambiguous request.',
    description:
      "HTTP Request Smuggling exploits disagreement between a front-end and back-end over where a request ends " +
      "(Content-Length vs Transfer-Encoding). A crafted ambiguous request makes the back-end see a smuggled second " +
      "request — bypassing controls, poisoning caches, or hijacking sessions.",
    language: 'javascript',
    vulnerable:
`// proxy.js — forwards framing headers as-is
http.createServer((req, res) => {
  // both Content-Length and Transfer-Encoding pass through
  proxy.web(req, res, { target: backend });
}).listen(80);`,
    patched:
`// proxy.js — reject ambiguous framing, normalize
http.createServer((req, res) => {
  const cl = req.headers['content-length'];
  const te = req.headers['transfer-encoding'];
  if (cl && te) { res.writeHead(400); return res.end(); }
  delete req.headers['transfer-encoding'];
  proxy.web(req, res, { target: backend });
}).listen(80);`,
    sourceLines: [1, 2],
    sinkLines: [3],
    fixLines: [2, 3, 4, 5],
    payload: 'Content-Length: 6  +  Transfer-Encoding: chunked',
    inputLabel: 'framing',
    inputValue: 'CL: 6 / TE: chunked',
    anatomy: [
      { text: 'Content-Length: 6', label: 'Front-end framing', desc: 'The front-end uses Content-Length to decide where the body ends.', color: '#0ea5e9' },
      { text: 'Transfer-Encoding: chunked', label: 'Back-end framing', desc: 'The back-end uses chunked encoding instead — a different boundary.', color: '#ef4444' },
      { text: '0\\r\\n\\r\\nX', label: 'Smuggled prefix', desc: 'The back-end ends at chunk 0; the leftover X prefixes the next request.', color: '#f59e0b' }
    ],
    outputVuln: {
      kind: 'terminal',
      caption: 'CL.TE: front-end uses Content-Length, back-end uses Transfer-Encoding',
      lines: ['Front-end (Content-Length) forwards the whole body', 'Back-end (chunked) reads chunk 0 = end of request', 'Leftover "X" prefixes the next request → XPOST /admin'],
      note: 'A hidden second request is processed by the back-end, bypassing front-end controls.'
    },
    outputPatched: {
      kind: 'http',
      caption: 'Edge rejects requests carrying both framing headers',
      status: 400,
      statusText: 'Bad Request',
      body: 'Ambiguous framing rejected',
      note: 'Content-Length + Transfer-Encoding together is refused; framing is normalized.'
    },
    replay: [
      { kind: 'source', text: 'A request carries both Content-Length and Transfer-Encoding headers.' },
      { kind: 'inject', text: 'The proxy forwards both framing headers to the back-end unchanged.' },
      { kind: 'break', text: 'Front-end and back-end disagree on the body boundary (CL.TE).' },
      { kind: 'leak', text: 'The back-end treats leftover bytes as a new, smuggled request (e.g. XPOST /admin).' },
      { kind: 'patch', text: 'Reject ambiguous framing (CL + TE) and normalize / strip Transfer-Encoding at the edge.' },
      { kind: 'safe', text: 'The ambiguous request is refused with 400. No smuggled request reaches the back-end.' }
    ],
    fixSummary: 'Reject CL+TE ambiguity, normalize framing at the edge, and prefer HTTP/2 end-to-end.'
  },

  /* ============================ 14. PROTOTYPE POLLUTION ============================ */
  {
    id: 'proto',
    name: 'Prototype Pollution',
    short: 'ProtoPoll',
    cwe: 'CWE-1321',
    severity: 'HIGH',
    accent: '#eab308',
    icon: 'braces',
    banner: 'proto',
    tagline: 'Pollute one prototype, taint every object.',
    description:
      "Prototype Pollution is a JavaScript flaw: merging or setting attacker-controlled keys like __proto__ writes onto " +
      "Object.prototype. Every object in the process inherits the injected property — enabling auth bypass, DoS, or " +
      "sometimes RCE.",
    language: 'javascript',
    vulnerable:
`// merge.js — deep-merge user JSON into config
function merge(target, source) {
  for (const key in source) {
    if (typeof source[key] === 'object') {
      target[key] = target[key] || {};
      merge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
}
merge(config, JSON.parse(req.body));`,
    patched:
`// merge.js — block prototype keys during merge
const BLOCKED = ['__proto__', 'constructor', 'prototype'];
function merge(target, source) {
  for (const key in source) {
    if (BLOCKED.includes(key)) continue;
    if (typeof source[key] === 'object' && source[key] !== null) {
      target[key] = target[key] || {};
      merge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
}
merge(config, JSON.parse(req.body));`,
    sourceLines: [11],
    sinkLines: [4, 5],
    fixLines: [1, 4],
    payload: '{"__proto__":{"isAdmin":true}}',
    inputLabel: 'body',
    inputValue: '{"__proto__":{"isAdmin":true}}',
    anatomy: [
      { text: '{"__proto__":', label: 'Prototype key', desc: '__proto__ resolves to Object.prototype — shared by every object.', color: '#ef4444' },
      { text: '{"isAdmin":true}', label: 'Injected property', desc: 'Adds isAdmin to the prototype, so all objects inherit it.', color: '#f59e0b' },
      { text: '}', label: 'Recursive merge', desc: 'The merge walks into __proto__ and writes onto Object.prototype.', color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'json',
      caption: 'After merge(config, payload):',
      data: { polluted: 'Object.prototype.isAdmin = true', check: '({}).isAdmin === true', impact: 'every object inherits isAdmin' },
      warn: true,
      note: 'Object.prototype is polluted — any object now appears admin (auth bypass / DoS / RCE).'
    },
    outputPatched: {
      kind: 'text',
      caption: '__proto__ / constructor / prototype keys are skipped',
      message: '({}).isAdmin === undefined',
      note: 'The payload key is blocked. Object.prototype stays clean.'
    },
    replay: [
      { kind: 'source', text: 'User-controlled JSON is deep-merged into a config object.' },
      { kind: 'inject', text: 'The merge recurses into every key, including __proto__.' },
      { kind: 'break', text: '__proto__ points to Object.prototype — shared by all objects in the process.' },
      { kind: 'leak', text: 'isAdmin:true is written onto the prototype; every object now inherits it.' },
      { kind: 'patch', text: 'Block __proto__, constructor, and prototype keys before merging.' },
      { kind: 'safe', text: 'The payload key is skipped. Object.prototype stays clean.' }
    ],
    fixSummary: 'Block __proto__/constructor/prototype in merges; use Object.create(null), Map, or schema validation.'
  },

  /* ============================ 15. OPEN REDIRECT ============================ */
  {
    id: 'redirect',
    name: 'Open Redirect',
    short: 'Redirect',
    cwe: 'CWE-601',
    severity: 'MEDIUM',
    accent: '#f472b6',
    icon: 'redirect',
    banner: 'redirect',
    tagline: 'Your trusted domain, their destination.',
    description:
      "Open Redirect lets an attacker use your trusted domain to send victims to an arbitrary external URL. Because the " +
      "link starts on your site, victims trust it — making phishing and token theft far more convincing.",
    language: 'php',
    vulnerable:
`<?php
// redirect.php — redirect to a return URL
$url = $_GET['url'];
header("Location: " . $url);
exit;`,
    patched:
`<?php
// redirect.php — only same-site relative paths allowed
$url = $_GET['url'];
if ($url[0] !== '/' || strpos($url, '//') === 0) { exit("Invalid redirect"); }
header("Location: " . $url);
exit;`,
    sourceLines: [2],
    sinkLines: [3],
    fixLines: [3],
    payload: 'https://evil.test/phish',
    inputLabel: 'url',
    inputValue: 'https://evil.test/phish',
    anatomy: [
      { text: 'https://', label: 'Absolute URL', desc: 'A full external URL the browser will navigate to.', color: '#94a3b8' },
      { text: 'evil.test', label: 'Attacker domain', desc: 'A look-alike site the victim trusts because the link came from your domain.', color: '#ef4444' },
      { text: '/phish', label: 'Phishing path', desc: 'Lands the victim on a credential-harvesting page.', color: '#f59e0b' }
    ],
    outputVuln: {
      kind: 'http',
      caption: 'Response to GET /redirect.php?url=https://evil.test/phish',
      status: 302,
      statusText: 'Found',
      body: 'Location: https://evil.test/phish',
      note: 'The victim leaves your trusted domain and lands on the attacker\'s page.'
    },
    outputPatched: {
      kind: 'text',
      caption: 'Absolute / protocol-relative URLs rejected',
      message: 'Invalid redirect',
      note: 'Only same-site relative paths (single leading /) are allowed.'
    },
    replay: [
      { kind: 'source', text: 'The url parameter is attacker-controlled.' },
      { kind: 'inject', text: "header('Location: ' . $url) redirects the browser to it." },
      { kind: 'break', text: 'No validation — an absolute external URL is accepted.' },
      { kind: 'leak', text: "The victim leaves your trusted domain and lands on the attacker's phishing page." },
      { kind: 'patch', text: 'Only same-site relative paths (starting with a single /) are allowed.' },
      { kind: 'safe', text: 'The external URL is rejected. The victim stays on your site.' }
    ],
    fixSummary: 'Allowlist redirect targets or accept only same-site relative paths; never redirect to a raw user URL.'
  },

  /* ============================ 16. CORS MISCONFIGURATION ============================ */
  {
    id: 'cors',
    name: 'CORS Misconfiguration',
    short: 'CORS',
    cwe: 'CWE-942',
    severity: 'HIGH',
    accent: '#c084fc',
    icon: 'globe',
    banner: 'cors',
    tagline: 'Reflect any origin, leak any session.',
    description:
      "CORS Misconfiguration reflects any Origin (or uses a wildcard) while allowing credentials. A malicious site can " +
      "then make authenticated cross-origin requests and read the victim's private data, because the browser trusts the " +
      "server's permissive CORS headers.",
    language: 'php',
    vulnerable:
`<?php
// api.php — reflect any Origin with credentials
header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
header("Access-Control-Allow-Credentials: true");
echo json_encode($private_data);`,
    patched:
`<?php
// api.php — allowlist trusted origins only
$allowed = ['https://app.test', 'https://admin.app.test'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowed, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Access-Control-Allow-Credentials: true");
}
echo json_encode($private_data);`,
    sourceLines: [2],
    sinkLines: [2, 3],
    fixLines: [2, 3, 4, 5, 6],
    payload: 'Origin: https://evil.test',
    inputLabel: 'Origin',
    inputValue: 'https://evil.test',
    anatomy: [
      { text: 'Origin: https://evil.test', label: 'Attacker origin', desc: "The attacker's page makes a credentialed cross-origin fetch.", color: '#ef4444' },
      { text: 'Allow-Origin: <reflected>', label: 'Reflected origin', desc: 'The server echoes any Origin back, trusting it.', color: '#f59e0b' },
      { text: 'Allow-Credentials: true', label: 'Cookies allowed', desc: "With reflection, the browser sends the victim's cookies and lets evil.test read the response.", color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'http',
      caption: "Response to evil.test (victim's cookies attached)",
      status: 200,
      statusText: 'OK',
      body: 'Access-Control-Allow-Origin: https://evil.test\nAccess-Control-Allow-Credentials: true\n\n{ "private": "data" }',
      note: 'evil.test can read the victim\'s private authenticated data cross-origin.'
    },
    outputPatched: {
      kind: 'http',
      caption: 'Origin evil.test is not in the allowlist',
      status: 200,
      statusText: 'OK',
      body: '(no Access-Control-Allow-Origin header)',
      note: 'The browser blocks evil.test from reading the response.'
    },
    replay: [
      { kind: 'source', text: "The request's Origin header is attacker-controlled." },
      { kind: 'inject', text: 'The server reflects it into Access-Control-Allow-Origin and allows credentials.' },
      { kind: 'break', text: 'Any origin is trusted — including evil.test — and cookies are sent cross-origin.' },
      { kind: 'leak', text: "The attacker's page reads the victim's private authenticated data." },
      { kind: 'patch', text: 'Only an explicit allowlist of trusted origins gets the CORS headers.' },
      { kind: 'safe', text: 'evil.test receives no Allow-Origin header; the browser blocks the read.' }
    ],
    fixSummary: 'Allowlist trusted origins; never reflect arbitrary Origin with Allow-Credentials:true.'
  },

  /* ============================ 17. BRUTE FORCE ============================ */
  {
    id: 'brute',
    name: 'Brute Force / Credential Stuffing',
    short: 'BruteForce',
    cwe: 'CWE-307',
    severity: 'HIGH',
    accent: '#fb7185',
    icon: 'key',
    banner: 'brute',
    tagline: 'Unlimited guesses, one weak password.',
    description:
      "Brute Force / credential stuffing abuses authentication that allows unlimited attempts. Automated tools try " +
      "wordlists or leaked credential pairs until a weak password matches; without rate limiting, lockout, or MFA, " +
      "the account falls.",
    language: 'php',
    vulnerable:
`<?php
// login.php — unlimited attempts, no lockout
$user = $_POST['user'];
$pass = $_POST['pass'];
$stmt = $conn->prepare("SELECT id, hash FROM users WHERE user = ?");
$stmt->bind_param("s", $user);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();
if ($row && password_verify($pass, $row['hash'])) {
    $_SESSION['uid'] = $row['id'];
    echo "Welcome";
} else {
    echo "Invalid credentials";   // attacker can retry forever
}`,
    patched:
`<?php
// login.php — rate limit + lockout per account/IP
$key = 'login:' . $_POST['user'] . ':' . $_SERVER['REMOTE_ADDR'];
$tries = (int) $cache->get($key);
if ($tries >= 5) { http_response_code(429); exit("Too many attempts. Try later."); }
$stmt = $conn->prepare("SELECT id, hash FROM users WHERE user = ?");
$stmt->bind_param("s", $_POST['user']);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();
if ($row && password_verify($_POST['pass'], $row['hash'])) {
    $cache->delete($key);
    $_SESSION['uid'] = $row['id'];
    echo "Welcome";
} else {
    $cache->set($key, $tries + 1, 900);
    echo "Invalid credentials";
}`,
    sourceLines: [3],
    sinkLines: [8, 12],
    fixLines: [2, 3, 4, 14],
    payload: 'hydra -l admin -P rockyou.txt target http-post-form',
    inputLabel: 'pass',
    inputValue: 'wordlist loop (rockyou.txt)',
    anatomy: [
      { text: '-l admin', label: 'Target account', desc: 'A known or guessed username to attack.', color: '#f59e0b' },
      { text: '-P rockyou.txt', label: 'Wordlist', desc: 'Thousands of candidate passwords tried automatically.', color: '#ef4444' },
      { text: 'http-post-form', label: 'Automated retry', desc: 'The tool posts login attempts as fast as the server allows — no limit stops it.', color: '#a855f7' }
    ],
    outputVuln: {
      kind: 'terminal',
      caption: 'Automated wordlist against /login.php (no rate limit)',
      lines: ['pass=password   → Invalid credentials', 'pass=123456     → Invalid credentials', 'pass=qwerty     → Invalid credentials', 'pass=admin123   → Welcome (session set)'],
      note: 'The weak password falls after a few guesses; nothing throttled or locked the account.'
    },
    outputPatched: {
      kind: 'http',
      caption: 'After 5 failed attempts for this account/IP',
      status: 429,
      statusText: 'Too Many Requests',
      body: 'Too many attempts. Try later.',
      note: 'Rate limit + lockout stops the wordlist; the attacker is throttled.'
    },
    replay: [
      { kind: 'source', text: 'The login endpoint accepts unlimited POST attempts with no throttle.' },
      { kind: 'inject', text: 'An attacker scripts a wordlist (or leaked credential pairs) against the form.' },
      { kind: 'break', text: 'No rate limit, lockout, delay, or CAPTCHA — every guess is processed at full speed.' },
      { kind: 'leak', text: 'A weak password matches; the attacker gets a valid session.' },
      { kind: 'patch', text: 'Count failures per account/IP; lock out (429) after a threshold and reset on success.' },
      { kind: 'safe', text: 'After 5 failures the endpoint returns 429; the wordlist is throttled.' }
    ],
    fixSummary: 'Rate-limit + lockout per account/IP, add delay/CAPTCHA, enforce strong passwords and MFA.'
  }
];

/* Coming-soon slots (roadmap teaser, non-interactive) — catalog complete for v1 */
LVC.comingSoon = [];

LVC.getChannel = function (id) {
  return LVC.channels.find(function (c) { return c.id === id; }) ||
    (LVC.cves || []).find(function (c) { return c.id === id; }) || null;
};
