/* ═══════════════════════════════════════════════════════════════
   L'enveloppe en 3D.
   Quatre rabats de papier lilas, courbés et éclairés en temps réel. Le fond
   du canvas est transparent : la vraie page est déjà dessous, et les
   ombres des rabats tombent dessus pendant l'ouverture.
   ═══════════════════════════════════════════════════════════════ */
const Enveloppe = (() => {
  'use strict';
  const boite = document.getElementById('enveloppe');
  const toile = document.getElementById('toile3d');
  let gl, camera, soleil, rabats = [], sol, dos, prog = {}, ombre, sceau, W, H, cadre = 0, images, pret = false, parti = false;

  const charge = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const doux = t => { t = borne(t); return t * t * t * (t * (t * 6 - 15) + 10); };

  /* demi-largeur d'un rabat à la distance s de sa charnière : bords droits, pointe arrondie */
  const profil = r => s => { const p = r.demi / r.vive; return p * Math.sqrt(Math.max(0, (r.vive - s) ** 2 - r.rond ** 2)); };

  function formes() {
    const w = W / 2 + 14, h = H / 2 + 14, m = Math.min(W, H), cy = H * .06, rond = m * .035;
    // o : milieu de la charnière, u : le long de la charnière, d : vers la pointe
    const f = (nom, o, u, d, demi, long, z) => ({ nom, o, u, d, demi, vive: long + rond, rond, long, z });
    return [
      f('bas',    [0, -h],  [1, 0], [0, 1],  w, h + cy + m * .03, 1),
      f('gauche', [-w, cy * .5], [0, 1], [1, 0],  h + cy * .5, w + m * .035, 3),
      f('droite', [w, cy * .5],  [0, 1], [-1, 0], h + cy * .5, w + m * .035, 5),
      f('haut',   [0, h],   [1, 0], [0, -1], w, h - cy + m * .10, 7)
    ];
  }

  /* le papier de chaque rabat : fleurs, tranche claire et double filet doré */
  function tissu(r) {
    const e = Math.min(2, Math.max(1, 1500 / Math.max(W, H)), window.devicePixelRatio || 1) || 1;
    const c = document.createElement('canvas'); c.width = Math.round(W * e); c.height = Math.round(H * e);
    let x = c.getContext('2d'); x.scale(e, e);
    const i = images.face, k = Math.max(W / i.width, H / i.height);
    x.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k);
    const bord = retrait => {
      const p = profil(r), a = [], b = [];
      for (let n = 0; n <= 90; n++) {
        const s = (r.long - retrait * 1.4) * n / 90, l = Math.max(0, p(Math.min(r.long, s)) - retrait * Math.hypot(1, r.demi / r.vive));
        for (const [t, g] of [[a, 1], [b, -1]]) t.push([W / 2 + r.o[0] + r.u[0] * l * g + r.d[0] * s, H / 2 - (r.o[1] + r.u[1] * l * g + r.d[1] * s)]);
      }
      x.beginPath(); a.concat(b.reverse()).forEach((q, n) => n ? x.lineTo(...q) : x.moveTo(...q));
    };
    x.lineJoin = 'round';
    bord(0); x.strokeStyle = 'rgba(74,44,120,.22)'; x.lineWidth = 9; x.stroke();
    bord(0); x.strokeStyle = '#fbf4ff'; x.lineWidth = 3.5; x.stroke();
    // le filet doré est tracé à part, puis effacé là où passent les fleurs
    const c2 = document.createElement('canvas'); c2.width = c.width; c2.height = c.height; const fond = x; x = c2.getContext('2d'); x.scale(e, e); x.lineJoin = 'round';
    const d = Math.max(10, Math.min(W, H) * .026), or = x.createLinearGradient(0, 0, W, H);
    ['#b9783a', '#f7dda0', '#c98a45', '#ffe9b8', '#b9783a', '#f3d08c', '#c98a45'].forEach((c, n, l) => or.addColorStop(n / (l.length - 1), c));
    bord(d); x.strokeStyle = or; x.lineWidth = 2.6; x.stroke();
    bord(d + 6); x.lineWidth = .9; x.stroke();
    if (images.masque) { x.globalCompositeOperation = 'destination-out'; x.drawImage(images.masque, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k); }
    fond.setTransform(1, 0, 0, 1, 0, 0); fond.drawImage(c2, 0, 0);
    return texture(c);
  }
  const NL = 28, NS = 56;
  function maille(r) {
    const p = profil(r), n = (NL + 1) * (NS + 1), uv = new Float32Array(n * 2), idx = [];
    r.pas = []; r.demis = [];
    for (let j = 0; j <= NS; j++) { const s = r.long * (1 - (1 - j / NS) ** 1.35); r.pas.push(s); r.demis.push(p(s)); }
    for (let j = 0, k = 0; j <= NS; j++) for (let i = 0; i <= NL; i++, k++) {
      const l = (i / NL * 2 - 1) * r.demis[j];
      uv[k * 2] = (r.o[0] + r.u[0] * l + r.d[0] * r.pas[j]) / W + .5; uv[k * 2 + 1] = (r.o[1] + r.u[1] * l + r.d[1] * r.pas[j]) / H + .5;
      if (i < NL && j < NS) { const a = k, b = k + 1, c = k + NL + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    }
    // la face doit regarder la caméra quand le rabat est fermé
    if (r.u[0] * r.d[1] - r.u[1] * r.d[0] < 0) for (let q = 0; q < idx.length; q += 3) [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]];
    Object.assign(r, forme(n, uv, idx), { carte: tissu(r) });
  }

  /* angle : ouverture à la charnière, courbe : le tissu s'enroule vers sa pointe */
  function plie(r, angle, courbe) {
    const P = r.P, N = r.N;
    let x = 0, z = 0, av = 0; r.trace = [];
    for (let j = 0, k = 0; j <= NS; j++) {
      const s = r.pas[j], a = angle + courbe * (s / r.long), ds = s - av, am = angle + courbe * ((s + av) / 2 / r.long);
      x += Math.cos(am) * ds; z += Math.sin(am) * ds; av = s;
      const ca = Math.cos(a), sa = Math.sin(a); r.trace.push([s, x, z, a]);
      for (let i = 0; i <= NL; i++, k += 3) {
        const l = (i / NL * 2 - 1) * r.demis[j];
        P[k] = r.o[0] + r.u[0] * l + r.d[0] * x; P[k + 1] = r.o[1] + r.u[1] * l + r.d[1] * x; P[k + 2] = r.z + z;
        N[k] = -sa * r.d[0]; N[k + 1] = -sa * r.d[1]; N[k + 2] = ca;
      }
    }
    r.neuf = true;
  }

  /* le sceau est cousu sur la pointe du rabat : il se courbe avec lui */
  function poseSceau(r, appui) {
    const plat = sceau.plat, P = sceau.P, N = sceau.N;
    const k = 1 - appui * .035, e = 6 - appui * 3, s0 = r.long - sceau.recul, T = r.trace, bout = T[NS];
    for (let i = 0; i < P.length; i += 3) {
      const s = s0 + r.d[1] * plat[i + 1] * k; let x, z, a;
      if (s >= r.long) { a = bout[3]; x = bout[1] + Math.cos(a) * (s - r.long); z = bout[2] + Math.sin(a) * (s - r.long); }
      else { let j = 1; while (j < NS && T[j][0] < s) j++; const A = T[j - 1], B = T[j], q = borne((s - A[0]) / (B[0] - A[0] || 1)); x = A[1] + (B[1] - A[1]) * q; z = A[2] + (B[2] - A[2]) * q; a = A[3] + (B[3] - A[3]) * q; }
      const ny = -Math.sin(a) * r.d[1], nz = Math.cos(a);
      P[i] = plat[i] * k; P[i + 1] = r.o[1] + r.d[1] * x + ny * e; P[i + 2] = r.z + z + nz * e; N[i] = 0; N[i + 1] = ny; N[i + 2] = nz;
    }
    sceau.neuf = true;
  }

  function pose(t) {
    // t en secondes ; -1 = fermé. [départ, durée, angle final]
    const jeu = { haut: [.12, 1.9, 2.95], gauche: [.72, 1.75, 2.9], droite: [.86, 1.75, 2.9], bas: [1.3, 1.6, 2.9] };
    for (const r of rabats) {
      const [d, l, fin] = jeu[r.nom], q = borne((t - d) / l), o = doux(q);
      plie(r, o * fin, Math.sin(Math.PI * borne(q * 1.5)) * .85 * (1 - q) - Math.sin(Math.PI * q) * .28 + (t < 0 ? .012 : 0));
    }
    poseSceau(rabats[3], t < 0 ? 0 : Math.sin(Math.PI * borne(t / .3)));
    camera.x *= .9; camera.y *= .9; camera.z = camera.z0 * (1 - .05 * doux((t - .6) / 2.4)); dessine();
  }

  function disque(R) {                       // anneaux concentriques, assez fins pour plier
    const A = 72, B = 14, p = [0, 0, 0], uv = [.5, .5], ix = [];
    for (let b = 1; b <= B; b++) for (let a = 0; a < A; a++) {
      const t = a / A * Math.PI * 2, c = Math.cos(t) * b / B, d = Math.sin(t) * b / B; p.push(c * R, d * R, 0); uv.push(.5 + c * .4925, .5 + d * .4925);
      const o = 1 + (b - 1) * A, n = (a + 1) % A;
      if (b === 1) ix.push(0, 1 + a, 1 + n); else ix.push(o - A + a, o + a, o + n, o - A + a, o + n, o - A + n);
    }
    const f = forme(p.length / 3, new Float32Array(uv), ix); f.plat = new Float32Array(p); return f;
  }

  /* ── petit moteur de rendu : une lumière, une ombre douce, du papier ── */
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u; uniform mat4 M, L; uniform float B; out vec3 N; out vec2 U; out vec4 S;
  void main(){ N = n; U = u; S = L * vec4(p + n * B, 1.); gl_Position = M * vec4(p, 1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 N; in vec2 U; in vec4 S; uniform sampler2D A, D; uniform sampler2DShadow O; uniform vec3 V; uniform vec2 R; uniform int T; out vec4 c;
  float clair(){ vec3 s = S.xyz / S.w * .5 + .5; if (any(greaterThan(abs(s - .5), vec3(.5)))) return 1.; s.z -= .0014; float a = 0.;
    float g = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
    for (int i = 0; i < 16; i++) { float f = float(i) * 2.39996 + g; a += texture(O, vec3(s.xy + vec2(cos(f), sin(f)) * sqrt((float(i) + .5) / 16.) * .0052, s.z)); } return a / 16.; }
  vec3 srgb(vec3 x){ return mix(1.055 * pow(max(x, 0.), vec3(1. / 2.4)) - .055, x * 12.92, lessThanEqual(x, vec3(.0031308))); }
  void main(){
    if (T == 1) { float a = .38 * .75 * (1. - clair()); c = vec4(vec3(.263, .141, .431) * a, a); return; }
    vec3 n = normalize(N); vec3 t; if (T == 2 || gl_FrontFacing) t = texture(A, U).rgb; else { t = texture(D, U * R).rgb; n = -n; }
    vec3 l = mix(vec3(.823, .716, .922), vec3(1.), n.y * .5 + .5) * 1.95;
    l += vec3(1., .922, .855) * 1.7 * max(dot(n, V), 0.) * mix(1., clair(), .75);
    c = vec4(srgb(t * l / 3.14159), 1.); }`;
  const FO = '#version 300 es\nprecision mediump float; void main(){}';
  function programme(v, f) {
    const p = gl.createProgram();
    for (const [t, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return { p, u: new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = gl.getUniformLocation(p, k) }) };
  }
  function texture(i) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
  }
  function forme(n, uv, idx) {
    const f = { P: new Float32Array(n * 3), N: new Float32Array(n * 3), nb: idx.length, neuf: true, va: gl.createVertexArray(), b: [0, 1, 2, 3].map(() => gl.createBuffer()) };
    gl.bindVertexArray(f.va);
    [f.P, f.N, uv].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, f.b[i]); gl.bufferData(gl.ARRAY_BUFFER, d, i < 2 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i < 2 ? 3 : 2, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.b[3]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null); return f;
  }
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  const norme = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, vect = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vise = o => { const z = norme(o), x = norme(vect([0, 1, 0], z)), y = vect(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -scal(x, o), -scal(y, o), -scal(z, o), 1]; };   // regarde toujours le centre
  function dessine() {
    const g = Math.max(W, H), e = Math.hypot(W, H) * .62, pres = g * .2, loin = g * 3, n = camera.z0 * .05, f = camera.z0 * 3, k = 1 / Math.tan(16 * Math.PI / 180), objets = [...rabats, sceau];
    for (const o of objets) if (o.neuf) { o.neuf = false; gl.bindBuffer(gl.ARRAY_BUFFER, o.b[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.P); gl.bindBuffer(gl.ARRAY_BUFFER, o.b[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.N); }
    const lum = mul([1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -2 / (loin - pres), 0, 0, 0, -(loin + pres) / (loin - pres), 1], vise(soleil));
    const vue = mul([k * H / W, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0], vise([camera.x, camera.y, camera.z]));
    const trace = o => { gl.bindVertexArray(o.va); gl.drawElements(gl.TRIANGLES, o.nb, gl.UNSIGNED_SHORT, 0); };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ombre.f); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(prog.o.p); gl.uniformMatrix4fv(prog.o.u.M, false, lum); objets.forEach(trace);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = prog.v.u; gl.useProgram(prog.v.p); gl.uniformMatrix4fv(u.M, false, vue); gl.uniformMatrix4fv(u.L, false, lum); gl.uniform3fv(u.V, norme(soleil)); gl.uniform2f(u.R, W / 300, H / 300); gl.uniform1f(u.B, 1.2);
    [u.A, u.D, u.O].forEach((q, i) => gl.uniform1i(q, i)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ombre.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dos); gl.activeTexture(gl.TEXTURE0);
    for (const o of objets) { gl.uniform1i(u.T, o === sceau ? 2 : 0); gl.bindTexture(gl.TEXTURE_2D, o.carte); trace(o); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.T, 1); trace(sol); gl.bindVertexArray(null);
  }

  function libere() { for (const o of [...rabats, sceau, sol]) if (o) { gl.deleteVertexArray(o.va); o.b.forEach(b => gl.deleteBuffer(b)); if (o.carte) gl.deleteTexture(o.carte); } if (dos) gl.deleteTexture(dos); }
  function construit() {
    W = boite.clientWidth; H = boite.clientHeight; if (!W || !H) return;
    const pd = Math.min(2, window.devicePixelRatio || 1); toile.width = Math.round(W * pd); toile.height = Math.round(H * pd);
    libere(); const z = H / 2 / Math.tan(16 * Math.PI / 180), g = Math.max(W, H);
    camera = { x: 0, y: 0, z, z0: z }; soleil = [-g * .55, g * .75, g * 1.25];
    dos = texture(images.doublure);
    const a = W * .65, b = H * .65; sol = forme(4, new Float32Array(8), [0, 1, 2, 0, 2, 3]); sol.P.set([-a, -b, -6, a, -b, -6, a, b, -6, -a, b, -6]); sol.N.set([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
    [sol.P, sol.N].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, sol.b[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); });
    rabats = formes(); rabats.forEach(maille);
    sceau = disque(Math.min(W * .62, H * .34, 300) / 2 * .985); sceau.recul = Math.min(W, H) * .10; sceau.carte = texture(images.sceau);
    pose(-1);
  }

  async function prepare() {
    try {
      const large = innerWidth >= innerHeight;
      const [a, b, c, m] = await Promise.all([charge(large ? 'img/envl.webp' : 'img/envp.webp'), charge('img/doublure.webp'), charge('img/medaillon.webp'), charge(large ? 'img/masquel.webp' : 'img/masquep.webp').catch(() => null)]);
      if (parti) return;
      images = { face: a, doublure: b, sceau: c, masque: m };
      gl = toile.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
      prog = { v: programme(VS, FS), o: programme(VS, FO) };
      ombre = { t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, ombre.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ombre.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, ombre.t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      construit(); pret = true; boite.classList.add('prete');
      if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
        let vx = 0, vy = 0, cx = 0, cy = 0, enCours = false;
        const suit = () => { if (parti) { return; } cx += (vx - cx) * .09; cy += (vy - cy) * .09; const z = camera.z0; camera.x = cx * z * .012; camera.y = cy * z * .012; soleil[0] = -Math.max(W, H) * (.55 - cx * .35); dessine(); enCours = Math.abs(vx - cx) + Math.abs(vy - cy) > .004; if (enCours) requestAnimationFrame(suit); };
        addEventListener('pointermove', e => { if (parti) return; vx = e.clientX / innerWidth * 2 - 1; vy = 1 - e.clientY / innerHeight * 2; if (!enCours) { enCours = true; requestAnimationFrame(suit); } });
      }
      let att = 0; addEventListener('resize', () => { if (parti) return; clearTimeout(att); att = setTimeout(() => { if (!parti && (Math.abs(boite.clientWidth - W) > 1 || Math.abs(boite.clientHeight - H) > 1)) construit(); }, 120); });
    } catch (err) { pret = false; }           // sans WebGL : l'image de l'enveloppe reste, puis fond
  }

  function range(fini) {
    cancelAnimationFrame(cadre); boite.remove();
    if (gl) { libere(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); gl = null; }
    fini && fini();
  }

  function ouvre(milieu, fini) {
    if (parti) return; parti = true; boite.classList.add('ouvre');
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!pret || calme) { milieu(); boite.classList.add('fondu'); setTimeout(() => range(fini), calme ? 50 : 1000); return; }
    let t0 = 0, dit = false; const DUREE = 3.0;
    const suite = n => {
      t0 = t0 || n; const t = (n - t0) / 1000;
      if (!dit && t > 1.35) { dit = true; milieu(); }
      if (t >= DUREE) { if (!dit) milieu(); return range(fini); }
      pose(t); cadre = requestAnimationFrame(suite);
    };
    cadre = requestAnimationFrame(suite);
  }
  return { prepare, ouvre, _pose: t => pose(t) };
})();
