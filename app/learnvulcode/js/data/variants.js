/* LearnVulCode — multi-language code variants (Node.js / Python).
 * Attached to channels as ch.alt; ch.langs lists available language keys.
 * PHP (or JS for proto/smuggle) stays the primary example in channels.js.
 * All code DISPLAY-ONLY; outputs/replay narrative are language-agnostic.
 */
window.LVC = window.LVC || {};

LVC.LANG_META = {
  php:        { label: 'PHP',        grammar: 'php' },
  javascript: { label: 'JAVASCRIPT', grammar: 'javascript' },
  node:       { label: 'NODE.JS',    grammar: 'javascript' },
  py:         { label: 'PYTHON',     grammar: 'python' },
  go:         { label: 'GO',         grammar: 'go' },
  bash:       { label: 'BASH',       grammar: 'bash' }
};

LVC.variants = {
  sqli: {
    node: {
      vulnerable:
`// search.js — Express + mysql, string concat
app.get('/search', (req, res) => {
  const name = req.query.name;
  const sql = "SELECT * FROM users WHERE name = '" + name + "'";
  conn.query(sql, (e, rows) => res.json(rows));
});`,
      patched:
`// search.js — parameterized query
app.get('/search', (req, res) => {
  const sql = "SELECT * FROM users WHERE name = ?";
  conn.query(sql, [req.query.name], (e, rows) => res.json(rows));
});`,
      sourceLines: [2], sinkLines: [3, 4], fixLines: [2, 3]
    },
    py: {
      vulnerable:
`# search.py — Flask + sqlite, % formatting
@app.route('/search')
def search():
    name = request.args['name']
    sql = "SELECT * FROM users WHERE name = '%s'" % name
    return jsonify(db.execute(sql).fetchall())`,
      patched:
`# search.py — parameterized query
@app.route('/search')
def search():
    sql = "SELECT * FROM users WHERE name = ?"
    return jsonify(db.execute(sql, (request.args['name'],)).fetchall())`,
      sourceLines: [3], sinkLines: [4, 5], fixLines: [3, 4]
    }
  },

  xss: {
    node: {
      vulnerable:
`// greet.js — reflect input into HTML
app.get('/greet', (req, res) => {
  const name = req.query.name;
  res.send("<h1>Hello, " + name + "!</h1>");
});`,
      patched:
`// greet.js — escape HTML output
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
app.get('/greet', (req, res) => {
  res.send("<h1>Hello, " + esc(req.query.name) + "!</h1>");
});`,
      sourceLines: [2], sinkLines: [3], fixLines: [1, 3]
    },
    py: {
      vulnerable:
`# greet.py — Flask reflects input raw
@app.route('/greet')
def greet():
    name = request.args['name']
    return "<h1>Hello, " + name + "!</h1>"`,
      patched:
`# greet.py — escape HTML output
from markupsafe import escape
@app.route('/greet')
def greet():
    return "<h1>Hello, " + escape(request.args['name']) + "!</h1>"`,
      sourceLines: [3], sinkLines: [4], fixLines: [1, 4]
    }
  },

  idor: {
    node: {
      vulnerable:
`// api/profile.js — fetch by id, no ownership check
app.get('/api/profile', (req, res) => {
  const id = req.query.id;
  db.query("SELECT * FROM users WHERE id = " + id, (e, r) => res.json(r[0]));
});`,
      patched:
`// api/profile.js — scope to the session owner
app.get('/api/profile', (req, res) => {
  const id = req.query.id;
  db.query("SELECT * FROM users WHERE id = ? AND owner_id = ?", [id, req.session.uid], (e, r) => {
    if (!r.length) return res.status(403).json({ error: 'Forbidden' });
    res.json(r[0]);
  });
});`,
      sourceLines: [2], sinkLines: [3], fixLines: [3, 4]
    },
    py: {
      vulnerable:
`# api/profile.py — no ownership check
@app.route('/api/profile')
def profile():
    uid = request.args['id']
    row = db.execute("SELECT * FROM users WHERE id = %s" % uid).fetchone()
    return jsonify(row)`,
      patched:
`# api/profile.py — scope to the session owner
@app.route('/api/profile')
def profile():
    row = db.execute("SELECT * FROM users WHERE id = ? AND owner_id = ?", (request.args['id'], session['uid'])).fetchone()
    if row is None: abort(403)
    return jsonify(row)`,
      sourceLines: [3], sinkLines: [4], fixLines: [3, 4]
    }
  },

  cmd: {
    node: {
      vulnerable:
`// ping.js — exec with concatenated input
app.get('/ping', (req, res) => {
  const host = req.query.host;
  exec("ping -c 2 " + host, (e, out) => res.send("<pre>" + out + "</pre>"));
});`,
      patched:
`// ping.js — validate IP + execFile (no shell)
app.get('/ping', (req, res) => {
  const host = req.query.host;
  if (!net.isIP(host)) return res.status(400).send("Invalid host");
  execFile("ping", ["-c", "2", host], (e, out) => res.send("<pre>" + out + "</pre>"));
});`,
      sourceLines: [2], sinkLines: [3], fixLines: [3, 4]
    },
    py: {
      vulnerable:
`# ping.py — subprocess with shell=True
@app.route('/ping')
def ping():
    host = request.args['host']
    out = subprocess.check_output("ping -c 2 " + host, shell=True)
    return "<pre>" + out.decode() + "</pre>"`,
      patched:
`# ping.py — validate + argument list (no shell)
@app.route('/ping')
def ping():
    host = request.args['host']
    if not re.fullmatch(r'[0-9.]+', host): abort(400)
    out = subprocess.check_output(["ping", "-c", "2", host])
    return "<pre>" + escape(out.decode()) + "</pre>"`,
      sourceLines: [3], sinkLines: [4], fixLines: [4, 5]
    }
  },

  trav: {
    node: {
      vulnerable:
`// download.js — path concat with user input
app.get('/download', (req, res) => {
  const file = req.query.file;
  res.sendFile("/var/www/reports/" + file);
});`,
      patched:
`// download.js — resolve + confine to base dir
app.get('/download', (req, res) => {
  const base = "/var/www/reports/";
  const real = path.resolve(base, req.query.file);
  if (!real.startsWith(base)) return res.status(400).send("Invalid file");
  res.sendFile(real);
});`,
      sourceLines: [2], sinkLines: [3], fixLines: [2, 3, 4]
    },
    py: {
      vulnerable:
`# download.py — join with user input
@app.route('/download')
def download():
    file = request.args['file']
    return send_file("/var/www/reports/" + file)`,
      patched:
`# download.py — realpath confinement
@app.route('/download')
def download():
    base = "/var/www/reports/"
    real = os.path.realpath(os.path.join(base, request.args['file']))
    if not real.startswith(base): abort(400)
    return send_file(real)`,
      sourceLines: [3], sinkLines: [4], fixLines: [3, 4, 5]
    }
  },

  csrf: {
    node: {
      vulnerable:
`// transfer.js — cookie-only, no CSRF token
app.post('/transfer', (req, res) => {
  transfer(req.session.uid, req.body.to, req.body.amount);
  res.send("Transfer complete");
});`,
      patched:
`// transfer.js — csurf middleware verifies the token
app.post('/transfer', csrfProtection, (req, res) => {
  transfer(req.session.uid, req.body.to, req.body.amount);
  res.send("Transfer complete");
});`,
      sourceLines: [2], sinkLines: [2], fixLines: [1]
    },
    py: {
      vulnerable:
`# transfer.py — cookie-only, no CSRF token
@app.route('/transfer', methods=['POST'])
def transfer_view():
    transfer(session['uid'], request.form['to'], request.form['amount'])
    return "Transfer complete"`,
      patched:
`# transfer.py — Flask-WTF CSRFProtect validates token
csrf = CSRFProtect(app)
@app.route('/transfer', methods=['POST'])
def transfer_view():
    transfer(session['uid'], request.form['to'], request.form['amount'])
    return "Transfer complete"`,
      sourceLines: [3], sinkLines: [3], fixLines: [1]
    }
  },

  ssrf: {
    node: {
      vulnerable:
`// fetch.js — server-side fetch of a user URL
app.get('/fetch', (req, res) => {
  const url = req.query.url;
  fetch(url).then(r => r.text()).then(t => res.send(t));
});`,
      patched:
`// fetch.js — block private / reserved IPs
app.get('/fetch', async (req, res) => {
  const host = new URL(req.query.url).hostname;
  const ip = await dns.lookup(host);
  if (isPrivate(ip.address)) return res.status(400).send("Internal URLs blocked");
  fetch(req.query.url).then(r => r.text()).then(t => res.send(t));
});`,
      sourceLines: [2], sinkLines: [3], fixLines: [2, 3, 4]
    },
    py: {
      vulnerable:
`# fetch.py — requests.get of a user URL
@app.route('/fetch')
def fetch_view():
    url = request.args['url']
    return requests.get(url).text`,
      patched:
`# fetch.py — block private / reserved / link-local
@app.route('/fetch')
def fetch_view():
    host = urlparse(request.args['url']).hostname
    ip = ipaddress.ip_address(socket.gethostbyname(host))
    if ip.is_private or ip.is_reserved or ip.is_link_local: abort(400)
    return requests.get(request.args['url']).text`,
      sourceLines: [3], sinkLines: [4], fixLines: [3, 4, 5]
    }
  },

  xxe: {
    node: {
      vulnerable:
`// import.js — libxmljs with entity expansion
const libxmljs = require('libxmljs');
app.post('/import', (req, res) => {
  const doc = libxmljs.parseXml(req.body.xml, { noent: true, dtdload: true });
  res.send(doc.text());
});`,
      patched:
`// import.js — disable DTD / external entities
const libxmljs = require('libxmljs');
app.post('/import', (req, res) => {
  const doc = libxmljs.parseXml(req.body.xml, { noent: false, dtdload: false, nonet: true });
  res.send(doc.text());
});`,
      sourceLines: [3], sinkLines: [3], fixLines: [3]
    },
    py: {
      vulnerable:
`# import.py — lxml resolves entities
from lxml import etree
@app.route('/import', methods=['POST'])
def import_view():
    doc = etree.fromstring(request.data, etree.XMLParser(resolve_entities=True, load_dtd=True))
    return doc.text or ""`,
      patched:
`# import.py — disable entity resolution / network
from lxml import etree
@app.route('/import', methods=['POST'])
def import_view():
    parser = etree.XMLParser(resolve_entities=False, load_dtd=False, no_network=True)
    doc = etree.fromstring(request.data, parser)
    return doc.text or ""`,
      sourceLines: [4], sinkLines: [4], fixLines: [4, 5]
    }
  },

  deser: {
    node: {
      vulnerable:
`// prefs.js — node-serialize unserialize cookie
const serialize = require('node-serialize');
app.get('/prefs', (req, res) => {
  const prefs = serialize.unserialize(req.cookies.prefs);
  res.send("Hello, " + prefs.name);
});`,
      patched:
`// prefs.js — JSON.parse, never unserialize
app.get('/prefs', (req, res) => {
  const prefs = JSON.parse(req.cookies.prefs);
  res.send("Hello, " + escape(prefs.name));
});`,
      sourceLines: [3], sinkLines: [3], fixLines: [2, 3]
    },
    py: {
      vulnerable:
`# prefs.py — pickle.loads on a cookie
@app.route('/prefs')
def prefs():
    data = pickle.loads(base64.b64decode(request.cookies['prefs']))
    return "Hello, " + data['name']`,
      patched:
`# prefs.py — json.loads, never pickle untrusted
@app.route('/prefs')
def prefs():
    data = json.loads(request.cookies['prefs'])
    return "Hello, " + escape(data['name'])`,
      sourceLines: [3], sinkLines: [3], fixLines: [3, 4]
    }
  },

  upload: {
    node: {
      vulnerable:
`// upload.js — original filename inside webroot
const storage = multer.diskStorage({ destination: 'public/uploads/', filename: (r, f, cb) => cb(null, f.originalname) });
app.post('/upload', multer({ storage }).single('file'), (req, res) => res.send("Saved"));`,
      patched:
`// upload.js — allowlist ext, random name, outside webroot
const storage = multer.diskStorage({ destination: '/var/private/uploads/', filename: (r, f, cb) => cb(null, crypto.randomBytes(8).toString('hex') + path.extname(f.originalname)) });
const ok = ['.jpg', '.png', '.gif'];
app.post('/upload', multer({ storage, fileFilter: (r, f, cb) => cb(null, ok.includes(path.extname(f.originalname))) }).single('file'), (req, res) => res.send("Saved"));`,
      sourceLines: [1], sinkLines: [1], fixLines: [1, 2, 3]
    },
    py: {
      vulnerable:
`# upload.py — original filename inside webroot
@app.route('/upload', methods=['POST'])
def upload():
    f = request.files['file']
    f.save("static/uploads/" + f.filename)
    return "Saved"`,
      patched:
`# upload.py — allowlist ext, random name, outside webroot
ALLOWED = {'jpg', 'png', 'gif'}
@app.route('/upload', methods=['POST'])
def upload():
    f = request.files['file']
    ext = f.filename.rsplit('.', 1)[-1].lower()
    if ext not in ALLOWED: abort(400)
    f.save("/var/private/uploads/" + secrets.token_hex(8) + "." + ext)
    return "Saved"`,
      sourceLines: [3], sinkLines: [4], fixLines: [1, 6, 7]
    }
  },

  mass: {
    node: {
      vulnerable:
`// profile.js — Object.assign binds everything
app.patch('/profile', (req, res) => {
  const user = User.find(req.session.uid);
  Object.assign(user, req.body);
  user.save();
  res.send("Updated");
});`,
      patched:
`// profile.js — allowlist editable fields
const ALLOWED = ['name', 'email'];
app.patch('/profile', (req, res) => {
  const user = User.find(req.session.uid);
  for (const k of ALLOWED) if (k in req.body) user[k] = req.body[k];
  user.save();
  res.send("Updated");
});`,
      sourceLines: [3], sinkLines: [3], fixLines: [1, 4]
    },
    py: {
      vulnerable:
`# profile.py — update from the full request dict
@app.route('/profile', methods=['PATCH'])
def profile():
    user = User.get(session['uid'])
    user.update(**request.json)
    user.save()
    return "Updated"`,
      patched:
`# profile.py — allowlist editable fields
ALLOWED = {'name', 'email'}
@app.route('/profile', methods=['PATCH'])
def profile():
    user = User.get(session['uid'])
    user.update(**{k: v for k, v in request.json.items() if k in ALLOWED})
    user.save()
    return "Updated"`,
      sourceLines: [4], sinkLines: [4], fixLines: [1, 5]
    }
  },

  race: {
    node: {
      vulnerable:
`// withdraw.js — check then act
app.post('/withdraw', async (req, res) => {
  const bal = await getBalance(req.session.uid);
  if (bal >= 100) {
    await setBalance(req.session.uid, bal - 100);
    payout(100);
  }
  res.send("ok");
});`,
      patched:
`// withdraw.js — atomic conditional update
app.post('/withdraw', async (req, res) => {
  const r = await db.query("UPDATE accounts SET balance = balance - 100 WHERE uid = ? AND balance >= 100", [req.session.uid]);
  if (r.affectedRows === 1) payout(100);
  else return res.status(400).send("Insufficient funds");
  res.send("ok");
});`,
      sourceLines: [2], sinkLines: [4, 5], fixLines: [2, 3]
    },
    py: {
      vulnerable:
`# withdraw.py — check then act
@app.route('/withdraw', methods=['POST'])
def withdraw():
    bal = get_balance(session['uid'])
    if bal >= 100:
        set_balance(session['uid'], bal - 100)
        payout(100)
    return "ok"`,
      patched:
`# withdraw.py — atomic conditional update
@app.route('/withdraw', methods=['POST'])
def withdraw():
    n = db.execute("UPDATE accounts SET balance = balance - 100 WHERE uid = ? AND balance >= 100", (session['uid'],)).rowcount
    if n == 1: payout(100)
    else: abort(400)
    return "ok"`,
      sourceLines: [3], sinkLines: [5, 6], fixLines: [3, 4]
    }
  },

  redirect: {
    node: {
      vulnerable:
`// redirect.js — redirect to raw user URL
app.get('/redirect', (req, res) => {
  res.redirect(req.query.url);
});`,
      patched:
`// redirect.js — only same-site relative paths
app.get('/redirect', (req, res) => {
  const url = req.query.url;
  if (!url.startsWith('/') || url.startsWith('//')) return res.status(400).send("Invalid redirect");
  res.redirect(url);
});`,
      sourceLines: [2], sinkLines: [2], fixLines: [3]
    },
    py: {
      vulnerable:
`# redirect.py — redirect to raw user URL
@app.route('/redirect')
def redirect_view():
    return redirect(request.args['url'])`,
      patched:
`# redirect.py — only same-site relative paths
@app.route('/redirect')
def redirect_view():
    url = request.args['url']
    if not url.startswith('/') or url.startswith('//'): abort(400)
    return redirect(url)`,
      sourceLines: [3], sinkLines: [3], fixLines: [3, 4]
    }
  },

  cors: {
    node: {
      vulnerable:
`// api.js — reflect any Origin with credentials
app.get('/api', (req, res) => {
  res.set("Access-Control-Allow-Origin", req.headers.origin);
  res.set("Access-Control-Allow-Credentials", "true");
  res.json(privateData);
});`,
      patched:
`// api.js — allowlist trusted origins
const ALLOWED = ['https://app.test', 'https://admin.app.test'];
app.get('/api', (req, res) => {
  if (ALLOWED.includes(req.headers.origin)) {
    res.set("Access-Control-Allow-Origin", req.headers.origin);
    res.set("Access-Control-Allow-Credentials", "true");
  }
  res.json(privateData);
});`,
      sourceLines: [2], sinkLines: [2, 3], fixLines: [1, 3, 4, 5]
    },
    py: {
      vulnerable:
`# api.py — reflect any Origin with credentials
@app.route('/api')
def api():
    resp = jsonify(private_data)
    resp.headers['Access-Control-Allow-Origin'] = request.headers.get('Origin')
    resp.headers['Access-Control-Allow-Credentials'] = 'true'
    return resp`,
      patched:
`# api.py — allowlist trusted origins
ALLOWED = {'https://app.test', 'https://admin.app.test'}
@app.route('/api')
def api():
    resp = jsonify(private_data)
    origin = request.headers.get('Origin')
    if origin in ALLOWED:
        resp.headers['Access-Control-Allow-Origin'] = origin
        resp.headers['Access-Control-Allow-Credentials'] = 'true'
    return resp`,
      sourceLines: [4], sinkLines: [4, 5], fixLines: [1, 6, 7, 8]
    }
  }
};

/* Go variants (net/http stdlib). Omitted for xxe & deser: Go's encoding/xml and
 * encoding/gob are safe by default / lack classic gadget chains, so a "vulnerable Go"
 * example there would be misleading. */
LVC.goVariants = {
  sqli: {
    go: {
      vulnerable:
`// search.go — database/sql, string concat
func search(w http.ResponseWriter, r *http.Request) {
    name := r.URL.Query().Get("name")
    sql := "SELECT * FROM users WHERE name = '" + name + "'"
    rows, _ := db.Query(sql)
    writeRows(w, rows)
}`,
      patched:
`// search.go — parameterized query
func search(w http.ResponseWriter, r *http.Request) {
    name := r.URL.Query().Get("name")
    rows, _ := db.Query("SELECT * FROM users WHERE name = ?", name)
    writeRows(w, rows)
}`,
      sourceLines: [2], sinkLines: [3, 4], fixLines: [3]
    }
  },
  xss: {
    go: {
      vulnerable:
`// greet.go — reflect input into HTML
func greet(w http.ResponseWriter, r *http.Request) {
    name := r.URL.Query().Get("name")
    fmt.Fprintf(w, "<h1>Hello, %s!</h1>", name)
}`,
      patched:
`// greet.go — escape HTML output
func greet(w http.ResponseWriter, r *http.Request) {
    name := template.HTMLEscapeString(r.URL.Query().Get("name"))
    fmt.Fprintf(w, "<h1>Hello, %s!</h1>", name)
}`,
      sourceLines: [2], sinkLines: [3], fixLines: [2]
    }
  },
  idor: {
    go: {
      vulnerable:
`// profile.go — fetch by id, no ownership check
func profile(w http.ResponseWriter, r *http.Request) {
    id := r.URL.Query().Get("id")
    row := db.QueryRow("SELECT * FROM users WHERE id = " + id)
    json.NewEncoder(w).Encode(scan(row))
}`,
      patched:
`// profile.go — scope to the session owner
func profile(w http.ResponseWriter, r *http.Request) {
    id := r.URL.Query().Get("id")
    row := db.QueryRow("SELECT * FROM users WHERE id = ? AND owner_id = ?", id, sessionUID(r))
    u := scan(row)
    if u == nil { w.WriteHeader(403); return }
    json.NewEncoder(w).Encode(u)
}`,
      sourceLines: [2], sinkLines: [3], fixLines: [3, 5]
    }
  },
  cmd: {
    go: {
      vulnerable:
`// ping.go — exec through a shell with concat
func ping(w http.ResponseWriter, r *http.Request) {
    host := r.URL.Query().Get("host")
    out, _ := exec.Command("sh", "-c", "ping -c 2 "+host).Output()
    fmt.Fprintf(w, "<pre>%s</pre>", out)
}`,
      patched:
`// ping.go — validate IP + exec without a shell
func ping(w http.ResponseWriter, r *http.Request) {
    host := r.URL.Query().Get("host")
    if net.ParseIP(host) == nil { http.Error(w, "Invalid host", 400); return }
    out, _ := exec.Command("ping", "-c", "2", host).Output()
    fmt.Fprintf(w, "<pre>%s</pre>", template.HTMLEscapeString(string(out)))
}`,
      sourceLines: [2], sinkLines: [3], fixLines: [3, 4]
    }
  },
  trav: {
    go: {
      vulnerable:
`// download.go — path concat with user input
func download(w http.ResponseWriter, r *http.Request) {
    file := r.URL.Query().Get("file")
    http.ServeFile(w, r, "/var/www/reports/"+file)
}`,
      patched:
`// download.go — clean + confine to base dir
func download(w http.ResponseWriter, r *http.Request) {
    base := "/var/www/reports/"
    real := filepath.Join(base, filepath.Clean("/"+r.URL.Query().Get("file")))
    if !strings.HasPrefix(real, base) { http.Error(w, "Invalid file", 400); return }
    http.ServeFile(w, r, real)
}`,
      sourceLines: [2], sinkLines: [3], fixLines: [2, 3, 4]
    }
  },
  csrf: {
    go: {
      vulnerable:
`// transfer.go — cookie-only, no CSRF token
func transfer(w http.ResponseWriter, r *http.Request) {
    doTransfer(sessionUID(r), r.FormValue("to"), r.FormValue("amount"))
    fmt.Fprint(w, "Transfer complete")
}`,
      patched:
`// transfer.go — route wrapped with csrf.Protect middleware
// mux.Handle("/transfer", csrf.Protect(key)(http.HandlerFunc(transfer)))
func transfer(w http.ResponseWriter, r *http.Request) {
    doTransfer(sessionUID(r), r.FormValue("to"), r.FormValue("amount"))
    fmt.Fprint(w, "Transfer complete")
}`,
      sourceLines: [2], sinkLines: [2], fixLines: [1]
    }
  },
  ssrf: {
    go: {
      vulnerable:
`// fetch.go — server-side fetch of a user URL
func fetchURL(w http.ResponseWriter, r *http.Request) {
    url := r.URL.Query().Get("url")
    resp, _ := http.Get(url)
    body, _ := io.ReadAll(resp.Body)
    w.Write(body)
}`,
      patched:
`// fetch.go — block private / reserved IPs
func fetchURL(w http.ResponseWriter, r *http.Request) {
    u, _ := url.Parse(r.URL.Query().Get("url"))
    ips, _ := net.LookupIP(u.Hostname())
    if isPrivate(ips[0]) { http.Error(w, "Internal URLs blocked", 400); return }
    resp, _ := http.Get(u.String())
    body, _ := io.ReadAll(resp.Body)
    w.Write(body)
}`,
      sourceLines: [2], sinkLines: [3], fixLines: [2, 3, 4]
    }
  },
  upload: {
    go: {
      vulnerable:
`// upload.go — original filename inside webroot
func upload(w http.ResponseWriter, r *http.Request) {
    f, hdr, _ := r.FormFile("file")
    dst, _ := os.Create("public/uploads/" + hdr.Filename)
    io.Copy(dst, f)
    fmt.Fprint(w, "Saved")
}`,
      patched:
`// upload.go — allowlist ext, random name, outside webroot
var allowed = map[string]bool{".jpg": true, ".png": true, ".gif": true}
func upload(w http.ResponseWriter, r *http.Request) {
    f, hdr, _ := r.FormFile("file")
    ext := strings.ToLower(filepath.Ext(hdr.Filename))
    if !allowed[ext] { http.Error(w, "Type not allowed", 400); return }
    dst, _ := os.Create("/var/private/uploads/" + randHex() + ext)
    io.Copy(dst, f)
    fmt.Fprint(w, "Saved")
}`,
      sourceLines: [2], sinkLines: [3], fixLines: [1, 5, 6]
    }
  },
  mass: {
    go: {
      vulnerable:
`// profile.go — decode full body into the DB model
func profile(w http.ResponseWriter, r *http.Request) {
    user := loadUser(sessionUID(r))
    json.NewDecoder(r.Body).Decode(&user)
    user.Save()
    fmt.Fprint(w, "Updated")
}`,
      patched:
`// profile.go — decode into an allowlisted DTO
type profileDTO struct{ Name, Email string }
func profile(w http.ResponseWriter, r *http.Request) {
    var dto profileDTO
    json.NewDecoder(r.Body).Decode(&dto)
    user := loadUser(sessionUID(r))
    user.Name, user.Email = dto.Name, dto.Email
    user.Save()
    fmt.Fprint(w, "Updated")
}`,
      sourceLines: [3], sinkLines: [3], fixLines: [1, 4, 6]
    }
  },
  race: {
    go: {
      vulnerable:
`// withdraw.go — check then act
func withdraw(w http.ResponseWriter, r *http.Request) {
    bal := getBalance(sessionUID(r))
    if bal >= 100 {
        setBalance(sessionUID(r), bal-100)
        payout(100)
    }
    fmt.Fprint(w, "ok")
}`,
      patched:
`// withdraw.go — atomic conditional update
func withdraw(w http.ResponseWriter, r *http.Request) {
    res, _ := db.Exec("UPDATE accounts SET balance = balance - 100 WHERE uid = ? AND balance >= 100", sessionUID(r))
    n, _ := res.RowsAffected()
    if n == 1 { payout(100) } else { http.Error(w, "Insufficient funds", 400); return }
    fmt.Fprint(w, "ok")
}`,
      sourceLines: [2], sinkLines: [4, 5], fixLines: [2, 4]
    }
  },
  redirect: {
    go: {
      vulnerable:
`// redirect.go — redirect to raw user URL
func redirect(w http.ResponseWriter, r *http.Request) {
    http.Redirect(w, r, r.URL.Query().Get("url"), 302)
}`,
      patched:
`// redirect.go — only same-site relative paths
func redirect(w http.ResponseWriter, r *http.Request) {
    u := r.URL.Query().Get("url")
    if !strings.HasPrefix(u, "/") || strings.HasPrefix(u, "//") { http.Error(w, "Invalid redirect", 400); return }
    http.Redirect(w, r, u, 302)
}`,
      sourceLines: [2], sinkLines: [2], fixLines: [3]
    }
  },
  cors: {
    go: {
      vulnerable:
`// api.go — reflect any Origin with credentials
func api(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Access-Control-Allow-Origin", r.Header.Get("Origin"))
    w.Header().Set("Access-Control-Allow-Credentials", "true")
    json.NewEncoder(w).Encode(privateData)
}`,
      patched:
`// api.go — allowlist trusted origins
var allowed = map[string]bool{"https://app.test": true, "https://admin.app.test": true}
func api(w http.ResponseWriter, r *http.Request) {
    origin := r.Header.Get("Origin")
    if allowed[origin] {
        w.Header().Set("Access-Control-Allow-Origin", origin)
        w.Header().Set("Access-Control-Allow-Credentials", "true")
    }
    json.NewEncoder(w).Encode(privateData)
}`,
      sourceLines: [2], sinkLines: [2, 3], fixLines: [1, 4, 5, 6]
    }
  }
};

/* Brute force variants */
LVC.variants.brute = {
  node: {
    vulnerable:
`// login.js — unlimited attempts
app.post('/login', (req, res) => {
  const user = users.find(u => u.name === req.body.user);
  if (user && bcrypt.compareSync(req.body.pass, user.hash)) {
    req.session.uid = user.id; res.send('Welcome');
  } else res.send('Invalid credentials');
});`,
    patched:
`// login.js — rate limit (express-rate-limit) + lockout
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5 });
app.post('/login', limiter, (req, res) => {
  const user = users.find(u => u.name === req.body.user);
  if (user && bcrypt.compareSync(req.body.pass, user.hash)) {
    req.session.uid = user.id; res.send('Welcome');
  } else res.status(401).send('Invalid credentials');
});`,
    sourceLines: [3], sinkLines: [3, 5], fixLines: [1, 2]
  },
  py: {
    vulnerable:
`# login.py — unlimited attempts
@app.route('/login', methods=['POST'])
def login():
    user = User.query.filter_by(name=request.form['user']).first()
    if user and check_password_hash(user.hash, request.form['pass']):
        session['uid'] = user.id
        return 'Welcome'
    return 'Invalid credentials'`,
    patched:
`# login.py — Flask-Limiter caps attempts
@app.route('/login', methods=['POST'])
@limiter.limit('5 per 15 minutes')
def login():
    user = User.query.filter_by(name=request.form['user']).first()
    if user and check_password_hash(user.hash, request.form['pass']):
        session['uid'] = user.id
        return 'Welcome'
    return 'Invalid credentials'`,
    sourceLines: [4], sinkLines: [4, 7], fixLines: [2]
  }
};
LVC.goVariants.brute = {
  go: {
    vulnerable:
`// login.go — unlimited attempts
func login(w http.ResponseWriter, r *http.Request) {
    u := findUser(r.FormValue("user"))
    if u != nil && bcrypt.CompareHashAndPassword([]byte(u.Hash), []byte(r.FormValue("pass"))) == nil {
        setSession(w, u.ID)
        fmt.Fprint(w, "Welcome")
    } else {
        fmt.Fprint(w, "Invalid credentials")
    }
}`,
    patched:
`// login.go — per-IP/account rate limit + lockout
func login(w http.ResponseWriter, r *http.Request) {
    if !allowAttempt(r.RemoteAddr, r.FormValue("user")) {
        http.Error(w, "Too many attempts", 429); return
    }
    u := findUser(r.FormValue("user"))
    if u != nil && bcrypt.CompareHashAndPassword([]byte(u.Hash), []byte(r.FormValue("pass"))) == nil {
        setSession(w, u.ID); fmt.Fprint(w, "Welcome")
    } else {
        recordFailure(r.RemoteAddr, r.FormValue("user"))
        fmt.Fprint(w, "Invalid credentials")
    }
}`,
    sourceLines: [3], sinkLines: [3, 7], fixLines: [2, 3, 9]
  }
};

/* Attach variants + language list to each channel */
LVC.channels.forEach(function (ch) {
  ch.alt = Object.assign({}, LVC.variants[ch.id] || {}, LVC.goVariants[ch.id] || {});
  ch.langs = [ch.language].concat(Object.keys(ch.alt));
});

/* Resolve the active code example for a channel + language key */
LVC.exampleFor = function (ch, lang) {
  var meta = LVC.LANG_META[lang] || LVC.LANG_META[ch.language] || { label: String(lang).toUpperCase(), grammar: lang };
  if (lang === ch.language) {
    return { vulnerable: ch.vulnerable, patched: ch.patched, sourceLines: ch.sourceLines, sinkLines: ch.sinkLines, fixLines: ch.fixLines, grammar: meta.grammar, label: meta.label };
  }
  var a = ch.alt[lang];
  if (!a) return LVC.exampleFor(ch, ch.language);
  return { vulnerable: a.vulnerable, patched: a.patched, sourceLines: a.sourceLines, sinkLines: a.sinkLines, fixLines: a.fixLines, grammar: meta.grammar, label: meta.label };
};
