/* LearnVulCode — additional real-world CVEs (batch 2). Pushed into LVC.cves, then
 * the whole CVE list is sorted newest-first. All effects SIMULATED client-side.
 */
window.LVC = window.LVC || {};

LVC.cves.push(
  {
    id: 'spring4shell', isCve: true, cve: 'CVE-2022-22965', name: 'Spring4Shell', short: 'Spring4Shell',
    year: 2022, cvss: 9.8, severity: 'CRITICAL', accent: '#34d399', icon: 'layers',
    tagline: 'Bind the class loader, write a webshell.',
    product: 'Spring Framework / Spring MVC (JDK 9+, WAR on Tomcat)', affected: 'Spring 5.3.0–5.3.17, 5.2.0–5.2.19',
    description: 'Spring data binding lets request parameters walk the object graph. On JDK 9+ an attacker reaches the Tomcat class loader and reconfigures the AccessLogValve to write a JSP webshell into the webroot.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2022-22965'],
    chain: [
      { t: 'POST params class.module.classLoader.resources.context.parent.pipeline.first.*', k: 'in' },
      { t: 'Spring binding walks to Tomcat AccessLogValve', k: 'step' },
      { t: 'Valve pattern/prefix/suffix set to JSP webshell', k: 'step' },
      { t: 'Logged request writes shell.jsp into webroot', k: 'step' },
      { t: 'Request shell.jsp → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker posts parameters targeting the class.module.classLoader… path.', upto: 1 },
      { text: 'Spring’s data binding traverses the object graph down to Tomcat’s AccessLogValve.', upto: 2 },
      { text: 'Valve pattern / prefix / suffix are set to emit JSP code.', upto: 3 },
      { text: 'A logged request writes the webshell file into the webroot.', upto: 4 },
      { text: 'Requesting the written JSP executes attacker code.', upto: 5 },
      { text: 'Fix: upgrade Spring; block binding to class.* / *.class.* fields.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade / disallow class binding', language: 'bash', body: '# Upgrade Spring Framework >= 5.3.18 / >= 5.2.20.\n# Interim: disallow binding to class-loader paths:\n#   binder.setDisallowedFields("class.*", "*.class.*", "*.Class.*");\n# JDK 8 + non-Tomcat deployments were not exploitable.', summary: 'Upgrade Spring; the fix blocks data-binding into the class loader.' }
  },
  {
    id: 'springcloud', isCve: true, cve: 'CVE-2022-22963', name: 'Spring Cloud Function SpEL', short: 'SpringCloud',
    year: 2022, cvss: 9.8, severity: 'CRITICAL', accent: '#2dd4bf', icon: 'code',
    tagline: 'A routing header that is really SpEL.',
    product: 'Spring Cloud Function', affected: '3.1.6, 3.2.2 and older',
    description: 'The HTTP routing header spring.cloud.function.routing-expression is evaluated as a SpEL expression, so a crafted header executes arbitrary code.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2022-22963'],
    chain: [
      { t: 'POST /functionRouter  header spring.cloud.function.routing-expression: T(java.lang.Runtime).getRuntime().exec(...)', k: 'in' },
      { t: 'Routing function parses header as SpEL', k: 'step' },
      { t: 'SpEL evaluated with full type access', k: 'step' },
      { t: 'Runtime.exec runs attacker command', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker sends a routing-expression header containing SpEL.', upto: 1 },
      { text: 'Spring Cloud Function treats the header value as a SpEL expression.', upto: 2 },
      { text: 'The expression is evaluated with unrestricted type access.', upto: 3 },
      { text: 'T(java.lang.Runtime).exec(...) runs the command → RCE.', upto: 4 },
      { text: 'Fix: upgrade; disable / validate the routing-expression header.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade / disable routing expression', language: 'bash', body: '# Upgrade Spring Cloud Function >= 3.1.7 / >= 3.2.3.\n# Interim: do not expose functionRouter, or strip the\n# spring.cloud.function.routing-expression header at the edge.', summary: 'Upgrade; the fix stops evaluating the routing header as SpEL.' }
  },
  {
    id: 'drupalgeddon2', isCve: true, cve: 'CVE-2018-7600', name: 'Drupalgeddon 2', short: 'Drupalgeddon2',
    year: 2018, cvss: 9.8, severity: 'CRITICAL', accent: '#60a5fa', icon: 'code',
    tagline: 'A render array that renders a shell.',
    product: 'Drupal', affected: '7.x < 7.58, 8.x < 8.3.9 / 8.4.6 / 8.5.1',
    description: 'Unfiltered form input reaches Drupal’s render API as a render array; attacker-controlled #post_render callbacks execute, giving unauthenticated RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2018-7600'],
    chain: [
      { t: 'POST form with mail[#post_render][]=exec & mail[#markup]=command', k: 'in' },
      { t: 'Drupal render API processes attacker render array', k: 'step' },
      { t: '#post_render callback invoked on markup', k: 'step' },
      { t: 'exec(command) runs → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker submits a form whose fields encode a render array.', upto: 1 },
      { text: 'Drupal’s render API processes the unfiltered render array.', upto: 2 },
      { text: 'The #post_render callback is invoked with attacker markup.', upto: 3 },
      { text: 'The callback (exec / passthru) runs the command → RCE.', upto: 4 },
      { text: 'Fix: upgrade Drupal; the patch sanitizes render arrays from input.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade Drupal', language: 'bash', body: '# Upgrade to Drupal 7.58 / 8.5.1 / 8.4.6 / 8.3.9 or later.\n# The fix strips render-array keys (#...) from user input\n# before they reach the render API.', summary: 'Upgrade; render-array keys from user input are no longer honored.' }
  },
  {
    id: 'confluence', isCve: true, cve: 'CVE-2021-26084', name: 'Confluence OGNL Injection', short: 'Confluence',
    year: 2021, cvss: 9.8, severity: 'CRITICAL', accent: '#818cf8', icon: 'code',
    tagline: 'OGNL in a page variable.',
    product: 'Atlassian Confluence Server / Data Center', affected: '< 6.13.23, 7.4.11, 7.11.6, 7.12.5, 7.13.0',
    description: 'Injected OGNL in Velocity-rendered page variables is evaluated server-side, allowing unauthenticated remote code execution.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2021-26084'],
    chain: [
      { t: 'POST /pages/doenterpagevariables.action  queryString=\\u0027+{OGNL}+\\u0027', k: 'in' },
      { t: 'Velocity template evaluates injected OGNL', k: 'step' },
      { t: 'OGNL reaches Runtime / ProcessBuilder', k: 'step' },
      { t: 'Command executes → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker injects OGNL into a page-variable parameter.', upto: 1 },
      { text: 'A Velocity template evaluates the injected expression.', upto: 2 },
      { text: 'OGNL reaches process-execution classes.', upto: 3 },
      { text: 'The command runs on the Confluence server.', upto: 4 },
      { text: 'Fix: upgrade Confluence; apply Atlassian’s OGNL sandbox / patch.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade Confluence', language: 'bash', body: '# Upgrade to a fixed version (6.13.23 / 7.4.11 / 7.11.6 / 7.12.5 / 7.13.0+).\n# Interim: apply Atlassian workaround blocking the\n# doenterpagevariables / createpage OGNL vectors.', summary: 'Upgrade; injected OGNL is no longer evaluated.' }
  },
  {
    id: 'ghostcat', isCve: true, cve: 'CVE-2020-1938', name: 'Ghostcat (Tomcat AJP)', short: 'Ghostcat',
    year: 2020, cvss: 9.8, severity: 'CRITICAL', accent: '#fb923c', icon: 'globe',
    tagline: 'AJP reads any file, includes any JSP.',
    product: 'Apache Tomcat AJP connector', affected: '9 < 9.0.31, 8 < 8.5.51, 7 < 7.0.100',
    description: 'The AJP connector trusts request attributes, letting an attacker set javax.servlet.include.* to read arbitrary files or include attacker-uploaded JSPs for RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2020-1938'],
    chain: [
      { t: 'AJP request to port 8009 with javax.servlet.include.request_uri / path_info', k: 'in' },
      { t: 'Tomcat honors include attributes from AJP', k: 'step' },
      { t: 'Arbitrary file read (web.xml, source) or JSP inclusion', k: 'step' },
      { t: 'With an uploaded file → JSP executes → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker speaks AJP directly to the exposed connector port.', upto: 1 },
      { text: 'Tomcat trusts servlet include attributes supplied over AJP.', upto: 2 },
      { text: 'Arbitrary files are read, or an uploaded file is included as JSP.', upto: 3 },
      { text: 'Included attacker JSP executes → RCE.', upto: 4 },
      { text: 'Fix: disable / bind AJP to localhost, set secret, upgrade Tomcat.', fix: true }
    ],
    fix: { title: 'The Fix — lock down AJP', language: 'bash', body: '# Upgrade Tomcat (9.0.31 / 8.5.51 / 7.0.100+).\n# If AJP unused: comment out the <Connector port="8009" .../>.\n# If needed: bind address="127.0.0.1" and set secretRequired + secret.', summary: 'Upgrade; AJP no longer accepts untrusted include attributes / is not exposed.' }
  },
  {
    id: 'activemq', isCve: true, cve: 'CVE-2023-46604', name: 'ActiveMQ OpenWire RCE', short: 'ActiveMQ',
    year: 2023, cvss: 10.0, severity: 'CRITICAL', accent: '#f472b6', icon: 'package',
    tagline: 'A marshalled class that loads remote XML.',
    product: 'Apache ActiveMQ (OpenWire)', affected: '< 5.15.16, 5.16.7, 5.17.6, 5.18.3',
    description: 'OpenWire ExceptionResponse marshalling lets an attacker supply a ClassInfo / classpath that makes the broker load a remote ClassPathXmlApplicationContext, executing Spring beans.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2023-46604'],
    chain: [
      { t: 'OpenWire ExceptionResponse with attacker ClassInfo / classpath URL', k: 'in' },
      { t: 'Broker instantiates ClassPathXmlApplicationContext', k: 'step' },
      { t: 'Remote Spring XML definition fetched', k: 'step' },
      { t: 'Bean init-method executes command → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker sends a crafted OpenWire ExceptionResponse message.', upto: 1 },
      { text: 'The broker builds a ClassPathXmlApplicationContext from attacker data.', upto: 2 },
      { text: 'A remote Spring XML bean definition is loaded.', upto: 3 },
      { text: 'The bean’s init-method runs the attacker command.', upto: 4 },
      { text: 'Fix: upgrade ActiveMQ; restrict OpenWire to trusted clients.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade ActiveMQ', language: 'bash', body: '# Upgrade to 5.15.16 / 5.16.7 / 5.17.6 / 5.18.3 or later.\n# Interim: firewall the OpenWire port (61616) to trusted\n# clients only; do not expose it to the internet.', summary: 'Upgrade; the marshalling path no longer loads attacker classpaths.' }
  },
  {
    id: 'teamcity', isCve: true, cve: 'CVE-2023-42793', name: 'TeamCity Auth Bypass', short: 'TeamCity',
    year: 2023, cvss: 9.8, severity: 'CRITICAL', accent: '#a3e635', icon: 'shield',
    tagline: 'An RPC endpoint that skips auth.',
    product: 'JetBrains TeamCity', affected: '< 2023.05.4',
    description: 'An authentication bypass on /RPC2 and certain REST paths lets an unauthenticated attacker create an admin token and then execute code via build configurations.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2023-42793'],
    chain: [
      { t: 'POST /app/rest/users/id:1/tokensRPC (or /RPC2) without auth', k: 'in' },
      { t: 'Auth check bypassed on the RPC path', k: 'step' },
      { t: 'Admin authentication token created', k: 'step' },
      { t: 'Admin API used to run build steps → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker hits an RPC / REST path that skips authentication.', upto: 1 },
      { text: 'The auth bypass lets the request act as an administrator.', upto: 2 },
      { text: 'An admin token is minted for persistence.', upto: 3 },
      { text: 'Admin privileges run arbitrary build steps → RCE.', upto: 4 },
      { text: 'Fix: upgrade TeamCity; restrict /RPC2 and REST admin paths.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade TeamCity', language: 'bash', body: '# Upgrade to TeamCity 2023.05.4 or later.\n# Interim: block /RPC2 and unauthenticated REST admin\n# endpoints at the reverse proxy; audit for rogue tokens.', summary: 'Upgrade; the RPC path now requires authentication.' }
  },
  {
    id: 'apache', isCve: true, cve: 'CVE-2021-41773 / 42013', name: 'Apache httpd Path Traversal', short: 'Apache',
    year: 2021, cvss: 9.8, severity: 'CRITICAL', accent: '#fbbf24', icon: 'folder',
    tagline: '.%2e climbs out of the docroot.',
    product: 'Apache httpd', affected: '2.4.49 (41773), 2.4.50 (42013)',
    description: 'A path-normalization flaw lets .%2e / %%32%65 sequences escape the document root; with mod_cgi enabled the traversal reaches cgi-bin and yields RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2021-41773'],
    chain: [
      { t: 'GET /cgi-bin/.%2e/%2e%2e/%2e%2e/%2e%2e/bin/sh', k: 'in' },
      { t: ' flawed normalization decodes .%2e after checks', k: 'step' },
      { t: 'Path escapes docroot into /bin', k: 'step' },
      { t: 'mod_cgi executes /bin/sh with POST body → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker requests a path with encoded .%2e dot-segments.', upto: 1 },
      { text: 'httpd normalizes in the wrong order, decoding after the access check.', upto: 2 },
      { text: 'The resolved path escapes the document root.', upto: 3 },
      { text: 'With mod_cgi, the traversed cgi-bin path executes a shell.', upto: 4 },
      { text: 'Fix: upgrade to 2.4.51; disable mod_cgi if unneeded.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade httpd', language: 'bash', body: '# Upgrade Apache httpd to >= 2.4.51.\n# Interim: disable mod_cgi / mod_cgid if not required,\n# and ensure <Directory /> Require all denied.', summary: 'Upgrade; normalization order fixed so encoded dots cannot escape.' }
  },
  {
    id: 'citrix', isCve: true, cve: 'CVE-2019-19781', name: 'Citrix ADC Traversal', short: 'Citrix',
    year: 2019, cvss: 9.8, severity: 'CRITICAL', accent: '#22d3ee', icon: 'globe',
    tagline: '/vpn/../ reaches the template engine.',
    product: 'Citrix ADC / Gateway', affected: '10.5, 11.1, 12.0, 12.1, 13.0',
    description: 'A path traversal in the VPN portal lets unauthenticated attackers reach Perl template scripts and write arbitrary files, leading to RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2019-19781'],
    chain: [
      { t: 'POST /vpn/../vpns/portal/scripts/newbm.pl', k: 'in' },
      { t: 'Traversal bypasses portal access control', k: 'step' },
      { t: 'Template / file-write endpoint reached', k: 'step' },
      { t: 'Attacker file written & executed → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker posts to a /vpn/../ traversal path.', upto: 1 },
      { text: 'The traversal bypasses the portal’s access control.', upto: 2 },
      { text: 'A Perl template / file-write script is reached.', upto: 3 },
      { text: 'Arbitrary files are written and executed → RCE.', upto: 4 },
      { text: 'Fix: apply Citrix patch / mitigation responder policy.', fix: true }
    ],
    fix: { title: 'The Fix — patch / mitigate Citrix', language: 'bash', body: '# Apply Citrix fixed builds (CTX267027).\n# Interim mitigation: responder policy blocking /vpn/../\n# and /vpns/portal/scripts paths; restrict management access.', summary: 'Patch; the traversal path is blocked / fixed.' }
  },
  {
    id: 'f5', isCve: true, cve: 'CVE-2020-5902', name: 'F5 BIG-IP TMUI Traversal', short: 'F5',
    year: 2020, cvss: 9.8, severity: 'CRITICAL', accent: '#f87171', icon: 'globe',
    tagline: '..;/ slips past TMUI auth.',
    product: 'F5 BIG-IP TMUI', affected: '11.x, 12.x, 13.x, 14.x, 15.x',
    description: 'The Traffic Management User Interface allows ..;/ traversal past authentication, exposing fileRead / fileSave / upload endpoints for arbitrary file read and RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2020-5902'],
    chain: [
      { t: 'GET /tmui/login.jsp/..;/tmui/locallb/workspace/fileRead.jsp?fileName=/etc/passwd', k: 'in' },
      { t: '..;/ traversal bypasses TMUI auth', k: 'step' },
      { t: 'fileRead / fileSave / upload endpoints reached', k: 'step' },
      { t: 'Arbitrary file read / write → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker appends /..;/ to a TMUI URL.', upto: 1 },
      { text: 'The traversal slips past the TMUI authentication check.', upto: 2 },
      { text: 'Workspace fileRead / fileSave / upload endpoints become reachable.', upto: 3 },
      { text: 'Files are read or written, leading to code execution.', upto: 4 },
      { text: 'Fix: patch BIG-IP; restrict TMUI to management network.', fix: true }
    ],
    fix: { title: 'The Fix — patch / restrict TMUI', language: 'bash', body: '# Apply F5 fixed releases (K52145254).\n# Interim: block /tmui/..;/ patterns at the edge and\n# restrict TMUI / self-IP management access to trusted nets.', summary: 'Patch; ..;/ traversal past TMUI auth is fixed / blocked.' }
  },
  {
    id: 'phpfpm', isCve: true, cve: 'CVE-2019-11043', name: 'PHP-FPM path_info Underflow', short: 'PHP-FPM',
    year: 2019, cvss: 9.8, severity: 'CRITICAL', accent: '#c084fc', icon: 'terminal',
    tagline: 'A newline in path_info corrupts FPM env.',
    product: 'nginx + php-fpm (fastcgi_split_path_info)', affected: 'PHP 7.1–7.3 with certain nginx configs',
    description: 'A newline in path_info causes an underflow in php-fpm’s env writing, letting an attacker set arbitrary PHP_VALUE (auto_prepend_file) and execute code.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2019-11043'],
    chain: [
      { t: 'GET /index.php/PHP%0AVALUE... (newline in path_info)', k: 'in' },
      { t: 'nginx splits path_info; fpm env length underflows', k: 'step' },
      { t: 'Attacker controls PHP_VALUE / auto_prepend_file', k: 'step' },
      { t: 'POST body executed as PHP → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker injects a newline into the path_info portion of the URL.', upto: 1 },
      { text: 'php-fpm’s environment buffer length underflows.', upto: 2 },
      { text: 'Arbitrary PHP_VALUE (auto_prepend_file=php://input) is set.', upto: 3 },
      { text: 'The request body is executed as PHP → RCE.', upto: 4 },
      { text: 'Fix: upgrade PHP; fix nginx fastcgi path_info config.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade / fix nginx config', language: 'bash', body: '# Upgrade PHP (7.1.33 / 7.2.24 / 7.3.11+).\n# nginx: avoid fastcgi_split_path_info with untrusted\n# path_info; use try_files $fastcgi_script_name =404;', summary: 'Upgrade PHP and harden the nginx fastcgi path_info handling.' }
  },
  {
    id: 'moveit', isCve: true, cve: 'CVE-2023-34362', name: 'MOVEit Transfer SQLi', short: 'MOVEit',
    year: 2023, cvss: 9.8, severity: 'CRITICAL', accent: '#4ade80', icon: 'database',
    tagline: 'SQLi that drops a webshell.',
    product: 'Progress MOVEit Transfer', affected: 'multiple versions before 2021.0.6 / 2022.0.4 / 2023.0.1',
    description: 'An unauthenticated SQL injection in MOVEit Transfer lets attackers write a webshell (human2.aspx) and exfiltrate data — the vector behind mass 2023 breaches.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2023-34362'],
    chain: [
      { t: 'Unauthenticated SQLi in MOVEit web endpoint', k: 'in' },
      { t: 'SQL writes human2.aspx webshell to disk', k: 'step' },
      { t: 'Attacker requests the webshell', k: 'step' },
      { t: 'RCE + bulk data exfiltration', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker exploits an unauthenticated SQL injection.', upto: 1 },
      { text: 'SQL is used to write a webshell file onto the server.', upto: 2 },
      { text: 'The attacker requests the dropped webshell.', upto: 3 },
      { text: 'Commands run and data is exfiltrated at scale.', upto: 4 },
      { text: 'Fix: patch MOVEit; parameterize queries; hunt for webshells.', fix: true }
    ],
    fix: { title: 'The Fix — patch / parameterize', language: 'bash', body: '# Apply Progress MOVEit fixed versions immediately.\n# Hunt for human2.aspx / unknown .aspx in webroot.\n# Rotate credentials & assess exfiltrated data.', summary: 'Patch; the SQLi is fixed and webshell artifacts must be removed.' }
  },
  {
    id: 'proxylogon', isCve: true, cve: 'CVE-2021-26855', name: 'ProxyLogon (Exchange SSRF)', short: 'ProxyLogon',
    year: 2021, cvss: 9.8, severity: 'CRITICAL', accent: '#38bdf8', icon: 'globe',
    tagline: 'SSRF that logs you in as the server.',
    product: 'Microsoft Exchange Server', affected: '2013, 2016, 2019',
    description: 'An SSRF via the X-BEResource cookie lets an unauthenticated attacker reach backend Exchange endpoints, leak identifiers, and write webshells (China Chopper) for RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2021-26855'],
    chain: [
      { t: 'GET /owa/auth/x.js  cookie X-BEResource=attacker-chosen backend', k: 'in' },
      { t: 'SSRF proxies request to internal Exchange backend', k: 'step' },
      { t: 'Autodiscover leaks legacyDN / SID (auth bypass)', k: 'step' },
      { t: '/ecp file write drops webshell → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker sets X-BEResource to point the proxy at an internal backend.', upto: 1 },
      { text: 'Exchange SSRF forwards the request as if from the server itself.', upto: 2 },
      { text: 'Autodiscover responses leak identifiers, bypassing authentication.', upto: 3 },
      { text: 'An /ecp endpoint writes a webshell → persistent RCE.', upto: 4 },
      { text: 'Fix: apply Exchange SU patch; hunt webshells; restrict /ecp.', fix: true }
    ],
    fix: { title: 'The Fix — patch Exchange', language: 'bash', body: '# Apply Microsoft Exchange Security Updates (Mar 2021+).\n# Hunt for webshells in /owa/auth, /ecp, inetpub.\n# Restrict /ecp and /owa to trusted networks; enable AMSI.', summary: 'Patch; the SSRF auth-bypass chain is closed.' }
  },
  {
    id: 'dirtycow', isCve: true, cve: 'CVE-2016-5195', name: 'Dirty COW', short: 'DirtyCOW',
    year: 2016, cvss: 7.8, severity: 'HIGH', accent: '#facc15', icon: 'clock',
    tagline: 'Race the copy-on-write, write read-only.',
    product: 'Linux kernel', affected: '2.6.22 – 4.8',
    description: 'A race in copy-on-write lets a local user write to read-only memory mappings (e.g. /etc/passwd or setuid binaries) via /proc/self/mem, gaining root.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2016-5195'],
    chain: [
      { t: 'mmap read-only file MAP_PRIVATE + madvise(MADV_DONTNEED) loop', k: 'in' },
      { t: 'Race between COW break and madvise discard', k: 'step' },
      { t: 'write() to /proc/self/mem lands in page cache', k: 'step' },
      { t: 'Read-only file (passwd / setuid) overwritten → root', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker maps a read-only file privately and loops madvise(DONTNEED).', upto: 1 },
      { text: 'A race opens a window between COW break and page discard.', upto: 2 },
      { text: 'Writes via /proc/self/mem hit the shared page cache in that window.', upto: 3 },
      { text: 'A read-only privileged file is modified → privilege escalation.', upto: 4 },
      { text: 'Fix: patch the kernel (COW race closed).', fix: true }
    ],
    fix: { title: 'The Fix — patch kernel', language: 'bash', body: '# Update the kernel to a distro build with the\n# copy-on-write race fix (4.8.3 / 4.4.26 / 3.16.38 era).\n# Reboot into the patched kernel.', summary: 'Kernel patch closes the COW race; read-only mappings stay read-only.' }
  },
  {
    id: 'dirtypipe', isCve: true, cve: 'CVE-2022-0847', name: 'Dirty Pipe', short: 'DirtyPipe',
    year: 2022, cvss: 7.8, severity: 'HIGH', accent: '#fb7185', icon: 'clock',
    tagline: 'Uninitialized pipe flags overwrite page cache.',
    product: 'Linux kernel', affected: '5.8 – 5.16.10 / 5.15.24 / 5.10.101',
    description: 'Uninitialized pipe buffer flags (PIPE_BUF_FLAG_CAN_MERGE) let a local user splice a read-only file into a pipe and then write into the page cache, overwriting read-only files for root.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2022-0847'],
    chain: [
      { t: 'Fill pipe to set CAN_MERGE flag, then drain (flag persists)', k: 'in' },
      { t: 'splice() read-only file page into the pipe', k: 'step' },
      { t: 'write() to pipe merges into the file page cache', k: 'step' },
      { t: 'Read-only file overwritten → root', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker primes pipe buffers so CAN_MERGE stays set after draining.', upto: 1 },
      { text: 'splice() places a read-only file’s page into the pipe.', upto: 2 },
      { text: 'Writing to the pipe merges into that page cache page.', upto: 3 },
      { text: 'The read-only file is overwritten → privilege escalation.', upto: 4 },
      { text: 'Fix: patch kernel (initialize pipe buffer flags).', fix: true }
    ],
    fix: { title: 'The Fix — patch kernel', language: 'bash', body: '# Update kernel to >= 5.16.11 / 5.15.25 / 5.10.102.\n# The fix initializes pipe_buffer flags on allocation.', summary: 'Kernel patch initializes pipe flags; page-cache overwrite closed.' }
  },
  {
    id: 'pwnkit', isCve: true, cve: 'CVE-2021-4034', name: 'PwnKit (pkexec)', short: 'PwnKit',
    year: 2022, cvss: 7.8, severity: 'HIGH', accent: '#a78bfa', icon: 'shield',
    tagline: 'argc=0 reads argv from the environment.',
    product: 'polkit pkexec (setuid)', affected: 'all pkexec versions since 2009',
    description: 'With argc=0, pkexec reads argv[1] out of bounds into envp[0]; an attacker-controlled environment injects GCONV_PATH so pkexec loads a malicious gconv module as root.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2021-4034'],
    chain: [
      { t: 'execve(pkexec, argv=[], envp=[GCONV_PATH=..., ...])  argc=0', k: 'in' },
      { t: 'pkexec reads argv[1] out-of-bounds = envp[0]', k: 'step' },
      { t: 'GCONV_PATH + CHARSET trigger gconv module load', k: 'step' },
      { t: 'Attacker gconv .so runs as root', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker execs pkexec with an empty argument vector.', upto: 1 },
      { text: 'pkexec’s argv[1] read falls into the environment (envp[0]).', upto: 2 },
      { text: 'Injected GCONV_PATH / CHARSET force a gconv module load.', upto: 3 },
      { text: 'The attacker’s shared object executes with root privileges.', upto: 4 },
      { text: 'Fix: patch polkit; or remove setuid bit from pkexec.', fix: true }
    ],
    fix: { title: 'The Fix — patch polkit / drop setuid', language: 'bash', body: '# Update polkit to a fixed build.\n# Interim: chmod 0755 /usr/bin/pkexec  (remove setuid)\n# if pkexec is not required.', summary: 'Patch; pkexec validates argc before touching argv/env.' }
  },
  {
    id: 'sudo', isCve: true, cve: 'CVE-2019-14287', name: 'sudo -u#-1 Bypass', short: 'sudo#-1',
    year: 2019, cvss: 7.8, severity: 'HIGH', accent: '#94a3b8', icon: 'shield',
    tagline: '-1 parses as uid 0.',
    product: 'sudo', affected: '< 1.8.28',
    description: 'When sudoers allows running as any user except root, sudo -u#-1 parses the uid as -1 which wraps to 0 (root), bypassing the restriction.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2019-14287'],
    chain: [
      { t: 'sudoers: user ALL=(ALL,!root) /usr/bin/cmd', k: 'in' },
      { t: 'sudo -u#-1 cmd  (uid parsed as -1)', k: 'step' },
      { t: '-1 wraps to uid 0 (root) in setuid', k: 'step' },
      { t: 'Command runs as root despite !root rule', k: 'bad' }
    ],
    replay: [
      { text: 'A sudoers rule permits any target user except root.', upto: 1 },
      { text: 'The attacker runs sudo -u#-1 to request uid -1.', upto: 2 },
      { text: 'The uid -1 is passed to setuid and wraps to 0 (root).', upto: 3 },
      { text: 'The command executes as root, bypassing the !root restriction.', upto: 4 },
      { text: 'Fix: upgrade sudo to >= 1.8.28.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade sudo', language: 'bash', body: '# Upgrade sudo to >= 1.8.28.\n# The fix rejects / correctly handles uid -1 and\n# enforces the !root restriction.', summary: 'Upgrade; uid -1 no longer bypasses the runas restriction.' }
  },
  {
    id: 'zerologon', isCve: true, cve: 'CVE-2020-1472', name: 'Zerologon', short: 'Zerologon',
    year: 2020, cvss: 10.0, severity: 'CRITICAL', accent: '#f43f5e', icon: 'shield',
    tagline: 'All-zero credential authenticates as the DC.',
    product: 'Netlogon (MS-NRPC)', affected: 'Windows Server 2008 – 2019',
    description: 'A flaw in Netlogon’s AES-CFB8 authentication (IV=0) lets an attacker authenticate as the domain controller with an all-zero credential, then reset its machine password and DCSync the domain.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2020-1472'],
    chain: [
      { t: 'NetrServerAuthenticate3 with all-zero client credential / IV=0', k: 'in' },
      { t: 'AES-CFB8 flaw makes zero credential validate', k: 'step' },
      { t: 'NetrServerPasswordSet2 sets DC machine password empty', k: 'step' },
      { t: 'DCSync / domain takeover', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker calls Netlogon authenticate with an all-zero credential.', upto: 1 },
      { text: 'The AES-CFB8 IV=0 flaw makes the zero credential validate.', upto: 2 },
      { text: 'The DC machine account password is reset to empty.', upto: 3 },
      { text: 'The attacker authenticates as the DC and DCSyncs the domain.', upto: 4 },
      { text: 'Fix: apply Aug 2020+ patch; enforce secure RPC / seal.', fix: true }
    ],
    fix: { title: 'The Fix — patch / enforce secure RPC', language: 'bash', body: '# Apply Microsoft Aug 2020+ Netlogon updates (enforcement\n# phase Feb 2021). Enable "Domain controller: LDAP server\n# channel binding" and require seal/sign for Netlogon.', summary: 'Patch; zero-credential Netlogon auth is rejected.' }
  },
  {
    id: 'eternalblue', isCve: true, cve: 'CVE-2017-0144', name: 'EternalBlue (MS17-010)', short: 'EternalBlue',
    year: 2017, cvss: 8.1, severity: 'HIGH', accent: '#60a5fa', icon: 'globe',
    tagline: 'SMBv1 overflow that wormed the world.',
    product: 'Microsoft SMBv1', affected: 'Windows Vista – Server 2016',
    description: 'A buffer overflow in SMBv1 transaction handling (SrvOs2FeaListSizeToNt) allows remote kernel code execution; leaked as EternalBlue and used by WannaCry / NotPetya.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2017-0144'],
    chain: [
      { t: 'SMBv1 Trans2 / FEALIST request with crafted sizes', k: 'in' },
      { t: 'SrvOs2FeaListSizeToNt miscalculates → pool overflow', k: 'step' },
      { t: 'Kernel pool corruption → controlled write', k: 'step' },
      { t: 'Shellcode / DoublePulsar implant → RCE & worm', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker sends a crafted SMBv1 transaction (FEALIST) request.', upto: 1 },
      { text: 'A size miscalculation overflows the kernel pool.', upto: 2 },
      { text: 'Pool corruption yields a controlled kernel write.', upto: 3 },
      { text: 'Shellcode / DoublePulsar executes → RCE and self-propagation.', upto: 4 },
      { text: 'Fix: apply MS17-010; disable SMBv1.', fix: true }
    ],
    fix: { title: 'The Fix — patch / disable SMBv1', language: 'bash', body: '# Apply MS17-010 security update.\n# Disable SMBv1 entirely:\n#   Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol\n# Block TCP 445 at the perimeter.', summary: 'Patch and remove SMBv1; the overflow vector disappears.' }
  },
  {
    id: 'bluekeep', isCve: true, cve: 'CVE-2019-0708', name: 'BlueKeep (RDP UAF)', short: 'BlueKeep',
    year: 2019, cvss: 9.8, severity: 'CRITICAL', accent: '#2dd4bf', icon: 'globe',
    tagline: 'Pre-auth use-after-free in RDP.',
    product: 'Remote Desktop Services (termdd.sys)', affected: 'XP, 2003, Vista, 2008, 7, 2008 R2',
    description: 'A use-after-free in the RDP MS_T120 virtual channel allows pre-authentication remote kernel code execution — wormable, like EternalBlue for RDP.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2019-0708'],
    chain: [
      { t: 'RDP connect + bind static channel MS_T120', k: 'in' },
      { t: 'Channel freed while still referenced (UAF)', k: 'step' },
      { t: 'Attacker sprays / controls freed object', k: 'step' },
      { t: 'Controlled call → pre-auth kernel RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker connects over RDP and binds the MS_T120 channel.', upto: 1 },
      { text: 'A use-after-free leaves a dangling channel reference.', upto: 2 },
      { text: 'Heap spraying places attacker data in the freed object.', upto: 3 },
      { text: 'A controlled indirect call executes kernel code pre-auth.', upto: 4 },
      { text: 'Fix: patch; enable NLA; block / restrict RDP.', fix: true }
    ],
    fix: { title: 'The Fix — patch / NLA / restrict RDP', language: 'bash', body: '# Apply Microsoft May 2019 RDP updates (incl. XP/2003).\n# Enable Network Level Authentication (NLA).\n# Block TCP 3389 at the perimeter; use VPN / RD Gateway.', summary: 'Patch; NLA and network restriction remove pre-auth exposure.' }
  },
  {
    id: 'xz', isCve: true, cve: 'CVE-2024-3094', name: 'XZ Utils Backdoor', short: 'XZ',
    year: 2024, cvss: 10.0, severity: 'CRITICAL', accent: '#84cc16', icon: 'package',
    tagline: 'A maintainer backdoor in the tarball.',
    product: 'xz / liblzma', affected: '5.6.0, 5.6.1 (release tarballs)',
    description: 'A malicious maintainer inserted a backdoor into xz release tarballs; build scripts inject an object into liblzma that hooks RSA_public_decrypt (IFUNC), giving sshd auth-bypass RCE on affected distros.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2024-3094'],
    chain: [
      { t: 'Backdoored release tarball (build-to-host m4 / scripts)', k: 'in' },
      { t: 'Build injects hidden object into liblzma', k: 'step' },
      { t: 'IFUNC resolver hooks RSA_public_decrypt', k: 'step' },
      { t: 'sshd cert auth bypass → pre-auth RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The poisoned release tarball carries extra build scripts / objects.', upto: 1 },
      { text: 'During build, a hidden object is linked into liblzma.', upto: 2 },
      { text: 'An IFUNC resolver hooks OpenSSH’s RSA_public_decrypt.', upto: 3 },
      { text: 'Crafted certificates bypass sshd auth → pre-auth RCE.', upto: 4 },
      { text: 'Fix: downgrade / rebuild xz 5.4.x; audit supply chain.', fix: true }
    ],
    fix: { title: 'The Fix — downgrade / rebuild / audit', language: 'bash', body: '# Downgrade xz/liblzma to 5.4.x (or distro-fixed build)\n# and rebuild/reinstall openssh-server linked against it.\n# Verify tarball signatures; audit maintainer trust.\n# Check: xz --version  (must NOT be 5.6.0/5.6.1).', summary: 'Remove backdoored liblzma; rebuild dependents; verify supply chain.' }
  }
);

/* Sort CVE list newest-first (year desc, then CVE id desc) */
LVC.cves.sort(function (a, b) {
  if (b.year !== a.year) return b.year - a.year;
  return (b.cve || '').localeCompare(a.cve || '');
});
