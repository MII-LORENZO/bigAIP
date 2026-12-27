import { feature, mesh } from 'topojson-client';

const $ = (s) => document.querySelector(s);
const el = (tag, attr = {}, ...figli) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...figli.filter((f) => f != null && f !== false));
  return n;
};

const COLORI = {
  verde: { lunga: 'Pubblico, senza registrazione', corta: 'Libero', frase: 'Pubblico, senza registrazione' },
  blu: {
    lunga: 'Pubblico e gratuito, con registrazione',
    corta: 'Con account',
    frase: 'Pubblico e gratuito, con registrazione',
  },
  arancione: {
    lunga: 'In teoria gratuito, ma difficile da reperire',
    corta: 'Difficile',
    frase: 'In teoria gratuito, ma difficile da reperire',
  },
  rosso: {
    lunga: 'Difficile o impossibile da reperire',
    corta: 'Non si trova',
    frase: 'Difficile o impossibile da reperire',
  },
};
const ORDINE = Object.keys(COLORI);
const CAUSE = { guerra: 'guerra', 'a pagamento': 'a pagamento', 'non online': 'non è online' };
const ZONE = {
  Mondo: null,
  Europa: [-24, 34, 45, 71],
  'Medio Oriente': [32, 11, 64, 39],
  Asia: [60, -11, 150, 55],
  Africa: [-20, -36, 55, 38],
  'Nord e Centro America': [-150, 7, -52, 71],
  'Sud America': [-83, -56, -33, 13],
  Oceania: [112, -48, 224, 22],
};

/* ---------- Proiezione di Miller, 3600 unità = 360 gradi ---------- */
const W = 3600,
  R = W / (2 * Math.PI);
const X = (lon) => (lon + 180) * 10;
const Y = (lat) => -R * 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));
const Y0 = Y(84),
  Y1 = Y(-58);

const tela = $('#mappa'),
  ctx = tela.getContext('2d', { alpha: false });
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const telefono = matchMedia('(max-width: 820px), (max-height: 500px)');
let dati,
  perId = new Map(),
  livelli = {},
  punti = {},
  reticolo;
let vw = 0,
  vh = 0,
  dpr = 1,
  tema = {},
  trama = null;
const vista = { x: X(14), y: Y(28), k: 0.4 };
const attivi = new Set(ORDINE);
let scelto = null,
  sopra = null,
  rich = 0,
  anim = 0,
  inMoto = false,
  lento = false;

async function carica(nome) {
  const r = await fetch(nome, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${nome}: il server ha risposto ${r.status}`);
  const t = await r.text();
  try {
    return JSON.parse(t);
  } catch (e) {
    throw new Error(`${nome} contiene un errore di scrittura: ${e.message}`);
  }
}
function indirizzo(url) {
  try {
    history.replaceState(null, '', url);
  } catch {
    /* pagina incorniciata: l’indirizzo resta com’è */
  }
}
function avvisa(testo) {
  const a = $('#avviso');
  a.textContent = testo;
  a.hidden = false;
}

/* ---------- Geometrie ---------- */
function prepara(topo) {
  const g = topo.objects.p,
    fc = feature(topo, g).features;
  const forme = fc.map((f) => {
    const piena = new Path2D(),
      orlo = new Path2D();
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    const poligoni = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const p of poligoni)
      for (const anello of p) {
        let su = true,
          prima = null;
        anello.forEach(([lon, lat], i) => {
          const x = X(lon) + (lon > 179.99 ? 0.6 : lon < -179.99 ? -0.6 : 0),
            y = Y(Math.max(-85, Math.min(85, lat)));
          if (i) piena.lineTo(x, y);
          else piena.moveTo(x, y);
          // il bordo non segue il taglio a 180 gradi, che altrimenti si vedrebbe come una riga
          const taglio = prima && Math.abs(prima[0]) > 179.99 && Math.abs(lon) > 179.99;
          if (su || taglio) orlo.moveTo(x, y);
          else orlo.lineTo(x, y);
          su = false;
          prima = [lon, lat];
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        });
        piena.closePath();
      }
    return { id: f.id, piena, orlo, x0, y0, x1, y1 };
  });
  const confini = new Path2D();
  for (const linea of mesh(topo, g, (a, b) => a !== b).coordinates)
    linea.forEach(([lon, lat], i) => (i ? confini.lineTo(X(lon), Y(lat)) : confini.moveTo(X(lon), Y(lat))));
  return { forme, confini };
}
function creaReticolo() {
  const p = new Path2D();
  for (let l = -180; l < 180; l += 15) {
    p.moveTo(X(l), Y0 - 4000);
    p.lineTo(X(l), Y1 + 4000);
  }
  for (let l = -60; l <= 75; l += 15) {
    p.moveTo(0, Y(l));
    p.lineTo(W, Y(l));
  }
  return p;
}

/* ---------- Disegno ---------- */
function leggiTema() {
  const s = getComputedStyle(document.documentElement),
    v = (n) => s.getPropertyValue('--' + n).trim();
  tema = Object.fromEntries(
    ['mare', 'reticolo', 'terra', 'confine', 'inchiostro', 'alone', 'tratto', ...ORDINE].map((n) => [n, v(n)]),
  );
  const c = document.createElement('canvas'),
    n = 12;
  c.width = c.height = n;
  const q = c.getContext('2d');
  q.fillStyle = tema.rosso;
  q.fillRect(0, 0, n, n);
  q.strokeStyle = tema.tratto;
  q.lineWidth = 2;
  q.beginPath();
  for (const d of [-n, 0, n]) {
    q.moveTo(d, n);
    q.lineTo(d + n, 0);
  }
  q.stroke();
  trama = ctx.createPattern(c, 'repeat');
}
function misura() {
  vw = innerWidth;
  vh = innerHeight;
  dpr = Math.min(2, devicePixelRatio || 1);
  tela.width = Math.round(vw * dpr);
  tela.height = Math.round(vh * dpr);
  limita();
  chiedi();
}
const kMin = () => Math.min((telefono.matches ? vw : vw - $('#cartiglio').offsetWidth - 24) / W, vh / (Y1 - Y0));
/** Tiene la mappa nello schermo. Sul telefono conta solo la parte libera, tra la barra in alto e la scheda. */
function limita(v = vista) {
  v.k = Math.max(kMin(), Math.min(70, v.k));
  const a = telefono.matches ? libero() : { t: 0, b: vh };
  // il bordo nord del mondo non scende sotto a.t e quello sud non sale sopra a.b; se il mondo è più basso, sta al centro
  const min = Y0 + (vh / 2 - a.t) / v.k,
    max = Y1 + (vh / 2 - a.b) / v.k;
  v.y = min > max ? (min + max) / 2 : Math.max(min, Math.min(max, v.y));
}
const chiedi = () => {
  if (!rich) rich = requestAnimationFrame(disegna);
};
const copie = () => {
  const a = [],
    l = vw / 2 / vista.k;
  for (let n = Math.floor((vista.x - l) / W); n <= Math.floor((vista.x + l) / W); n++) a.push(n);
  return a;
};
const colore = (id) => {
  const p = perId.get(id);
  return p && attivi.has(p.colore) ? p.colore : null;
};

function disegna() {
  rich = 0;
  const t0 = performance.now(),
    k = vista.k;
  const L = livelli.alta && k > 0.42 && !(inMoto && lento) ? livelli.alta : livelli.bassa;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = tema.mare;
  ctx.fillRect(0, 0, vw, vh);
  if (!L) return;
  const segni = [],
    nomi = [];
  for (const n of copie()) {
    ctx.setTransform(k * dpr, 0, 0, k * dpr, (vw / 2 + (n * W - vista.x) * k) * dpr, (vh / 2 - vista.y * k) * dpr);
    ctx.lineWidth = 1 / k;
    ctx.strokeStyle = tema.reticolo;
    ctx.stroke(reticolo);
  }
  for (const n of copie()) {
    const ox = vw / 2 + (n * W - vista.x) * k,
      oy = vh / 2 - vista.y * k;
    const vx0 = -ox / k,
      vx1 = (vw - ox) / k,
      vy0 = -oy / k,
      vy1 = (vh - oy) / k;
    ctx.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr);
    trama.setTransform(new DOMMatrix().scale((1 / k / dpr) * Math.max(1, dpr / 1.5)));
    const vede = (f) => f.x1 >= vx0 && f.x0 <= vx1 && f.y1 >= vy0 && f.y0 <= vy1;
    for (const f of L.forme)
      if (vede(f)) {
        const c = colore(f.id);
        ctx.fillStyle = c === 'rosso' ? trama : c ? tema[c] : tema.terra;
        ctx.fill(f.piena, 'evenodd');
      }
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.min(1.4, 0.5 + k * 0.5) / k;
    ctx.strokeStyle = tema.confine;
    ctx.stroke(L.confini);
    for (const [id, w, c] of [
      [sopra !== scelto && sopra, 1.6, 'inchiostro'],
      [scelto, 6, 'confine'],
      [scelto, 2.6, 'inchiostro'],
    ]) {
      const f = id && L.forme.find((z) => z.id === id);
      if (f && vede(f)) {
        ctx.lineWidth = w / k;
        ctx.strokeStyle = tema[c];
        ctx.stroke(f.orlo);
      }
    }
    for (const id in punti) {
      const q = punti[id],
        px = ox + q.x * k,
        py = oy + q.y * k;
      if (px < -60 || px > vw + 60 || py < -30 || py > vh + 30) continue;
      const lw = q.w * k,
        lh = q.h * k,
        piccolo = Math.max(lw, lh) < 9;
      if (piccolo) segni.push({ id, px, py });
      nomi.push({ id, px, py, lw, lh, piccolo, peso: q.w * q.h });
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = raggio();
  for (const s of segni) {
    const c = colore(s.id);
    ctx.beginPath();
    ctx.arc(s.px, s.py, r, 0, 7);
    ctx.fillStyle = c ? tema[c] : tema.terra;
    ctx.fill();
    if (s.id === scelto) {
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = tema.confine;
      ctx.stroke();
      ctx.fill();
    }
    ctx.lineWidth = s.id === scelto ? 2.6 : 1.3;
    ctx.strokeStyle = s.id === scelto || s.id === sopra ? tema.inchiostro : tema.confine;
    ctx.stroke();
  }
  scrivi(nomi, r);
  const dt = performance.now() - t0;
  if (inMoto) lento = lento ? dt > 5 : dt > 16;
}
const raggio = () => Math.max(3, Math.min(6.5, 3 + Math.log2(vista.k / 0.28) * 1.1));

const larghezze = new Map();
function scrivi(nomi, r) {
  const messi = [];
  nomi.sort((a, b) => (b.id === scelto) - (a.id === scelto) || b.peso - a.peso);
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const n of nomi) {
    const p = perId.get(n.id);
    if (!p || !colore(n.id)) continue;
    const forte = n.id === scelto,
      dim = n.piccolo ? 12 : Math.max(11, Math.min(17, 9 + Math.sqrt(n.lw) * 0.55));
    const font = `${forte ? 700 : 400} ${dim | 0}px B612, "Segoe UI", system-ui, sans-serif`;
    const ch = font + p.nome;
    ctx.font = font;
    let w = larghezze.get(ch);
    if (w == null) larghezze.set(ch, (w = ctx.measureText(p.nome).width));
    if (!forte) {
      if (
        n.piccolo
          ? vista.k < 1.5
          : !((n.lw >= w * 0.82 && n.lh >= dim * 1.05) || (n.lw >= w * 0.42 && n.lh >= dim * 2.4))
      )
        continue;
    }
    const x = n.piccolo ? n.px + r + 5 : n.px - w / 2,
      q = { x0: x - 3, x1: x + w + 3, y0: n.py - dim * 0.62, y1: n.py + dim * 0.62 };
    if (messi.some((m) => m.x0 < q.x1 && m.x1 > q.x0 && m.y0 < q.y1 && m.y1 > q.y0)) continue;
    messi.push(q);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = tema.alone;
    ctx.strokeText(p.nome, x, n.py);
    ctx.fillStyle = tema.inchiostro;
    ctx.fillText(p.nome, x, n.py);
  }
}

/* ---------- Cosa c'è sotto il dito o il mouse ---------- */
function trova(mx, my, tocco) {
  const k = vista.k;
  let vicino = null,
    d0 = 1e9;
  for (const n of copie()) {
    const ox = vw / 2 + (n * W - vista.x) * k,
      oy = vh / 2 - vista.y * k;
    for (const id in punti) {
      const q = punti[id];
      if (Math.max(q.w, q.h) * k >= 9) continue;
      const d = Math.hypot(ox + q.x * k - mx, oy + q.y * k - my);
      if (d < d0) {
        d0 = d;
        vicino = id;
      }
    }
  }
  if (d0 <= raggio() + (tocco ? 7 : 3)) return vicino;
  const L = livelli.alta || livelli.bassa;
  if (!L) return null;
  const wy = (my - vh / 2) / k + vista.y;
  let wx = ((mx - vw / 2) / k + vista.x) % W;
  if (wx < 0) wx += W;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const f of L.forme)
    if (
      f.id !== '-' &&
      wx >= f.x0 &&
      wx <= f.x1 &&
      wy >= f.y0 &&
      wy <= f.y1 &&
      ctx.isPointInPath(f.piena, wx, wy, 'evenodd')
    )
      return f.id;
  return d0 <= (tocco ? 24 : 9) ? vicino : null;
}

/* ---------- Movimento ---------- */
function libero() {
  const a = { l: 0, t: 0, r: vw, b: vh - 60 },
    c = $('#cartiglio').getBoundingClientRect(),
    s = $('#scheda'),
    e = $('#elenco');
  if (telefono.matches) {
    a.t = c.bottom;
    a.b = vh - 92;
  } else a.l = (e.hidden ? c : e.getBoundingClientRect()).right;
  if (!s.hidden) {
    const q = s.getBoundingClientRect();
    if (q.width > vw * 0.7) a.b = q.top;
    else a.r = q.left;
  } // sotto sul telefono, di lato altrove
  if (a.b - a.t < 110) a.b = a.t + 110;
  if (a.r - a.l < 200) {
    a.l = 0;
    a.r = vw;
  }
  return a;
}
/** Porta un punto al centro della parte libera dello schermo. */
function vola(x, y, k) {
  k = Math.max(kMin(), Math.min(70, k));
  const a = libero();
  x -= ((a.l + a.r) / 2 - vw / 2) / k;
  y -= ((a.t + a.b) / 2 - vh / 2) / k;
  anima({ x: x + Math.round((vista.x - x) / W) * W, y, k });
}
function anima(meta) {
  limita(meta);
  cancelAnimationFrame(anim);
  anim = 0;
  if (calmo.matches) {
    Object.assign(vista, meta);
    return chiedi();
  }
  const da = { ...vista },
    t0 = performance.now(),
    T = 520,
    l0 = Math.log(da.k),
    l1 = Math.log(meta.k);
  const passo = (t) => {
    const u = Math.min(1, (t - t0) / T),
      e = 1 - Math.pow(1 - u, 3);
    inMoto = u < 1;
    vista.k = Math.exp(l0 + (l1 - l0) * e);
    // lo spostamento segue lo zoom, così la meta non scappa dallo schermo
    const f = Math.abs(l1 - l0) < 0.05 ? e : (1 / da.k - 1 / vista.k) / (1 / da.k - 1 / meta.k);
    vista.x = da.x + (meta.x - da.x) * f;
    vista.y = da.y + (meta.y - da.y) * f;
    disegna();
    anim = u < 1 ? requestAnimationFrame(passo) : 0;
    if (u >= 1) chiedi();
  };
  anim = requestAnimationFrame(passo);
}
function inquadra([lo0, la0, lo1, la1], max = 26, parte = 0.86) {
  const a = libero(),
    x0 = X(lo0),
    x1 = X(lo1),
    y0 = Y(la1),
    y1 = Y(la0);
  vola(
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    Math.min(((a.r - a.l) * parte) / (x1 - x0), ((a.b - a.t) * parte) / (y1 - y0), max),
  );
}
function scala(f, mx = vw / 2, my = vh / 2) {
  const k0 = vista.k;
  vista.k = Math.max(kMin(), Math.min(70, k0 * f));
  const d = 1 / k0 - 1 / vista.k;
  vista.x += (mx - vw / 2) * d;
  vista.y += (my - vh / 2) * d;
  limita();
  chiedi();
}
function comandi() {
  const dita = new Map();
  let base = null,
    mosso = 0,
    vx = 0,
    vy = 0,
    tp = 0,
    doppio = -1e9;
  const ferma = () => {
    cancelAnimationFrame(anim);
    anim = 0;
  };
  tela.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    ferma();
    tela.setPointerCapture(e.pointerId);
    dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dita.size === 1) mosso = 0;
    base = null;
    vx = vy = 0;
    tp = e.timeStamp;
  });
  tela.addEventListener('pointermove', (e) => {
    const d = dita.get(e.pointerId);
    if (!d) {
      if (e.pointerType === 'mouse') passa(e);
      return;
    }
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    mosso += Math.hypot(dx, dy);
    if (dita.size === 1) {
      if (mosso < 5) return;
      inMoto = true;
      tela.classList.add('sposta');
      fumetto(null);
      vista.x -= dx / vista.k;
      vista.y -= dy / vista.k;
      const dt = Math.max(1, e.timeStamp - tp);
      tp = e.timeStamp;
      vx = vx * 0.6 + (dx / dt) * 0.4;
      vy = vy * 0.6 + (dy / dt) * 0.4;
      limita();
      chiedi();
    } else if (dita.size === 2) {
      const [p, q] = [...dita.values()],
        m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) };
      if (base) {
        inMoto = true;
        vista.x -= (m.x - base.x) / vista.k;
        vista.y -= (m.y - base.y) / vista.k;
        scala(m.d / base.d, m.x, m.y);
      }
      base = m;
      mosso = 99;
    }
  });
  const su = (e) => {
    if (!dita.delete(e.pointerId)) return;
    base = null;
    tela.classList.remove('sposta');
    if (dita.size) return;
    inMoto = false;
    if (e.type === 'pointerup' && mosso < 8) {
      const tocco = e.pointerType !== 'mouse';
      if (e.timeStamp - doppio < 300) {
        doppio = -1e9;
        scala(2, e.clientX, e.clientY);
        return;
      }
      doppio = e.timeStamp;
      const id = trova(e.clientX, e.clientY, tocco);
      if (id) apri(id);
      else chiudi();
    } else if (
      e.type === 'pointerup' &&
      mosso < 90000 &&
      !calmo.matches &&
      e.timeStamp - tp < 60 &&
      Math.hypot(vx, vy) > 0.15
    ) {
      let t = performance.now();
      const scivola = (n) => {
        const dt = n - t;
        t = n;
        vista.x -= (vx * dt) / vista.k;
        vista.y -= (vy * dt) / vista.k;
        const f = Math.pow(0.995, dt);
        vx *= f;
        vy *= f;
        limita();
        inMoto = Math.hypot(vx, vy) > 0.02;
        disegna();
        anim = inMoto ? requestAnimationFrame(scivola) : 0;
        if (!inMoto) chiedi();
      };
      anim = requestAnimationFrame(scivola);
    }
    chiedi();
  };
  tela.addEventListener('pointerup', su);
  tela.addEventListener('pointercancel', su);
  tela.addEventListener('pointerleave', () => {
    sopra = null;
    fumetto(null);
    chiedi();
  });
  let quieta;
  tela.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      ferma();
      inMoto = true;
      clearTimeout(quieta);
      quieta = setTimeout(() => {
        inMoto = false;
        chiedi();
      }, 140);
      scala(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY);
      passa(e);
    },
    { passive: false },
  );
  tela.addEventListener('keydown', (e) => {
    const s = 90 / vista.k,
      m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (m) {
      vista.x += m[0];
      vista.y += m[1];
      limita();
      chiedi();
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=') scala(1.5);
    else if (e.key === '-') scala(1 / 1.5);
  });
  $('#zoom').addEventListener('click', (e) => {
    const f = e.target.dataset.zoom;
    if (f) {
      const a = libero(),
        mx = (a.l + a.r) / 2,
        my = (a.t + a.b) / 2;
      scala(+f, mx, my);
    }
  });
}
function passa(e) {
  const id = trova(e.clientX, e.clientY, false);
  if (id !== sopra) {
    sopra = id;
    chiedi();
  }
  tela.classList.toggle('sopra', !!id);
  fumetto(id, e.clientX, e.clientY);
}
function fumetto(id, x, y) {
  const f = $('#fumetto'),
    p = id && perId.get(id);
  if (!p || telefono.matches) {
    f.hidden = true;
    return;
  }
  if (f.dataset.id !== id) {
    f.dataset.id = id;
    f.replaceChildren(el('b', {}, p.nome), COLORI[p.colore].frase);
  }
  f.hidden = false;
  const w = f.offsetWidth,
    h = f.offsetHeight;
  f.style.transform = `translate(${Math.min(vw - w - 8, x + 14)}px,${y + 18 + h > vh ? y - h - 12 : y + 18}px)`;
}

/* ---------- Scheda ---------- */
function controllo(p) {
  if (!p.link.length) return 'Nessun sito ufficiale trovato.';
  return (
    {
      aperto: `Sito aperto e controllato il ${dati.dati_del}.`,
      elenco: 'Link preso dagli elenchi di EUROCONTROL ed Embry-Riddle, non ancora provato.',
      muto: `Al controllo del ${dati.dati_del} il sito non rispondeva o bloccava l’accesso.`,
    }[p.controllo] || ''
  );
}
const blocco = (titolo, testo) => testo && el('div', { class: 'blocco' }, el('h3', {}, titolo), el('p', {}, testo));
function apri(id, { vai = false, fuoco = false } = {}) {
  const p = perId.get(id);
  if (!p) return;
  scelto = id;
  fumetto(null);
  const s = $('#scheda');
  s.className = p.colore;
  s.replaceChildren(
    el(
      'div',
      { class: 'capo' },
      el('span', { class: 'tacca' }),
      el('div', {}, el('h2', { id: 'nome-paese', tabindex: '-1' }, p.nome), el('p', {}, p.ente)),
      el('button', { type: 'button', onclick: () => chiudi(true) }, 'Chiudi'),
    ),
    el(
      'div',
      { class: 'corpo' },
      el('p', { class: 'stato' }, COLORI[p.colore].frase + (p.causa ? ` (${CAUSE[p.causa] || p.causa})` : '')),
      p.colore === 'rosso' && blocco('Perché è in rosso', p.motivo),
      p.colore === 'rosso' && blocco('Come recuperare le informazioni', p.come),
      p.link.length > 0 &&
        el(
          'div',
          { class: 'collegamenti' },
          ...p.link.map((l, i) =>
            el(
              'a',
              {
                href: l.url,
                target: '_blank',
                rel: 'noopener noreferrer',
                class: !i && p.colore !== 'rosso' && 'primo',
              },
              (i || p.colore === 'rosso' ? '' : 'Apri ') + l.testo,
            ),
          ),
        ),
      p.colore !== 'rosso' && blocco('Come recuperarlo', p.come),
      blocco('Da sapere', p.nota),
      el('p', { class: 'controllo' }, controllo(p)),
    ),
  );
  s.hidden = false;
  $('#scheda .corpo').scrollTop = 0;
  if (location.hash !== '#' + id) indirizzo('#' + id);
  const q = punti[id];
  if (vai) inquadra(q.vista, 9, telefono.matches ? 0.8 : 0.5);
  else if (telefono.matches) {
    const a = libero(),
      py = vh / 2 + (q.y - vista.y) * vista.k;
    if (py > a.b - 30 || py < a.t + 20) {
      let x = vista.x;
      vola(x, q.y, vista.k);
    }
  }
  if (fuoco) $('#nome-paese').focus({ preventScroll: true });
  chiedi();
}
function chiudi(ridai) {
  if (!scelto) return;
  scelto = null;
  $('#scheda').hidden = true;
  indirizzo(location.pathname + location.search);
  if (ridai === true) ($('#elenco').hidden ? tela : $('#titolo-elenco')).focus({ preventScroll: true });
  // sul telefono la scheda libera spazio: la mappa torna al suo posto
  if (telefono.matches) anima({ ...vista });
  else chiedi();
}

/* ---------- Elenco, ricerca, legenda ---------- */
const striscia = (p, fai, attr = {}) =>
  el(
    'button',
    { type: 'button', class: 'striscia ' + p.colore, 'data-id': p.id, onclick: () => fai(p.id), ...attr },
    el('span', { class: 'tacca' }),
    el(
      'span',
      {},
      el('b', {}, p.nome),
      el('small', {}, COLORI[p.colore].frase + (p.causa ? ` (${CAUSE[p.causa] || p.causa})` : '')),
    ),
  );
function riempiElenco() {
  const zone = [...new Set([...Object.keys(ZONE).slice(1), ...dati.paesi.map((p) => p.area)])],
    c = $('#strisce');
  c.replaceChildren();
  for (const z of zone) {
    const qui = dati.paesi.filter((p) => p.area === z && attivi.has(p.colore));
    if (qui.length)
      c.append(
        el('h3', {}, `${z} (${qui.length})`),
        el(
          'ul',
          {},
          ...qui.map((p) =>
            el(
              'li',
              {},
              striscia(p, (id) => apri(id, { vai: true, fuoco: true })),
            ),
          ),
        ),
      );
  }
  if (!c.children.length) c.append(el('p', {}, 'Tutti i colori sono nascosti. Riattivane almeno uno nella legenda.'));
}
const piano = (t) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/ø/gi, 'o')
    .replace(/æ/gi, 'ae')
    .toLowerCase()
    .trim();
function ricerca() {
  const c = $('#cerca'),
    t = $('#trovati');
  let att = -1;
  const mostra = (si) => {
    t.hidden = !si;
    c.setAttribute('aria-expanded', String(si));
  };
  const segna = (n) => {
    const o = [...t.querySelectorAll('.striscia')];
    if (!o.length) return;
    att = (n + o.length) % o.length;
    o.forEach((b, i) => b.setAttribute('aria-selected', String(i === att)));
    o[att].scrollIntoView({ block: 'nearest' });
    c.setAttribute('aria-activedescendant', o[att].id);
  };
  const vai = (id) => {
    mostra(false);
    c.value = '';
    c.blur();
    apri(id, { vai: true, fuoco: true });
  };
  const cerca = () => {
    const q = piano(c.value);
    att = -1;
    c.removeAttribute('aria-activedescendant');
    if (!q) return mostra(false);
    const voto = (p) => {
      const n = piano(p.nome),
        a = piano(p.cerca || '');
      return n.startsWith(q)
        ? 0
        : (' ' + n).includes(' ' + q)
          ? 1
          : p.id.toLowerCase() === q
            ? 1
            : (' ' + a).includes(' ' + q)
              ? 2
              : q.length > 2 && n.includes(q)
                ? 3
                : 9;
    };
    const r = dati.paesi
      .map((p) => [voto(p), p])
      .filter((x) => x[0] < 9)
      .sort((x, y) => x[0] - y[0])
      .slice(0, 8);
    t.replaceChildren(
      ...(r.length
        ? r.map(([, p], i) =>
            striscia(p, vai, { role: 'option', id: 'op' + i, tabindex: '-1', 'aria-selected': 'false' }),
          )
        : [el('p', {}, `Nessun Paese per «${c.value.trim()}». Prova con il nome in italiano.`)]),
    );
    mostra(true);
    if (r.length) segna(0);
  };
  c.addEventListener('input', cerca);
  c.addEventListener('focus', () => c.value && cerca());
  c.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      segna(att + 1);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      segna(att - 1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      const b = t.querySelectorAll('.striscia')[att];
      if (b && !t.hidden) vai(b.dataset.id);
    } else if (e.key === 'Escape') {
      if (!t.hidden) {
        mostra(false);
        e.stopPropagation();
      }
    }
  });
  t.addEventListener('pointerdown', (e) => e.preventDefault());
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.ricerca')) mostra(false);
  });
}
function legenda() {
  const c = $('#legenda');
  for (const k of ORDINE) {
    const n = dati.paesi.filter((p) => p.colore === k).length,
      v = COLORI[k];
    c.append(
      el(
        'button',
        {
          type: 'button',
          class: k,
          'aria-pressed': 'true',
          'aria-label': `${v.lunga}: ${n}`,
          onclick: (e) => {
            const b = e.currentTarget,
              si = !attivi.has(k);
            si ? attivi.add(k) : attivi.delete(k);
            b.setAttribute('aria-pressed', String(si));
            riempiElenco();
            chiedi();
          },
        },
        el('span', { class: 'tacca' }),
        el('span', { class: 'voce' }, el('span', { class: 'lunga' }, v.lunga), el('span', { class: 'corta' }, v.corta)),
        el('span', { class: 'numero' }, String(n)),
      ),
    );
  }
}
function elenco(si) {
  $('#elenco').hidden = !si;
  $('#cartiglio').inert = si && !telefono.matches;
  if (si) $('#titolo-elenco').focus({ preventScroll: true });
  else $('#apri-elenco').focus({ preventScroll: true });
}

async function avvia() {
  leggiTema();
  reticolo = creaReticolo();
  let bassa;
  try {
    [dati, bassa] = await Promise.all([carica('aip.json'), carica('mappa-bassa.json')]);
  } catch (e) {
    return avvisa(`La mappa non si carica. ${e.message}`);
  }
  if (!Array.isArray(dati.paesi)) return avvisa('La mappa non si carica. In aip.json manca l’elenco «paesi».');
  const strani = [];
  for (const p of dati.paesi) {
    p.link = Array.isArray(p.link) ? p.link.filter((l) => l && /^https?:\/\//i.test(l.url)) : [];
    if (!COLORI[p.colore]) {
      strani.push(`${p.nome || p.id}: «${p.colore}»`);
      p.colore = 'arancione';
    }
    perId.set(p.id, p);
  }
  if (strani.length) {
    avvisa(`Colore non valido in aip.json, mostrato come arancione. ${strani.join('; ')}.`);
  }
  for (const [id, [lo, la, w, h, a, b, c, d]] of Object.entries(bassa.punti))
    punti[id] = { x: X(lo), y: Y(la), w: w * 10, h: Y(la - h / 2) - Y(la + h / 2), vista: [a, b, c, d] };
  livelli.bassa = prepara(bassa);
  $('#versione').textContent = dati.versione || '';
  const conta = (t) => dati.paesi.filter((p) => p.link.length && p.controllo === t).length;
  $('#origine').textContent =
    `${dati.paesi.length} schede, dati del ${dati.dati_del}. In ${conta('aperto')} il sito è stato aperto e controllato. In ${conta('elenco')} il link viene dagli elenchi di EUROCONTROL e dell’università aeronautica Embry-Riddle ed è ancora da provare. In ${conta('muto')} il sito non rispondeva. Lo trovi scritto in fondo a ogni scheda.`;
  legenda();
  riempiElenco();
  ricerca();
  comandi();
  for (const [nome, v] of Object.entries(ZONE))
    $('#zone').append(
      el(
        'button',
        {
          type: 'button',
          onclick: () => {
            if (v) inquadra(v);
            else vola(X(11), (Y0 + Y1) / 2, kMin());
          },
        },
        nome,
      ),
    );
  $('#apri-elenco').addEventListener('click', () => elenco(true));
  $('#chiudi-elenco').addEventListener('click', () => elenco(false));
  for (const b of ['#apri-info', '#info-telefono']) $(b).addEventListener('click', () => $('#info').showModal());
  $('#info').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('#info').open) return;
    if (scelto) chiudi(true);
    else if (!$('#elenco').hidden) elenco(false);
  });
  addEventListener('resize', misura);
  const cambiaTema = () => {
    leggiTema();
    chiedi();
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', cambiaTema);
  new MutationObserver(cambiaTema).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  misura();
  if (telefono.matches) Object.assign(vista, { x: X(14), y: Y(36), k: Math.max(kMin(), (vh * 0.74) / (Y1 - Y0)) });
  else {
    const k = kMin(),
      a = libero();
    Object.assign(vista, { x: X(11) - ((a.l + a.r) / 2 - vw / 2) / k, y: (Y0 + Y1) / 2, k });
  }
  limita();
  chiedi();
  document.fonts.load('400 14px B612').then(() => {
    larghezze.clear();
    chiedi();
  });
  const daHash = () => {
    const id = decodeURIComponent(location.hash.slice(1)).toUpperCase();
    if (id && id !== scelto && perId.has(id)) apri(id, { vai: true });
  };
  daHash();
  addEventListener('hashchange', daHash);
  try {
    livelli.alta = prepara(await carica('mappa-alta.json'));
    chiedi();
  } catch {
    /* resta la mappa semplificata */
  }
}
avvia();
if (PROVA)
  window.bigaipProva = {
    vista,
    punti,
    trova,
    X,
    Y,
    stato: () => ({ scelto, k: vista.k, alta: !!livelli.alta, lento }),
  };
