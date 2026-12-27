(() => {
'use strict';
const $ = id => document.getElementById(id), racine = document.documentElement;
const CALME = matchMedia('(prefers-reduced-motion:reduce)').matches, PETIT = innerWidth < 700;
const R = (a, b) => a + Math.random() * (b - a), borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (p, a, b) => { const t = borne((p - a) / (b - a)); return t * t * (3 - 2 * t); };
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* ── Compte à rebours ── */
const but = new Date(DATE_COMPTE).getTime();
function pose(id, v) {
  const e = $(id); if (e.textContent === v) return; e.textContent = v;
  if (!CALME && e.animate) e.animate([{ transform: 'rotateX(-95deg)', opacity: 0 }, { transform: 'rotateX(18deg)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
function tic() { const d = Math.max(0, but - Date.now()), p = n => String(Math.floor(n)).padStart(2, '0'); pose('cd-d', p(d / 864e5)); pose('cd-h', p(d % 864e5 / 36e5)); pose('cd-m', p(d % 36e5 / 6e4)); pose('cd-s', p(d % 6e4 / 1e3)); }
tic(); setInterval(tic, 1000);

/* ── La phrase en hébreu, en arc de cercle ── */
function arc() {
  const svg = $('arc'), NS = 'http://www.w3.org/2000/svg'; svg.textContent = '';
  [['קוֹל שָׂשׂוֹן וְקוֹל שִׂמְחָה', 230], ['קוֹל חָתָן וְקוֹל כַּלָּה', 192]].forEach(([phrase, rayon]) => {
    const L = phrase.match(/[^\u0591-\u05C7][\u0591-\u05C7]*/g).map(c => { const t = document.createElementNS(NS, 'text'); t.textContent = c; svg.appendChild(t); return { t, w: c === ' ' ? 9 : (t.getComputedTextLength() || 12) + .6 }; });
    let x = L.reduce((a, l) => a + l.w, 0) / 2;                       // l'hébreu se lit de droite à gauche
    L.forEach((l, i) => { l.t.style.setProperty('--i', i + (rayon < 200 ? 14 : 0)); const a = (x - l.w / 2) / rayon; x -= l.w; l.t.setAttribute('transform', `translate(${180 + rayon * Math.sin(a)} ${270 - rayon * Math.cos(a)}) rotate(${a * 180 / Math.PI})`); });
  });
}
arc(); if (document.fonts) { document.fonts.load('27px Frank', 'קול').then(arc, arc); document.fonts.ready.then(arc); }

/* ── Titres lettre par lettre ── */
document.querySelectorAll('.st').forEach(h => {
  let i = 0; h.setAttribute('aria-label', h.textContent);
  const coupe = n => [...n.childNodes].forEach(k => {
    if (k.nodeType !== 3) return coupe(k);
    const f = document.createDocumentFragment();
    k.textContent.split(/(\s+)/).forEach(m => { if (!m.trim()) { f.append(m); return; } const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true'); [...m].forEach(c => { const s = document.createElement('span'); s.className = 'c'; s.textContent = c; s.style.setProperty('--i', i++); w.append(s); }); f.append(w); });
    k.replaceWith(f);
  }); coupe(h);
});

/* ── Petites images dessinées une fois ── */
function toile(c, max = 2) { const k = Math.min(devicePixelRatio || 1, max), w = c.clientWidth, h = c.clientHeight; c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return { x, w, h }; }
function sprite(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }
const GRAIN = ['255,196,94', '224,150,66', '255,236,190', '170,125,215'].map(c => sprite(32, 32, x => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(.25, `rgba(${c},.8)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }));
const LANT = sprite(160, 200, x => {
  let g = x.createRadialGradient(80, 105, 5, 80, 105, 80); g.addColorStop(0, 'rgba(255,190,90,.6)'); g.addColorStop(1, 'rgba(255,170,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 160, 200);
  g = x.createLinearGradient(0, 60, 0, 145); g.addColorStop(0, '#E8803A'); g.addColorStop(.55, '#FFB75A'); g.addColorStop(1, '#FFF0B8'); x.fillStyle = g; x.beginPath(); x.moveTo(60, 140); x.bezierCurveTo(50, 110, 46, 92, 52, 76); x.bezierCurveTo(58, 60, 102, 60, 108, 76); x.bezierCurveTo(114, 92, 110, 110, 100, 140); x.closePath(); x.fill();
  g = x.createLinearGradient(50, 0, 110, 0); g.addColorStop(0, 'rgba(150,60,20,.42)'); g.addColorStop(.3, 'rgba(255,220,150,.15)'); g.addColorStop(1, 'rgba(150,60,20,.35)'); x.fillStyle = g; x.fill();
  x.strokeStyle = 'rgba(150,75,25,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(72, 65); x.quadraticCurveTo(66, 100, 73, 140); x.moveTo(88, 65); x.quadraticCurveTo(94, 100, 87, 140); x.stroke(); x.fillStyle = '#FFFBE0'; x.beginPath(); x.ellipse(80, 140, 20, 4, 0, 0, 7); x.fill();
});
const PETALE = [0, 1, 2, 3].map(i => { const m = new Image(); m.src = `img/petale${i}.webp`; return m; });

/* ── Pétales, étincelles, feux d'artifice ── */
let F = toile($('fx'), 1.5), etinc = [], eclats = [], volee = [], vent = 0, dernierY = 0, entre = false;
const nouveau = () => ({ x: Math.random(), y: R(-.5, 1), z: R(.45, 1), r: R(0, 6), vr: R(-1, 1), f: R(0, 6), s: PETALE[Math.random() * 4 | 0] });
const petales = Array.from({ length: PETIT ? 9 : 18 }, nouveau);
function gerbe(x, y, n = 70, v = 330) { if (CALME) return; for (let i = 0; i < n; i++) { const a = R(0, 6.283), q = v * Math.sqrt(Math.random()); etinc.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, d: R(.9, 1.9), g: 180, s: R(5, 13), c: GRAIN[Math.random() * 4 | 0] }); } }
function jaillir(x, y, n) { if (CALME) return; for (let i = 0; i < n; i++) { const a = R(-Math.PI, 0) , q = Math.sqrt(Math.random()) * Math.max(F.w, F.h) * .95; volee.push({ x, y, vx: Math.cos(a) * q * .8, vy: Math.sin(a) * q, r: R(0, 6), vr: R(-5, 5), f: R(0, 6), t: 0, d: R(2.6, 4.6), z: R(16, PETIT ? 30 : 42), s: PETALE[Math.random() * 4 | 0] }); } }
function feux(n = 9) { if (CALME) return; for (let i = 0; i < n; i++) setTimeout(() => gerbe(R(.12, .88) * F.w, R(.12, .55) * F.h, PETIT ? 65 : 110, R(230, 420)), i * 330); }
let trace = 0;
addEventListener('pointermove', e => { const n = performance.now(); if (CALME || !entre || e.pointerType !== 'mouse' || n - trace < 40) return; trace = n; etinc.push({ x: e.clientX, y: e.clientY, vx: R(-20, 20), vy: R(-25, 15), t: 0, d: R(.4, .8), g: 60, s: R(4, 8), c: GRAIN[Math.random() * 3 | 0] }); }, { passive: true });
function petale(x, s, X, Y, r, k, taille, alpha) { if (!s.complete || !s.naturalWidth) return; x.save(); x.globalAlpha = alpha; x.translate(X, Y); x.rotate(r); x.scale(1, .3 + .7 * Math.abs(k)); x.drawImage(s, -taille / 2, -taille / 2, taille, taille); x.restore(); }
function dessineFx(dt, t) {
  const { x, w, h } = F; x.clearRect(0, 0, w, h); const y = scrollY, dy = y - dernierY; dernierY = y; vent += (borne(dy, -60, 60) - vent) * .08;
  if (entre) for (const p of petales) {
    p.y += dt * (.045 + .05 * p.z) - vent * .0011 * p.z; p.x += dt * .03 * Math.sin(t * .7 + p.f) + vent * dt * .012; p.r += dt * (p.vr + vent * .15);
    if (p.y > 1.06) { p.y = -.06; p.x = Math.random(); } if (p.y < -.6) p.y = 1.05; p.x = (p.x + 1.1) % 1.1;
    petale(x, p.s, (p.x - .05) * w, p.y * h, p.r, Math.cos(t * 1.3 * p.z + p.f), 24 * p.z, .9);
  }
  volee = volee.filter(p => (p.t += dt) < p.d);
  for (const p of volee) { p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 210 * dt; p.x += (p.vx + Math.sin(t * 2 + p.f) * 30) * dt; p.y += p.vy * dt; p.r += p.vr * dt; petale(x, p.s, p.x, p.y, p.r, Math.cos(t * 3 + p.f), p.z, borne((p.d - p.t) / .8)); }
  etinc = etinc.filter(p => (p.t += dt) < p.d);
  for (const p of etinc) { p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.6 * dt) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d, s = p.s * (.5 + k); x.globalAlpha = k; x.drawImage(p.c, p.x - s / 2, p.y - s / 2, s, s); }
  eclats = eclats.filter(p => (p.t += dt) < 2);
  for (const p of eclats) { p.vy += 950 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; x.save(); x.globalAlpha = borne(2 - p.t); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.strokeStyle = 'rgba(133,96,180,.7)'; x.beginPath(); p.p.forEach(q => x.lineTo(...q)); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  x.globalAlpha = 1;
}

/* ── La poussière d'or qui écrit les prénoms ── */
const hero = $('accueil'), hcv = document.createElement('canvas'); hcv.id = 'hcv'; hero.append(hcv);
let H = null, grains = [], t0 = 0;
function ecrirePrenoms() {
  const nm = hero.querySelector('.nm'); if (CALME) { nm.classList.add('ok'); return; }
  H = toile(hcv); const o = hero.getBoundingClientRect(), c = document.createElement('canvas'); c.width = H.w; c.height = H.h; const x = c.getContext('2d', { willReadFrequently: true });
  nm.querySelectorAll(':scope>*').forEach(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); x.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const m = x.measureText(e.textContent), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; x.fillText(e.textContent, r.left - o.left + (r.width - m.width) / 2, r.top - o.top + (r.height - a - d) / 2 + a); });
  const D = x.getImageData(0, 0, c.width, c.height).data, pts = []; for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) if (D[(j * c.width + i) * 4 + 3] > 110) pts.push([i, j]);
  const pas = Math.max(1, pts.length / (PETIT ? 2200 : 4200)); grains = [];
  for (let i = 0; i < pts.length; i += pas) { const q = pts[i | 0], a = R(0, 6.283), d = R(.2, .9) * Math.max(H.w, H.h); grains.push({ tx: q[0], ty: q[1], x0: H.w / 2 + Math.cos(a) * d, y0: H.h * .45 + Math.sin(a) * d, dl: R(0, .7) + q[0] / H.w * .5, s: R(2.2, 5), c: GRAIN[Math.random() * 4 | 0], w: R(-1, 1), u: R(20, 110) }); }
  t0 = performance.now() / 1000; setTimeout(() => nm.classList.add('ok'), 1900);
}
function dessineHero(t) {
  if (!grains.length) return; const { x, w, h } = H; x.clearRect(0, 0, w, h); const T = t - t0;
  for (const g of grains) {
    let q = borne((T - g.dl) / 1.35); q = 1 - Math.pow(1 - q, 4); const b = (1 - q) * 3 * g.w, dx = g.x0 - g.tx, dy = g.y0 - g.ty, e = 1 - q, f = borne((T - 2.4 - g.dl * .5) / 1.5);
    const X = g.tx + (dx * Math.cos(b) - dy * Math.sin(b)) * e + Math.sin(t * 2 + g.u) * f * 24, Y = g.ty + (dx * Math.sin(b) + dy * Math.cos(b)) * e - f * f * g.u * 1.6; x.globalAlpha = Math.min(1, q * 2) * (1 - f); x.drawImage(g.c, X - g.s / 2, Y - g.s / 2, g.s, g.s);
  }
  x.globalAlpha = 1; if (T > 5) { grains = []; x.clearRect(0, 0, w, h); }
}

/* ── La houppa se construit au défilement ── */
const scene = $('scene'), pin = scene.querySelector('.pin'), nuit = scene.querySelector('.nuit'), jour = scene.querySelector('.jour'), hp = $('hp'), lueur = hp.querySelector('.lueur');
let S = toile($('scv'), 1.5), sp = 0, alliance = false;
const envol = Array.from({ length: PETIT ? 34 : 70 }, () => ({ x: Math.random(), y: Math.random() * 1.3, z: Math.pow(Math.random(), 1.8) * .85 + .12, f: R(0, 6) })).sort((a, b) => a.z - b.z), astres = Array.from({ length: 110 }, () => [Math.random(), Math.random() * .62, R(.5, 1.7), R(0, 6)]);
const op = (id, o) => { $(id).style.opacity = o; };
function poseHouppa(p) {
  const n = seg(p, 0, .10) * (1 - seg(p, .92, 1)); jour.style.opacity = 1 - n; jour.classList.toggle('fin', p > .5);
  const a = seg(p, .06, .22), b = seg(p, .20, .38), c = seg(p, .36, .56);
  lueur.style.opacity = a;
  $('h1').style.clipPath = `inset(${(1 - a) * 100}% 0 0 0)`; op('h1', b < 1 ? 1 : 0);
  $('h2').style.clipPath = `inset(0 0 ${(1 - b) * 100}% 0)`; op('h2', b > 0 && c < 1 ? borne(b * 6) : 0);
  $('h3').style.setProperty('--f', (c * 112).toFixed(1)); op('h3', c > 0 ? 1 : 0);
  const al = seg(p, .54, .68), gl = 1 - al, pair = al > .985;
  $('bA').style.transform = `translateX(${-160 * gl}%) rotate(${-200 * gl}deg)`; $('bB').style.transform = `translateX(${160 * gl}%) rotate(${200 * gl}deg)`;
  op('bA', pair ? 0 : borne(al * 2.5)); op('bB', pair ? 0 : borne(al * 2.5)); op('bAB', pair ? 1 : 0);
  const no = seg(p, .64, .75), da = seg(p, .72, .80); op('h-n', no); $('h-n').style.transform = `translateY(${(1 - no) * 26}px)`; op('h-d', da);
  const z = seg(p, .87, 1); hp.style.transform = `scale(${(.9 + .1 * seg(p, 0, .6)) * (1 + z * 1.7)})`; hp.style.opacity = 1 - seg(p, .92, .995);
  if (p > .675 && !alliance) { alliance = true; const r = $('bAB').getBoundingClientRect(); if (r.width) gerbe(r.left + r.width / 2, r.top + r.height / 2, 90, 300); } if (p < .45) alliance = false;
  return n;
}
function dessineScene(t) {
  const r = scene.getBoundingClientRect(), p = borne(-r.top / (r.height - pin.offsetHeight)); sp += (p - sp) * .14; if (Math.abs(p - sp) < .0004) sp = p;
  const n = poseHouppa(sp), { x, w, h } = S; x.clearRect(0, 0, w, h); if (n < .01) return;
  x.fillStyle = '#FFF3D6'; for (const a of astres) { x.globalAlpha = .35 + .6 * Math.abs(Math.sin(t * .8 + a[3])); x.beginPath(); x.arc(a[0] * w, a[1] * h, a[2], 0, 7); x.fill(); }
  const v = seg(sp, .42, .68); if (v > 0) for (const l of envol) { l.y -= .0011 * l.z; if (l.y < -.2) { l.y = 1.15; l.x = Math.random(); } const s = 120 * l.z, Y = (l.y + (1 - v) * .5) * h, calme = borne(Math.max(Math.abs(l.x - .5) * w / hp.offsetWidth / .22, Math.abs((Y + s * .6) / h - .5) / .28) - .85, .10, 1); x.globalAlpha = v * borne(.35 + l.z) * calme; x.drawImage(LANT, l.x * w - s / 2 + Math.sin(t * .6 + l.f) * 12 * l.z, Y, s, s * 1.25); }
  x.globalAlpha = 1;
}

/* ── Arches qui s'inclinent ── */
const cartes = [...document.querySelectorAll('.carte')];
function incline() { for (const c of cartes) if (!c.survol) { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const k = borne((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -.6, .6); c.style.setProperty('--rx', (k * -9).toFixed(2) + 'deg'); } }
cartes.forEach(c => {
  c.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || CALME) return; c.survol = true; const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 12 + 'deg'); c.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 9 + 'deg'); });
  c.addEventListener('pointerleave', () => { c.survol = false; c.style.setProperty('--ry', '0deg'); });
  c.addEventListener('transitionend', e => { if (e.target === c && e.propertyName === 'transform' && c.classList.contains('v')) c.classList.add('pret'); });
});

/* ── Apparitions ── */
const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('v'); io.unobserve(e.target); } }), { threshold: .12 });
function observe() { document.querySelectorAll('.rv').forEach(e => io.observe(e)); }

/* ── Une seule boucle, au repos hors écran ── */
let visH = true, visS = false, av = 0;
const oeil = new IntersectionObserver(l => l.forEach(e => { if (e.target === hero) visH = e.isIntersecting; if (e.target === scene) visS = e.isIntersecting; else e.target.classList.toggle('dors', !e.isIntersecting); }));
document.querySelectorAll('#main>section').forEach(e => oeil.observe(e));
const arche = hero.querySelector('.arche'), bqs = hero.querySelectorAll('.bq'), lants = [...hero.querySelectorAll('.lant')]; let sx = 0, sy = 0, mx = 0, my = 0;
if (!CALME && matchMedia('(hover:hover)').matches) hero.addEventListener('pointermove', e => { sx = e.clientX / innerWidth - .5; sy = e.clientY / innerHeight - .5; });
function boucle(ms) {
  requestAnimationFrame(boucle); const t = ms / 1000, dt = Math.min(.05, t - av); av = t; dessineFx(dt, t);
  if (visH && entre) {
    dessineHero(t); const y = scrollY / innerHeight; mx += (sx - mx) * .06; my += (sy - my) * .06;
    if (y < 1.4) { arche.style.transform = `translateY(${y * 70}px)`; bqs[0].style.transform = `translate(${mx * -22}px,${my * -16 - y * 60}px)`; bqs[1].style.transform = `translate(${mx * -30}px,${my * -20 - y * 90}px)`; lants.forEach((l, i) => { l.style.transform = `translate(${mx * (i % 2 ? 14 : 30)}px,${-y * (i % 2 ? 40 : 110)}px)`; }); }
  }
  if (visS) dessineScene(t); incline();
}
if (CALME) poseHouppa(.84); else requestAnimationFrame(boucle);
let lw = innerWidth; addEventListener('resize', () => { F = toile($('fx'), 1.5); S = toile($('scv'), 1.5); if (innerWidth !== lw) { lw = innerWidth; if (H) { grains = []; H = toile(hcv); } } });

/* ── Ouverture de l'enveloppe ── */
Enveloppe.prepare();
let ouvert = false;
$('enveloppe').addEventListener('click', () => {
  if (ouvert) return; ouvert = true; window.scrollTo(0, 0);
  if (!CALME) setTimeout(() => { gerbe(innerWidth / 2, innerHeight * .46, PETIT ? 90 : 150, 420); jaillir(innerWidth / 2, innerHeight * .5, PETIT ? 46 : 90); }, 780);
  Enveloppe.ouvre(() => {
    racine.classList.remove('ferme'); entre = true;
    const pret = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve(); pret.then(() => setTimeout(ecrirePrenoms, CALME ? 0 : 250));
  }, observe);
});

/* ── Calendrier : fichier .ics (iPhone, Mac, Outlook), Google Agenda sur Android ── */
const AGENDA = {
  mairie: ['Mariage civil – Victoria & Raphaël', '20270401T133000Z/20270401T143000Z', 'Mairie du Raincy, 121 avenue de la Résistance, 93340 Le Raincy'],
  houppa: ['Houppa – Victoria & Raphaël', '20270407T150000Z/20270407T215900Z', 'Pavillon Gravelle, 2 route du Pesage, 75012 Paris']
};
if (/Android/i.test(navigator.userAgent) || self !== top) document.querySelectorAll('[data-cal]').forEach(a => { const [t, d, l] = AGENDA[a.dataset.cal]; a.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t) + '&dates=' + d + '&location=' + encodeURIComponent(l); a.target = '_blank'; a.rel = 'noopener'; });

/* ── Réponse ── */
const f = $('form'), alerte = $('alerte'), bEnv = $('send'), NB = { mairie: 1, henne: 1, houppa: 1 };
const dis = m => { alerte.textContent = m; alerte.hidden = !m; };
document.querySelectorAll('fieldset[data-ev]').forEach(b => {
  const k = b.dataset.ev; b.addEventListener('change', () => { b.classList.remove('manque'); b.classList.toggle('oui-la', $(k + '-o').checked); });
  b.querySelectorAll('[data-n]').forEach(q => q.addEventListener('click', () => { NB[k] = borne(NB[k] + +q.dataset.n, 1, 20); $(k + '-c').textContent = NB[k]; }));
});
f.addEventListener('input', e => { e.target.classList.remove('faux'); dis(''); });
const nb = k => $(k + '-o').checked ? NB[k] : 0;
f.addEventListener('submit', async e => {
  e.preventDefault(); dis(''); let premier = null;
  for (const c of [$('prenom'), $('nom')]) if (!c.value.trim()) { c.classList.add('faux'); premier = premier || c; }
  for (const b of f.querySelectorAll('fieldset[data-ev]')) if (!b.querySelector('input:checked')) { b.classList.add('manque'); premier = premier || b.querySelector('input'); }
  if (premier) { dis('Merci d’indiquer votre prénom, votre nom et une réponse pour chaque événement.'); premier.focus(); return; }
  if (!SCRIPT_URL && !APERCU) { dis('Le formulaire n’est pas encore relié à Google Sheet : ajoutez le lien dans js/config.js.'); return; }
  bEnv.disabled = true; bEnv.textContent = 'Envoi en cours…';
  const arret = new AbortController(), minuteur = setTimeout(() => arret.abort(), 25000);
  try {
    if (!APERCU) {   // text/plain : Google renvoie sa réponse, on sait si la ligne est vraiment écrite
      const r = await fetch(SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: arret.signal, body: JSON.stringify({ nom: $('nom').value.trim(), prenom: $('prenom').value.trim(), mairie: nb('mairie'), henne: nb('henne'), houppa: nb('houppa'), message: $('msg').value.trim() }) });
      const d = await r.json(); if (d.status !== 'ok') throw new Error(d.detail);
    }
    const vient = nb('mairie') + nb('henne') + nb('houppa') > 0;
    if (!vient) { $('ok-t').textContent = 'Votre réponse a bien été reçue. Vous allez nous manquer.'; $('verre').hidden = true; }
    if (APERCU) $('ok-t').insertAdjacentHTML('beforeend', '<br><small>(aperçu : rien n’est enregistré)</small>');
    f.hidden = true; $('ok').hidden = false; $('ok').focus({ preventScroll: true }); $('ok').scrollIntoView({ block: 'center', behavior: CALME ? 'auto' : 'smooth' }); if (vient) feux(4);
  } catch (err) { dis('Votre réponse n’a pas pu être envoyée. Vérifiez votre connexion et réessayez.'); }
  finally { clearTimeout(minuteur); bEnv.disabled = false; bEnv.textContent = 'Envoyer ma réponse'; }
});

/* ── Le verre brisé ── */
$('verre').addEventListener('click', () => {
  const b = $('verre'), r = b.querySelector('img').getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height * .4;
  if (!CALME) {
    for (let i = 0; i < 60; i++) { const s = R(5, 19); eclats.push({ x: X + R(-45, 45), y: Y + R(-90, 100), vx: R(-440, 440), vy: R(-600, -60), r: R(0, 6), vr: R(-12, 12), t: 0, c: ['rgba(255,255,255,.88)', 'rgba(217,194,236,.88)', 'rgba(255,217,143,.85)', 'rgba(142,58,122,.7)'][i % 4], p: [[-s, R(-s, 0)], [R(0, s), -s], [s * .8, s * .6]] }); }
    $('main').classList.add('seisme'); setTimeout(() => $('main').classList.remove('seisme'), 520); if (navigator.vibrate) navigator.vibrate([60, 40, 120]); feux(14); jaillir(X, Y, PETIT ? 40 : 80);
  }
  b.hidden = true; $('mazal').hidden = false;
});
})();
