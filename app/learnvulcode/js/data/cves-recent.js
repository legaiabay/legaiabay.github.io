/* LearnVulCode — recent CVEs (2025 batch). Pushed into LVC.cves and re-sorted newest-first.
 * NOTE: 2026 CVEs could not be verified from this environment (live CISA/NVD feeds blocked);
 * this batch tops out at 2025. All effects SIMULATED client-side.
 */
window.LVC = window.LVC || {};

LVC.cves.push(
  {
    id: 'ivanti', isCve: true, cve: 'CVE-2025-0282', name: 'Ivanti Connect Secure Overflow', short: 'Ivanti',
    year: 2025, cvss: 9.0, severity: 'CRITICAL', accent: '#f87171', icon: 'shield',
    tagline: 'Pre-auth stack overflow on the VPN box.',
    product: 'Ivanti Connect Secure / Policy Secure / ZTA', affected: '22.7R2 < 22.7R2.5, 9.1R14 < 9.1R18.9, 22.8R1 < 22.8R1.1',
    description: 'A stack-based buffer overflow in the web interface of Ivanti Connect Secure allows unauthenticated remote code execution; actively exploited in the wild.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2025-0282'],
    chain: [
      { t: 'Crafted request to the Connect Secure web interface (/dana-na/…)', k: 'in' },
      { t: 'Stack buffer overflow in request parsing', k: 'step' },
      { t: 'Control flow hijacked pre-authentication', k: 'step' },
      { t: 'Code executes on the appliance → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker sends a crafted request to the exposed VPN web interface.', upto: 1 },
      { text: 'Parsing overflows a stack buffer (no auth required).', upto: 2 },
      { text: 'Return address / control flow is hijacked.', upto: 3 },
      { text: 'Attacker code runs on the appliance; persistence + lateral movement follow.', upto: 4 },
      { text: 'Fix: upgrade to patched builds; apply vendor mitigations; restrict management access.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade / mitigate Ivanti', language: 'bash', body: '# Upgrade to 22.7R2.5 / 9.1R18.9 / 22.8R1.1 (or later).\n# Apply Ivanti mitigation (ICT) if patching delayed.\n# Restrict admin/web interface to trusted networks;\n# hunt for webshells / rogue accounts after exposure.', summary: 'Patch; the overflow is fixed and management surface reduced.' }
  },
  {
    id: 'ingress', isCve: true, cve: 'CVE-2025-1974', name: 'IngressNightmare (ingress-nginx)', short: 'Ingress',
    year: 2025, cvss: 9.8, severity: 'CRITICAL', accent: '#38bdf8', icon: 'globe',
    tagline: 'An AdmissionReview that owns the cluster.',
    product: 'Kubernetes ingress-nginx admission controller', affected: '< 1.11.4 / 1.12.0',
    description: 'The ingress-nginx validating admission webhook is reachable unauthenticated; a crafted AdmissionReview injects nginx configuration that executes code in the ingress pod, leading to cluster takeover.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2025-1974'],
    chain: [
      { t: 'POST AdmissionReview to the exposed admission webhook', k: 'in' },
      { t: 'Injected nginx config via ingress/annotation fields', k: 'step' },
      { t: 'Config load triggers code execution (e.g. load_module/ssl_engine)', k: 'step' },
      { t: 'RCE in ingress pod → secrets / cluster takeover', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker reaches the admission webhook without authentication.', upto: 1 },
      { text: 'A crafted AdmissionReview smuggles nginx configuration directives.', upto: 2 },
      { text: 'nginx loads the attacker config and executes code in the pod.', upto: 3 },
      { text: 'Pod secrets / service-account tokens lead to cluster compromise.', upto: 4 },
      { text: 'Fix: upgrade ingress-nginx; network-restrict the webhook; disable snippet annotations.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade / lock down admission', language: 'bash', body: '# Upgrade ingress-nginx to >= 1.11.4 / 1.12.0.\n# NetworkPolicy: admission webhook only from API server.\n# Disable allow-snippet-annotations; audit ingress objects.', summary: 'Patch; webhook no longer accepts unauthenticated config injection.' }
  },
  {
    id: 'tomcat', isCve: true, cve: 'CVE-2025-24813', name: 'Tomcat Partial PUT RCE', short: 'Tomcat',
    year: 2025, cvss: 9.8, severity: 'CRITICAL', accent: '#fb923c', icon: 'folder',
    tagline: 'A partial PUT writes a webshell.',
    product: 'Apache Tomcat', affected: '9 < 9.0.99, 10 < 10.1.35, 11 < 11.0.3',
    description: 'Path-equivalence handling plus partial PUT lets an attacker write a JSP into the webroot when the default servlet allows writes; requesting it yields RCE.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2025-24813'],
    chain: [
      { t: 'PUT with Content-Range (partial PUT) to a .jsp path', k: 'in' },
      { t: 'Path equivalence bypasses write restrictions', k: 'step' },
      { t: 'JSP webshell written into webroot', k: 'step' },
      { t: 'GET the JSP → code executes → RCE', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker issues a partial PUT (Content-Range) targeting a JSP path.', upto: 1 },
      { text: 'Path-equivalence handling lets the write slip past restrictions.', upto: 2 },
      { text: 'A JSP webshell lands in the webroot.', upto: 3 },
      { text: 'Requesting the JSP executes attacker code.', upto: 4 },
      { text: 'Fix: upgrade Tomcat; disable default-servlet writes / partial PUT.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade / disable writes', language: 'bash', body: '# Upgrade to 9.0.99 / 10.1.35 / 11.0.3+.\n# Ensure default servlet readonly=true (default) and\n# do not enable partial PUT / write permissions.\n# Hunt for unexpected .jsp in webroot.', summary: 'Patch; partial-PUT path equivalence no longer writes executable files.' }
  },
  {
    id: 'erlangssh', isCve: true, cve: 'CVE-2025-32433', name: 'Erlang/OTP SSH Pre-Auth RCE', short: 'ErlangSSH',
    year: 2025, cvss: 10.0, severity: 'CRITICAL', accent: '#f43f5e', icon: 'terminal',
    tagline: 'SSH messages before auth, code after.',
    product: 'Erlang/OTP SSH server', affected: 'OTP 27 < 27.3.3, 26 < 26.2.5.11, 25 < 25.3.2.20',
    description: 'The Erlang/OTP SSH server mishandles crafted pre-authentication channel messages, allowing unauthenticated remote code execution with the daemon\'s privileges.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2025-32433'],
    chain: [
      { t: 'SSH connect + crafted channel messages pre-auth', k: 'in' },
      { t: 'Message handling flaw processes attacker payload', k: 'step' },
      { t: 'Arbitrary code executes as the SSH daemon user', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker opens an SSH connection to the Erlang SSH server.', upto: 1 },
      { text: 'Crafted channel messages are processed before authentication.', upto: 2 },
      { text: 'The flaw yields code execution with daemon privileges.', upto: 3 },
      { text: 'Fix: upgrade OTP; disable/firewall the Erlang SSH service if unused.', fix: true }
    ],
    fix: { title: 'The Fix — upgrade OTP / restrict SSH', language: 'bash', body: '# Upgrade Erlang/OTP to 27.3.3 / 26.2.5.11 / 25.3.2.20+.\n# If Erlang SSH not needed: disable it.\n# Firewall TCP 22 (or the SSH port) to trusted hosts.', summary: 'Patch; pre-auth message path no longer executes attacker code.' }
  },
  {
    id: 'toolshell', isCve: true, cve: 'CVE-2025-53770', name: 'SharePoint ToolShell', short: 'ToolShell',
    year: 2025, cvss: 9.8, severity: 'CRITICAL', accent: '#0ea5e9', icon: 'globe',
    tagline: 'ViewState deserialization, no auth.',
    product: 'Microsoft SharePoint Server', affected: '2016 / 2019 / Subscription Edition (pre-July 2025)',
    description: 'ToolShell combines an authentication-spoofing bypass with unsafe deserialization of ViewState in ToolPane.aspx, giving unauthenticated RCE and webshell deployment on SharePoint.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2025-53770'],
    chain: [
      { t: 'POST /_layouts/15/ToolPane.aspx with spoofed Referer + ViewState', k: 'in' },
      { t: 'Auth bypass + unsafe deserialization of attacker payload', k: 'step' },
      { t: 'Webshell dropped / commands executed', k: 'step' },
      { t: 'RCE + machine-key theft → persistent access', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker posts crafted ViewState to ToolPane.aspx with a spoofed Referer.', upto: 1 },
      { text: 'Authentication is bypassed and the payload is deserialized unsafely.', upto: 2 },
      { text: 'A webshell is written / commands run on the server.', upto: 3 },
      { text: 'Machine keys are stolen for forged ViewState persistence.', upto: 4 },
      { text: 'Fix: apply MS July 2025 patch; enable AMSI; rotate machine keys; hunt webshells.', fix: true }
    ],
    fix: { title: 'The Fix — patch SharePoint / rotate keys', language: 'bash', body: '# Apply Microsoft July 2025 SharePoint security updates.\n# Enable AMSI integration; set machineKey rotation.\n# Hunt for webshells in _layouts / LAYOUTS directories.\n# Restrict SharePoint exposure; monitor ToolPane requests.', summary: 'Patch; deserialization + spoofing closed; keys rotated.' }
  },
  {
    id: 'wsus', isCve: true, cve: 'CVE-2025-59287', name: 'WSUS Deserialization RCE', short: 'WSUS',
    year: 2025, cvss: 9.8, severity: 'CRITICAL', accent: '#a78bfa', icon: 'package',
    tagline: 'A SOAP object that runs as SYSTEM.',
    product: 'Windows Server Update Services (WSUS)', affected: 'Windows Server 2012–2025 (pre-Oct 2025 OOB)',
    description: 'WSUS deserializes untrusted SOAP objects without validation, allowing unauthenticated remote code execution as SYSTEM; actively exploited.',
    references: ['https://nvd.nist.gov/vuln/detail/CVE-2025-59287'],
    chain: [
      { t: 'SOAP request to WSUS remoting endpoint with crafted object', k: 'in' },
      { t: 'Unsafe deserialization of attacker-controlled type', k: 'step' },
      { t: 'Gadget chain executes as SYSTEM', k: 'bad' }
    ],
    replay: [
      { text: 'The attacker sends a crafted SOAP object to the WSUS remoting endpoint.', upto: 1 },
      { text: 'WSUS deserializes the untrusted type without validation.', upto: 2 },
      { text: 'A gadget chain runs code with SYSTEM privileges.', upto: 3 },
      { text: 'Fix: apply MS Oct 2025 OOB patch; restrict WSUS ports; disable if unused.', fix: true }
    ],
    fix: { title: 'The Fix — patch / restrict WSUS', language: 'bash', body: '# Apply Microsoft October 2025 out-of-band update.\n# Restrict WSUS ports (8530/8531) to management nets.\n# Disable WSUS role if not required.\n# Hunt for post-exploitation on update servers.', summary: 'Patch; untrusted SOAP deserialization blocked.' }
  }
);

/* Re-sort newest-first after adding the 2025 batch */
LVC.cves.sort(function (a, b) {
  if (b.year !== a.year) return b.year - a.year;
  return (b.cve || '').localeCompare(a.cve || '');
});
