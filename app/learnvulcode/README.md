# LearnVulCode

Website edukasi untuk mempelajari code vulnerabilities/exploit dengan UI terinspirasi **console home menu** (channel grid, zoom launch, page arrows). Menampilkan **35 kelas vulnerability** + **27 CVE real-world**, masing-masing dengan animasi cara kerja exploit dan cara fix-nya.

Fokus v1: **menampilkan cara kerja exploit dan contohnya** — bukan lab interaktif. Pengunjung menonton replay exploit, membaca kode vulnerable vs patched (multi-bahasa), dan melihat efek konkretnya. **Tidak ada vulnerable code yang benar-benar dijalankan** — semua snippet display-only, semua output simulasi client-side.

> Status: **v1 SELESAI & browser-tested** (boot, home paging + search, example multi-language, replay, anatomy, output, strip, CVE flowchart, settings, audio 60s, responsive/mobile, reduced-motion, deep-link — zero JS error). Backlog v2 di §7.

---

## 1. Scope v1

### 35 Kelas Vulnerability (urut popularitas)

| # | Channel | CWE | Severity* | Accent | Skenario Contoh |
|---|---------|-----|-----------|--------|-----------------|
| 1 | SQL Injection | CWE-89 | Critical | #3b82f6 | Form login / search user |
| 2 | XSS (reflected) | CWE-79 | High | #f97316 | Comment box + preview |
| 3 | IDOR | CWE-639 | High | #a855f7 | API profile `?id=1001→1002` |
| 4 | Command Injection | CWE-78 | Critical | #22c55e | Tool "ping" web app |
| 5 | Path Traversal | CWE-22 | High | #14b8a6 | File viewer `?file=` |
| 6 | CSRF | CWE-352 | High | #ec4899 | Transfer endpoint cookie-only |
| 7 | SSRF | CWE-918 | High | #06b6d4 | URL fetcher → cloud metadata |
| 8 | XXE | CWE-611 | High | #6366f1 | XML parser external entity |
| 9 | Insecure Deserialization | CWE-502 | Critical | #84cc16 | `unserialize()` cookie → RCE |
| 10 | Unrestricted File Upload | CWE-434 | Critical | #d946ef | Avatar upload → webshell |
| 11 | Mass Assignment | CWE-915 | High | #f59e0b | `fill()` binds `is_admin` |
| 12 | Race Condition | CWE-362 | High | #ef4444 | Parallel withdraw → double spend |
| 13 | HTTP Request Smuggling | CWE-444 | High | #0ea5e9 | CL.TE proxy (JavaScript) |
| 14 | Prototype Pollution | CWE-1321 | High | #eab308 | `__proto__` merge (JavaScript) |
| 15 | Open Redirect | CWE-601 | Medium | #f472b6 | `Location:` user URL |
| 16 | CORS Misconfiguration | CWE-942 | High | #c084fc | Reflected Origin + credentials |
| 17 | Brute Force / Credential Stuffing | CWE-307 | High | #fb7185 | Login unlimited attempts → wordlist |
| 18 | NoSQL Injection | CWE-943 | High | #fb923c | Mongo `$ne` operator → auth bypass |
| 19 | SSTI | CWE-1336 | Critical | #e879f9 | `{{7*7}}` template eval → RCE |
| 20 | LDAP Injection | CWE-90 | High | #22d3ee | filter metachar → always-true |
| 21 | LFI/RFI | CWE-98 | Critical | #f43f5e | `include(php://input)` → RCE |
| 22 | CRLF / Header Injection | CWE-113 | Medium | #a3e635 | `\r\n` → injected header |
| 23 | JWT / Session Flaws | CWE-347 | High | #fbbf24 | `alg=none` → forged token |
| 24 | Insecure Password Reset | CWE-640 | High | #db2777 | predictable token → takeover |
| 25 | Cryptographic Failures | CWE-327 | High | #94a3b8 | MD5 unsalted → crack |
| 26 | Type Juggling / Magic Hashes | CWE-697 | Medium | #65a30d | `0e… == 0e…` → bypass |
| 27 | Privilege Escalation | CWE-285 | High | #dc2626 | auth-only admin endpoint |
| 28 | Clickjacking | CWE-1021 | Medium | #60a5fa | transparent iframe overlay |
| 29 | Security Misconfiguration | CWE-16 | High | #d97706 | debug + `.env`/`.git` exposed |
| 30 | Business Logic Flaws | CWE-840 | High | #10b981 | negative qty/price |
| 31 | ReDoS | CWE-1333 | Medium | #e11d48 | `(a+)+` catastrophic backtrack |
| 32 | Hardcoded Secrets / Supply Chain | CWE-798 | High | #8b5cf6 | key in repo/history |
| 33 | OAuth / SSO Misconfig | CWE-287 | High | #0891b2 | open redirect_uri, no state |
| 34 | Web Cache Poisoning | CWE-444 | Medium | #0d9488 | unkeyed header → poisoned cache |
| 35 | Subdomain Takeover | CWE-1390 | Medium | #64748b | dangling CNAME claimed |

**Urutan = popularitas** (rank `pop`, 1 = paling umum/populer): SQLi, XSS, IDOR, Misconfig, CSRF, BruteForce, Crypto, SSRF, Traversal, CmdInj, Upload, XXE, Deser, MassAssign, Race, Clickjack, Redirect, CORS, JWT, SSTI, NoSQLi, Logic, PrivEsc, Reset, LFI, CRLF, LDAP, Juggling, ReDoS, Secrets, OAuth, Cache, Takeover, Smuggling, Proto. Sort di `channels-extra.js`.

\* Severity ilustratif untuk edukasi; nilai nyata tergantung konteks.

### 33 CVE Real-world (urut terbaru→terlama)

Group terpisah, dipilih lewat **group switcher** di home. Layout **fleksibel**: brief CVE → flowchart replay horizontal → panel "The Fix" (tidak wajib 2 editor). Sort `year desc` (tiebreak CVE id desc).

| id | CVE | Tahun | Produk | Mechanism |
|----|-----|-------|--------|-----------|
| wsus | CVE-2025-59287 | 2025 | WSUS | unsafe SOAP deserialization → SYSTEM RCE |
| toolshell | CVE-2025-53770 | 2025 | SharePoint | ToolShell ViewState deserialization + auth spoof → RCE |
| erlangssh | CVE-2025-32433 | 2025 | Erlang/OTP SSH | pre-auth channel message flaw → RCE |
| tomcat | CVE-2025-24813 | 2025 | Tomcat | partial PUT path equivalence → JSP webshell |
| ingress | CVE-2025-1974 | 2025 | ingress-nginx | IngressNightmare admission config injection → cluster RCE |
| ivanti | CVE-2025-0282 | 2025 | Ivanti Connect Secure | pre-auth stack overflow → RCE |
| php2shell | CVE-2024-4577 | 2024 | PHP CGI Windows | Best-Fit soft-hyphen → argument injection → RCE |
| xz | CVE-2024-3094 | 2024 | xz / liblzma | supply-chain backdoor → IFUNC hook → sshd RCE |
| activemq | CVE-2023-46604 | 2023 | ActiveMQ | OpenWire marshalling → remote Spring XML → RCE |
| teamcity | CVE-2023-42793 | 2023 | TeamCity | auth bypass → admin token → RCE |
| moveit | CVE-2023-34362 | 2023 | MOVEit Transfer | SQLi → webshell → exfil |
| spring4shell | CVE-2022-22965 | 2022 | Spring MVC | class-loader binding → AccessLogValve → webshell |
| springcloud | CVE-2022-22963 | 2022 | Spring Cloud Function | routing header SpEL → RCE |
| dirtypipe | CVE-2022-0847 | 2022 | Linux kernel | pipe CAN_MERGE → page-cache overwrite → root |
| log4shell | CVE-2021-44228 | 2021 | Log4j 2 | `${jndi:ldap://…}` → remote class → RCE |
| confluence | CVE-2021-26084 | 2021 | Confluence | OGNL injection → RCE |
| proxylogon | CVE-2021-26855 | 2021 | MS Exchange | SSRF → auth bypass → webshell |
| apache | CVE-2021-41773/42013 | 2021 | Apache httpd | `.%2e` traversal → file read / mod_cgi RCE |
| ghostcat | CVE-2020-1938 | 2020 | Tomcat AJP | include attributes → file read / JSP RCE |
| f5 | CVE-2020-5902 | 2020 | F5 BIG-IP TMUI | `..;/` traversal → fileRead/fileSave → RCE |
| zerologon | CVE-2020-1472 | 2020 | Netlogon | zero-credential AES-CFB8 flaw → DC takeover |
| citrix | CVE-2019-19781 | 2019 | Citrix ADC | `/vpn/../` traversal → template write → RCE |
| phpfpm | CVE-2019-11043 | 2019 | nginx+php-fpm | path_info newline underflow → PHP_VALUE → RCE |
| sudo | CVE-2019-14287 | 2019 | sudo | `-u#-1` uid wrap → root |
| bluekeep | CVE-2019-0708 | 2019 | RDP | MS_T120 use-after-free → pre-auth RCE |
| drupalgeddon2 | CVE-2018-7600 | 2018 | Drupal | render-array injection → RCE |
| node2shell | node-serialize (lib)* | 2017 | node-serialize npm | unserialize IIFE → child_process → RCE |
| struts2 | CVE-2017-5638 | 2017 | Struts 2 | Content-Type OGNL → RCE (Equifax) |
| eternalblue | CVE-2017-0144 | 2017 | SMBv1 | FEALIST overflow → kernel RCE / worm |
| dirtycow | CVE-2016-5195 | 2016 | Linux kernel | COW race → /proc/self/mem write → root |
| pwnkit | CVE-2021-4034 | 2022 | polkit pkexec | argc=0 env inject → GCONV_PATH → root |
| shellshock | CVE-2014-6271 | 2014 | GNU Bash | env function tail → command exec |
| heartbleed | CVE-2014-0160 | 2014 | OpenSSL | heartbeat length over-read → memory leak |

\* node2shell = library vuln tanpa CVE formal (cf. CVE-2021-21315); dilabel jujur di badge.

Batch: 1 = 6 (2014–2024), 2 = 21 (2016–2024), 3/recent = 6 (2025: ivanti, ingress, tomcat, erlangssh, toolshell, wsus).
**Catatan:** CVE 2026 tidak dapat diverifikasi dari environment ini (feed live CISA/NVD terblokir); batch terbaru terverifikasi = 2025. Daftar CVE 2026 dari sumber tepercaya bisa ditambahkan ke `cves-recent.js`.

### Dua View

1. **Home Menu** — channel grid ala console home menu, paging horizontal, search, group switcher.
2. **Example Page** — classic: dua mock code editor (vulnerable vs patched) + deskripsi + strip channel; CVE: brief + flowchart replay + fix.

### Di Luar Scope v1 (backlog §7)

Interactive lab, quiz mode, progress/stamp "CLEAR", inbox achievement, gamepad navigation, taint X-ray, step hotspots, HTTP request/response viewer, payload drawer, glossary tooltip, dark theme.

---

## 2. Tech Stack

**Native HTML/CSS/JS — tanpa framework, tanpa build step.**

| Kebutuhan | Pilihan | Alasan |
|-----------|---------|--------|
| Animasi transisi (launch zoom, slide, entrance) | **GSAP + Flip** (vendor lokal) | Sejak v3.13 semua plugin gratis. Transform-scale zoom proporsional ala console; smooth 60fps. |
| Hover scale + glow | CSS transition murni | Snappy, zero JS. |
| Banner scene / paging / search fade | CSS keyframes | Loop ringan, tetap jalan di OS reduce-motion. |
| Syntax highlighting | **Prism.js** (bundle vendor: php, javascript, python, go, sql, bash, markup) | Kecil, native-friendly. |
| SFX + BGM | **Web Audio API (synthesis)** | Semua suara original real-time; zero asset audio. |
| Icon / banner / cursor | **SVG hand-crafted** | Flat & clean, animatable, crisp. |
| Font | **Nunito** self-hosted (woff2 di `vendor/fonts`) | Rounded, offline-safe. |
| Persist settings | localStorage | music, sfx, cursor, motion, volume. |
| Deep link | Hash routing manual `#/channel/<id>` | Tanpa router; kompatibel GH Pages. |

### Constraint Penting

- **Tidak ada AI image generation** → semua visual SVG/procedural.
- **Tidak ada backend vulnerable.** Semua output exploit = mock client-side; kode vulnerable display-only, tidak pernah dieksekusi server. Situs static-hostable & aman.
- **Copyright**: tidak rip audio/visual pihak ketiga; semua original "sound-alike"/terinspirasi style. Branding netral (tanpa menyebut merek konsol).
- **Autoplay policy**: AudioContext di-resume pada boot dismiss (user gesture).

---

## 3. Arsitektur

### Single-Page, Dua View

Satu dokumen HTML, dua view container (`#home-view`, `#example-view`). Transisi launch = clone tile di-zoom (transform-scale) lalu swap view; bukan navigasi halaman. Hash routing untuk deep-link.

### Struktur File (final)

```
learnvulcode/
├── index.html            # dua view, boot notice, settings, fx-layer, pager, search
├── .nojekyll
├── README.md
├── css/
│   ├── fonts.css         # @font-face Nunito (vendor woff2)
│   ├── tokens.css        # design tokens
│   ├── base.css          # reset, chrome, boot, settings, cursor, bg-grid
│   ├── home.css          # grid/tile CRT, scenes, pager, search, group switch
│   └── example.css       # editor, diff, strip, replay, anatomy, output, CVE layout
├── js/
│   ├── icons.js          # SVG icon library
│   ├── audio.js          # Web Audio synth (SFX + BGM 60s), toggle, unlock
│   ├── home.js           # grid + paging + search + scenes + keyboard
│   ├── example.js        # editor render, multi-lang, diff, strip, slide
│   ├── replay.js         # replay engine (classic kinds + CVE declarative)
│   ├── cve.js            # CVE brief / flowchart / fix renderer
│   ├── main.js           # boot, view switch, launch zoom, settings, routing, group
│   └── data/
│       ├── channels.js   # 17 kelas awal (kode PHP/JS, payload, anatomy, output, replay)
│       ├── channels-extra.js # 18 kelas tambahan + popularity rank + sort
│       ├── variants.js   # varian Node.js + Python + Go + LVC.exampleFor
│       ├── cves.js       # CVE batch 1 (6)
│       ├── cves-extra.js # CVE batch 2 (21) + sort newest-first
│       └── cves-recent.js # CVE batch 3 (6, 2025) + re-sort
├── assets/cursor.svg     # hand pointer dengan telunjuk
└── vendor/               # gsap.min.js, Flip.min.js, prism.bundle.js, prism-tomorrow.min.css, fonts/
```

### Prinsip Data-Driven

`channels.js` / `cves.js` = single source of truth. Menambah channel = tambah entri data (kode, payload, output, step replay, warna, icon, scene), bukan nulis halaman baru. Replay di-generate dari step data.

### Prinsip Animasi

- Hanya `transform` + `opacity` (GPU/compositor-friendly); hindari animasi layout & `background-position`.
- `will-change` seperlunya, dilepas setelah selesai (`clearProps`).
- Transisi besar di-gate toggle **Animations** in-app (default ON), bukan OS reduce-motion (§11).

---

## 4. Fitur v1 (Detail)

### 4.1 Boot / Welcome Notice

- Kartu terang ramah: shield hijau + heading **"Safe to explore"** + pesan bahwa **tidak ada vulnerable code yang dijalankan** (snippet display-only, output simulasi client-side, tidak ada eksekusi server, tidak membahayakan device).
- Tombol **"Start exploring"** (Enter/klik); sekaligus gesture unlock AudioContext.
- **Selalu muncul tiap akses**; bisa di-replay dari settings.

### 4.2 Home Menu

- **Title + deskripsi di ATAS** (`.home-intro`), lalu group switcher, lalu pager grid.
- **Group switcher**: "Vulnerability Classes" (16) ↔ "Real-world CVEs" (27).
- **Paging horizontal ala console** (bukan scroll vertikal): **12 tile/halaman (4×3)** desktop, **6/halaman (2×3)** mobile; **arrow biru kiri/kanan** + dots; flip slide horizontal (GSAP). Keyboard left/right di tepi halaman ikut flip. `home.prepareTile(id)` bawa halaman berisi id ke view sebelum launch. Search & group switch reset ke halaman 0.
- **Search** (bottom-right, ukuran sama dengan settings 62×62): toggle memunculkan input di kirinya dengan **fade-in kanan→kiri** (keyframe, tetap jalan di OS reduce). Typing memfilter **lintas grup** (substring case-insensitive: name/id/cve/cwe/product/tagline/description); grid di-replace sesuai match; empty-state "No matches"; Esc/tutup reset.
- **Tile CRT cembung**: `border-radius: 16px/20px` + overlay kaca `.tile::before` (highlight atas + vignette tepi + inset shadow).
- **Tile CVE**: meta **tahun · CVSS** di bawah nama; badge severity.
- **Mobile tile**: aspect 1/1, nama clamp 2 baris, badge jadi overlay pojok banner, scene scale 0.62 → animasi banner tetap kelihatan.
- **Animated banner unik per tile** (scene SVG/CSS loop): SQLi leak rows + typing payload; XSS alert pop; IDOR card flip + unlock; CmdInj terminal inject; Traversal `../` climb; CSRF forged transfer; SSRF metadata fetch; XXE entity resolve; Deser unserialize→RCE; Upload webshell; MassAssign is_admin flip; Race double-spend; Smuggling CL/TE; Proto taint; Redirect app→evil; CORS reflected ACAO; Brute Force wordlist scroll + lock shake + "cracked". 18 kelas baru pakai **motif 3-tahap** (`.cv-src→.cv-mid→.cv-out`, bahasa visual sama dengan tile CVE); teks motif di-escape supaya tidak menjadi elemen HTML asli (mis. `<iframe>` pada motif Clickjacking). CVE: motif 3 tahap juga.
- **Hover**: scale + glow accent + SFX blip. **Klik tile** → zoom launch → Example.
- **Settings** (gear kiri bawah): Music, SFX, Hand Cursor, **Animations (default ON)**, volume, replay boot. Persist localStorage.
- **Hand cursor** SVG (telunjuk jelas, hotspot 14,2): opsional default OFF.
- **Keyboard nav**: arrow fokus, Enter select, Esc back; focus ring a11y.
- **Layout**: `.home-inner` `margin:auto` dalam `.home-main` overflow-auto → center saat muat, scroll-from-top saat overflow (tidak clip atas).
- **Bottom bar** padding-bottom 14px (+safe-area) supaya button tidak rapet tepi browser.

### 4.3 Example Page (classic)

- **Dua mock editor** side-by-side: VULNERABLE (merah) / PATCHED (hijau); Prism highlight; font 11.5px (11 mobile) + **soft-wrap** → tanpa scroll horizontal.
- **Multi-language tabs** (toolbar): **PHP / Node.js / Python / Go** untuk 12 kelas awal (`variants.js`, `LVC.exampleFor`); 18 kelas baru = PHP / Node / Python (Subdomain Takeover = BASH-only, karena DNS/config). XXE & Deser tanpa Go; Smuggling & Proto JS-only. Switch re-render kode + highlight + reset replay; label editor dinamis.
- **Diff toggle** (toolbar kanan-atas): highlight baris berubah, dim unchanged.
- **Description** + CWE + severity badge.
- **Attack Replay**: PLAY → highlight source → inject → break → leak (output bocor) → patch → safe (output aman); step dots + pause/next/prev/restart; bisa di-skip (konten statis tetap terbaca).
- **Payload anatomy**: segmen warna + label; hover/klik → callout.
- **Output preview** "same input, two outcomes": kiri bocor / kanan aman (mock client-side).
- **Channel strip dock** bawah: mini tile, scroll + arrow, aktif membesar + glow; klik → slide horizontal tanpa balik home.
- **Back** (Esc/tombol): reverse zoom ke home.
- Divider editor 20px; accent color konsisten per channel.
- *(Section "PATCH IT"/patch morph dihapus sesuai permintaan; fix dibaca di editor kanan + replay step patch.)*

### 4.4 Grup CVE (layout fleksibel)

- **Brief** (product/affected/year/CVSS/refs) **tepat di bawah deskripsi**, sebelum replay bar.
- **Flowchart horizontal kiri→kanan** (`.cve-stage` flex row, `.cnode` flex:1 mengisi lebar, `.clink` "→"); replay declarative `{upto:n}` reveal node + pulse node aktif; `{fix:true}` highlight/scroll ke fix. Mobile horizontal-scroll.
- **Fix panel selalu terlihat** (Prism highlight + summary); tidak gating di replay.
- `example-view.cve-mode` sembunyikan blok classic, tampilkan brief/stage/fix; display stage dikontrol hanya oleh `.cve-mode` (tidak bocor ke classic).
- Replay bar + callout + strip dipakai bersama classic.

### 4.5 Audio (Web Audio Synthesis)

- **SFX** original: hover blip, launch whoosh, back pop, empty thud, replay tick/alarm/chime.
- **BGM ~60s berstruktur** (28 bar @112 BPM swung): **intro(4) → verse(8) → chorus(8) → outro(8)** lalu loop. Vibe lounge/bossa "shop muzak" cheerful (original). Instrumen: epiano comping, bass, shaker, rim/clave, lead; progresi I–vi–ii–V.
- **Default SFX ON, BGM ON** (mulai setelah boot dismiss). Toggle + volume persist.

### 4.6 Polish Wajib

- **Responsive**: home 2 kolom + paging 6; editor → tab VULNERABLE/PATCHED; strip swipe; CVE flowchart horizontal-scroll.
- **Reduced motion**: toggle Animations in-app gate transisi besar; OS reduce hanya netralin transition-duration; loop dekoratif tetap jalan.
- **A11y**: focus ring, keyboard nav, aria-label, kontras, audio hanya setelah gesture.
- **Performance**: transform/opacity only, SVG inline, vendor kecil, no heavy assets.
- **Disclaimer edukasi** ramah di boot + footer.

---

## 5. Design System (console-inspired)

- **Background**: abu-abu terang + pola grid halus yang **drift diagonal kanan-atas** (compositor-only).
- **Tile**: putih, border cembung CRT (16px/20px + glass overlay), shadow lembut; hover scale + glow accent.
- **Bottom bar**: gear kiri (settings), hint tengah, search kanan; padding-bottom 14px.
- **Typography**: Nunito (self-hosted), rounded.
- **Accent per channel** (lihat tabel §1) konsisten di glow/strip/badge/replay.
- **Editor**: dark theme (kontras chrome light/playful).
- **Cursor**: hand pointer SVG telunjuk jelas, hotspot (14,2), opsional.
- **Motion language**: pop (hover), zoom (launch), slide (pindah channel/page), reveal (replay). Snappy, tidak berlebihan.

---

## 6. Status Implementasi (SELESAI)

- [x] Setup struktur + vendor lokal (GSAP/Flip/Prism/Nunito) + `.nojekyll`
- [x] Boot welcome notice (always-on, unlock audio)
- [x] Home: grid + paging horizontal + arrow/dots + search lintas grup + group switcher + tile CRT + mobile tile
- [x] Scene animasi unik 35 kelas + 33 CVE
- [x] Launch zoom proporsional + back reverse zoom
- [x] Example classic: editor multi-language (PHP/Node/Python/Go), diff, replay, anatomy, output, strip, back
- [x] Grup CVE: brief + flowchart horizontal + fix, sort newest-first
- [x] Audio: SFX + BGM 60s (intro/verse/chorus/outro), default ON, toggle persist
- [x] Settings overlay (music/sfx/cursor/animations/volume/replay boot)
- [x] Keyboard nav + focus ring + a11y dasar
- [x] Responsive/mobile + reduced-motion (toggle in-app)
- [x] Deep-link hash + cross-group sync
- [x] QA browser: zero JS error di seluruh alur

*(Fitur yang pernah ada lalu dihapus sesuai permintaan: disc-slot random, envelope inbox placeholder, section "PATCH IT"/patch morph, boot first-visit-skip.)*

---

## 7. Improvement Backlog (v2+)

| Prioritas | Fitur | Catatan |
|-----------|-------|---------|
| 1 | **Interactive exploit lab** | Simulasi client-side: input payload → efek live. Killer feature. |
| 2 | **Progress + stamp "CLEAR"** | localStorage, stamp di tile, overlay progress. |
| 3 | **Quiz/challenge mode** | Pilihan ganda + SFX benar/salah; stamp kalau lulus. |
| 4 | **Taint flow X-ray** | Toggle source→sink glow trace. |
| 5 | **Step hotspots gutter** | Nomor baris klik → highlight + callout, sync replay. |
| 6 | **HTTP request/response viewer** | Panel ala devtools. |
| 7 | **Payload drawer / cheat sheet** | Kumpulan payload, copy/inject ke lab. |
| 8 | **Inbox achievement** | Surat achievement tiap clear channel. |
| 9 | **Gamepad API navigation** | D-pad + A/B native. |
| 10 | **Glossary tooltip** | Hover istilah → tooltip. |
| 11 | ~~Multi-language tabs~~ **DONE** | PHP/Node/Python/Go (`variants.js`). |
| 12 | ~~Channel tambahan~~ **DONE** | 16 kelas + 27 CVE. |
| 13 | **Dark theme toggle** | Light vs dark console. |
| 14 | ~~Page flip multi-page~~ **DONE** | Paging horizontal + arrow/dots. |

---

## 8. Keputusan (DIKUNCI)

### Stack & Scope
- Native HTML/CSS/JS, no framework/build; animasi GSAP + Flip.
- 35 kelas (urut popularitas) + 33 CVE (urut terbaru, sampai 2025); fokus menampilkan cara kerja + contoh, bukan gamifikasi.
- Bahasa contoh: PHP primary + tab Node/Python/Go; Smuggling & Proto JS-only; XXE/Deser tanpa Go.
- Bahasa UI: **English**. Nama project: **LearnVulCode**.

### Hosting & Deployment
- **GitHub Pages** static-only; relative path; hash routing; `.nojekyll`; vendor lokal (offline-safe).
- Tidak ada backend; output mock client-side; kode vulnerable display-only.

### Audio & UX Defaults
- SFX ON, BGM ON (mulai setelah boot dismiss); unlock di boot click.
- Boot **selalu muncul** tiap akses.
- Hand cursor default OFF; Animations default ON (gate transisi besar).
- Settings persist: music, sfx, cursor, motion, volume.

### Konten per Channel
- XSS reflected sebagai contoh utama; 1 payload canonical per channel; snippet minimal fokus; output mock "same input, two outcomes".

### Aset & Legal
- Visual SVG hand-crafted; audio Web Audio original; tidak rip aset pihak ketiga; branding netral.
- Disclaimer edukasi ramah (boot + footer).

### Catatan Diskusi
- Deferred ke v2: lab, stamp/progress, quiz, inbox, gamepad, taint, hotspots, http viewer, payload drawer, glossary, dark theme.
- Dihapus sesuai permintaan: disc random, envelope, PATCH IT/patch morph, boot first-visit-skip.
-Referensi pola belajar: DVWA, OWASP Juice Shop, WebGoat, PortSwigger Web Security Academy; kurikulum OWASP Top 10 + CWE Top 25.
- Struktur belajar per channel: teori → kode vulnerable → exploit (replay) → fix.

---

## 9. Referensi

- OWASP Top 10 & CWE Top 25 (kurikulum)
- GSAP + Flip docs (transisi)
- Web Audio API (synthesis)
- Prism.js (highlighting)
- PortSwigger Web Security Academy (model lab edukatif)
- Console home menu (referensi visual/UX — original interpretation, bukan rip)

---

## 10. Menjalankan & Deploy

### Lokal (butuh static server)
```bash
cd learnvulcode
python3 -m http.server 8123
# buka http://127.0.0.1:8123
```
Library & font vendor lokal → tidak perlu internet saat runtime.

### GitHub Pages
1. Push repo `learnvulcode` ke GitHub.
2. Settings → Pages → Source: Deploy from a branch → `main` + `/ (root)`.
3. Live di `https://<username>.github.io/learnvulcode/`.
4. `.nojekyll` + relative path + hash routing → refresh tidak 404.
5. Tidak butuh backend/DB.

### Catatan QA (diverifikasi di browser)
- Boot selalu muncul; dismiss → home + BGM mulai; zero error.
- Launch zoom proporsional + back reverse; entrance stagger quint.
- Paging horizontal (12/6 per halaman) + arrow/dots; search lintas grup + fade-in; group switch sync.
- Replay classic 6 step (output leak/safe benar); CVE flowchart reveal + fix; tidak bocor antar mode.
- Multi-language switch re-render + highlight benar; diff toggle; strip slide; anatomy callout.
- Mobile: tile CRT + scene kelihatan, paging 6, editor tab, flowchart scroll; bottom bar tidak rapet tepi.
- Deep-link `#/channel/<id>` (classes & CVE) langsung buka channel yang benar.
- Reduced-motion (toggle in-app) gate transisi besar; loop dekoratif tetap jalan.

---

## 11. Motion System

**Easing utama: ease-out-quint** = GSAP `power4.out` (CSS `cubic-bezier(0.22,1,0.36,1)`).

| Animasi | Detail |
|---------|--------|
| Entrance home | Tile fade + naik (`y:46→0`) stagger 0.07, `power4.out` 0.62s; `clearProps` setelah; `.entering` disable CSS transition selama stagger. |
| Launch home→example | Clone tile transform-scale `1→cover` (uniform, center viewport) `power2.in` 0.5s → hold 0.1s → example fade + content stagger-in (`power4.out`). |
| Back example→home | Reverse zoom cover→1 `power2.inOut` 0.45s + home fade. |
| Switch channel / page | Horizontal slide `x:±56..70`, `power4.in`→`power4.out` + `clearProps`. |
| Hover tile | CSS scale 1.075 + glow, ease-pop (back) 220ms (snappy, beda dari quint halaman). |
| Background grid drift | Layer `.bg-grid` oversize, `translate3d(0→44px,-44px)` 9s linear infinite (seamless), compositor-only; stop via `body.no-motion`. |
| Search fade-in | Keyframe `search-in` kanan→kiri (tetap jalan di OS reduce). |
| Reduced motion | Transisi besar di-gate toggle **Animations** in-app (default ON), bukan OS reduce; OS reduce hanya netralin transition-duration; loop dekoratif tetap jalan. |

**Guard**: klik tile saat entrance masih jalan → stagger di-settle sebelum clone diukur, supaya zoom mulai dari tile diam.
