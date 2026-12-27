// Il mappamondo: proiezione ortografica disegnata su un canvas, senza librerie.
//
// Ogni punto dei confini diventa un vettore sulla sfera. A ogni fotogramma si proietta sul piano dello
// schermo; chi sta dietro finisce fuori dal disco, che poi ritaglia tutto. Il nord resta sempre in alto.

const RAD = Math.PI / 180;
const limita = (v, min, max) => Math.max(min, Math.min(max, v));
const giro = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;

/* ---------- Dai file TopoJSON ai vettori ---------- */
function prepara(topo) {
  const [sx, sy] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;
  const punti = []; // x, y, z di tutti gli archi in fila
  const inizio = [0];
  const taglio = []; // 1 se il tratto che arriva al punto corre lungo i 180 gradi
  const gradi = topo.arcs.map((arco) => {
    let x = 0;
    let y = 0;
    let prima = null;
    const linea = arco.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]);
    for (const [lon, lat] of linea) {
      const lungoIlTaglio = !!prima && Math.abs(prima[0]) > 179.99 && Math.abs(lon) > 179.99;
      // un confine dritto sulla carta segue i paralleli: sulla sfera servono punti intermedi
      const passi = prima ? Math.ceil(Math.max(Math.abs(lon - prima[0]), Math.abs(lat - prima[1])) / 2) || 1 : 1;
      for (let i = 1; i <= passi; i++) {
        const a = (prima ? prima[0] + ((lon - prima[0]) * i) / passi : lon) * RAD;
        const b = (prima ? prima[1] + ((lat - prima[1]) * i) / passi : lat) * RAD;
        punti.push(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b));
        taglio.push(lungoIlTaglio ? 1 : 0);
      }
      prima = [lon, lat];
    }
    inizio.push(punti.length / 3);
    return linea;
  });

  const usi = topo.arcs.map(() => new Set());
  const paesi = topo.objects.p.geometries.map((g) => {
    const poligoni = (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((anelli) => {
      for (const anello of anelli) for (const i of anello) usi[i < 0 ? ~i : i].add(g.id);
      // calotta che contiene il poligono: serve a scartare subito quello che non si vede
      let cx = 0;
      let cy = 0;
      let cz = 0;
      const visita = (fai) => {
        for (const i of anelli[0]) {
          const n = i < 0 ? ~i : i;
          for (let k = inizio[n]; k < inizio[n + 1]; k++) fai(punti[3 * k], punti[3 * k + 1], punti[3 * k + 2]);
        }
      };
      visita((x, y, z) => ((cx += x), (cy += y), (cz += z)));
      const m = Math.hypot(cx, cy, cz) || 1;
      const centro = [cx / m, cy / m, cz / m];
      let coseno = 1;
      visita((x, y, z) => (coseno = Math.min(coseno, x * centro[0] + y * centro[1] + z * centro[2])));
      // in gradi, per sapere che cosa c'è sotto il dito
      const piani = anelli.map((anello) =>
        anello.flatMap((i, n) => {
          const linea = i < 0 ? [...gradi[~i]].reverse() : gradi[i];
          return n ? linea.slice(1) : linea;
        }),
      );
      const riquadro = [180, 90, -180, -90];
      for (const [lon, lat] of piani[0]) {
        riquadro[0] = Math.min(riquadro[0], lon);
        riquadro[1] = Math.min(riquadro[1], lat);
        riquadro[2] = Math.max(riquadro[2], lon);
        riquadro[3] = Math.max(riquadro[3], lat);
      }
      return { anelli, centro, raggio: Math.acos(limita(coseno, -1, 1)), piani, riquadro };
    });
    return { id: g.id, poligoni };
  });
  return {
    paesi,
    punti: Float64Array.from(punti),
    inizio,
    taglio: Uint8Array.from(taglio),
    confini: usi.flatMap((u, i) => (u.size > 1 ? [i] : [])),
    px: new Float32Array(punti.length / 3),
    py: new Float32Array(punti.length / 3),
    fatto: new Uint32Array(topo.arcs.length),
  };
}

function dentro(lon, lat, anelli) {
  let si = false;
  for (const a of anelli) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const [xi, yi] = a[i];
      const [xj, yj] = a[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) si = !si;
    }
  }
  return si;
}

export function creaGlobo({ tela, colore, nome, clic, sopra: avvisaSopra, cambio }) {
  const ctx = tela.getContext('2d', { alpha: false });
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const vista = { lon: 12, lat: 28, r: 300 };
  const livelli = {};
  let luoghi = {};
  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let tema = {};
  let trama = null;
  let scelto = null;
  let sopra = null;
  let richiesta = 0;
  let anim = 0;
  let inMoto = false;
  let lento = false; // vero se il dispositivo non sta dietro al movimento
  let fotogrammi = 0;
  let inRitardo = 0;
  let fitto = 0; // pixel veri per ogni pixel della pagina nella tela di adesso
  let salto = 0.5; // punti più vicini di così, in pixel, si saltano
  let ombra = null; // l'ombreggiatura del globo, disegnata una volta sola
  const timbri = new Map(); // nomi e puntini già disegnati
  let numero = 0; // numero del fotogramma: dice quali archi sono già proiettati
  let base = null; // est, nord e fuori: gli assi dello schermo visti dalla sfera

  /* ---------- Misure e proiezione ---------- */
  const ghiera = () => (Math.min(vw, vh) < 420 ? 20 : 30);
  const intero = () => Math.max(60, Math.min(vw, vh) / 2 - ghiera() - 16);
  const massimo = () => intero() * 90;
  const entro = (r) => limita(r, intero(), massimo());

  function orienta() {
    const a = vista.lon * RAD;
    const b = vista.lat * RAD;
    const [sa, ca, sb, cb] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];
    base = { e: [-sa, ca, 0], n: [-sb * ca, -sb * sa, cb], u: [cb * ca, cb * sa, sb] };
  }
  const su = (v, p) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2];
  const vettore = (lon, lat) => {
    const c = Math.cos(lat * RAD);
    return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  };
  /** Posizione sullo schermo di un punto della sfera; `z` è negativo se sta dietro. */
  function proietta(p) {
    return { x: vw / 2 + vista.r * su(base.e, p), y: vh / 2 - vista.r * su(base.n, p), z: su(base.u, p) };
  }
  function inversa(mx, my) {
    const x = (mx - vw / 2) / vista.r;
    const y = (vh / 2 - my) / vista.r;
    const q = 1 - x * x - y * y;
    if (q < 0) return null;
    const z = Math.sqrt(q);
    const { e, n, u } = base;
    const p = [0, 1, 2].map((i) => x * e[i] + y * n[i] + z * u[i]);
    return [Math.atan2(p[1], p[0]) / RAD, Math.asin(limita(p[2], -1, 1)) / RAD];
  }

  function proiettaArco(L, i) {
    if (L.fatto[i] === numero) return;
    L.fatto[i] = numero;
    const { e, n, u } = base;
    const { punti: P, px, py } = L;
    const cx = vw / 2;
    const cy = vh / 2;
    for (let k = L.inizio[i], fine = L.inizio[i + 1]; k < fine; k++) {
      const x = P[3 * k];
      const y = P[3 * k + 1];
      const z = P[3 * k + 2];
      let a = e[0] * x + e[1] * y;
      let b = n[0] * x + n[1] * y + n[2] * z;
      if (u[0] * x + u[1] * y + u[2] * z < 0) {
        // dietro: si allontana dal bordo invece di tornare verso il centro, così il ritaglio è esatto
        const m = Math.hypot(a, b) || 1e-9;
        a *= (2 - m) / m;
        b *= (2 - m) / m;
      }
      px[k] = cx + a * vista.r;
      py[k] = cy - b * vista.r;
    }
  }
  /** Traccia una fila di archi. Senza `chiuso` salta i tratti lungo i 180 gradi, che non sono confini. */
  function traccia(L, archi, chiuso) {
    let ux = NaN;
    let uy = NaN;
    archi.forEach((i, n) => {
      const indietro = i < 0;
      const a = indietro ? ~i : i;
      proiettaArco(L, a);
      const da = L.inizio[a];
      const fine = L.inizio[a + 1] - 1;
      const quanti = fine - da;
      for (let j = n ? 1 : 0; j <= quanti; j++) {
        const k = indietro ? fine - j : da + j;
        const x = L.px[k];
        const y = L.py[k];
        const salta = !chiuso && j && L.taglio[indietro ? k + 1 : k];
        if (ux !== ux || salta) ctx.moveTo(x, y);
        // i punti che cadono sullo stesso pixel non servono
        else if (j < quanti && Math.abs(x - ux) + Math.abs(y - uy) < salto) continue;
        else ctx.lineTo(x, y);
        ux = x;
        uy = y;
      }
    });
    if (chiuso) ctx.closePath();
  }

  /* ---------- Disegno ---------- */
  function leggiTema() {
    const s = getComputedStyle(document.documentElement);
    const nomi = 'sfondo mare reticolo terra confine inchiostro alone ombra tratto ghiera verde blu arancione rosso';
    tema = Object.fromEntries(nomi.split(' ').map((n) => [n, s.getPropertyValue('--' + n).trim()]));
    const c = document.createElement('canvas');
    const n = (c.width = c.height = 12);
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
    // la luce arriva da sinistra in alto: il bordo più scuro dà il volume
    ombra = document.createElement('canvas');
    const m = (ombra.width = ombra.height = 256);
    const o = ombra.getContext('2d');
    const g = o.createRadialGradient(m * 0.34, m * 0.31, m * 0.175, m / 2, m / 2, m / 2);
    g.addColorStop(0, `rgba(${tema.ombra}, 0)`);
    g.addColorStop(0.7, `rgba(${tema.ombra}, .05)`);
    g.addColorStop(1, `rgba(${tema.ombra}, .32)`);
    o.fillStyle = g;
    o.fillRect(0, 0, m, m);
    timbri.clear();
    chiedi();
  }
  const chiedi = () => {
    if (!richiesta) richiesta = requestAnimationFrame(disegna);
  };

  function linea(punti) {
    let su = false;
    for (const p of punti) {
      const q = proietta(p);
      if (q.z < 0) su = false;
      else if (su) ctx.lineTo(q.x, q.y);
      else {
        ctx.moveTo(q.x, q.y);
        su = true;
      }
    }
  }
  function disegnaReticolo() {
    const passo = vista.r > intero() * 7 ? 5 : 15;
    // da vicino bastano le linee attorno al centro
    const ampio = Math.min(90, (Math.asin(Math.min(1, Math.hypot(vw, vh) / 2 / vista.r)) / RAD) * 1.1 + passo);
    ctx.beginPath();
    const fine = (2 * Math.acos(1 - 0.35 / vista.r)) / RAD;
    for (let lat = -90 + passo; lat < 90; lat += passo) {
      if (Math.abs(lat - vista.lat) > ampio) continue;
      const apre = Math.min(180, ampio / Math.max(0.05, Math.cos(limita(Math.abs(vista.lat) + ampio, 0, 89) * RAD)));
      const p = [];
      for (let l = -apre; l <= apre + 1e-6; l += fine) p.push(vettore(vista.lon + l, lat));
      linea(p);
    }
    for (let lon = -180; lon < 180; lon += passo) {
      const p = [];
      const da = Math.max(-90 + passo, vista.lat - ampio);
      const a = Math.min(90 - passo, vista.lat + ampio);
      for (let l = da; l <= a + 1e-6; l += fine) p.push(vettore(lon, l));
      linea(p);
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = tema.reticolo;
    ctx.stroke();
  }

  function disegna() {
    richiesta = 0;
    // su un dispositivo lento, durante il movimento si disegnano meno pixel
    const d = inMoto && lento ? 1 : dpr;
    if (d !== fitto) {
      fitto = d;
      tela.width = Math.round(vw * d);
      tela.height = Math.round(vh * d);
    }
    numero++;
    orienta();
    const r = vista.r;
    const cx = vw / 2;
    const cy = vh / 2;
    // in movimento bastano i confini semplificati: da lontano la differenza non si vede
    const veloce = inMoto && (lento || r * dpr < 1500);
    const L = livelli.alta && !veloce ? livelli.alta : livelli.bassa;
    salto = inMoto ? 1.2 : 0.7 / dpr;
    ctx.setTransform(fitto, 0, 0, fitto, 0, 0);
    ctx.fillStyle = tema.sfondo;
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fillStyle = tema.mare;
    ctx.fill();
    ctx.clip();
    disegnaReticolo();
    if (L) disegnaPaesi(L);
    // da vicino il bordo è fuori dallo schermo e l'ombra non serve
    if (r < Math.hypot(vw, vh) * 1.5) ctx.drawImage(ombra, cx - r, cy - r, 2 * r, 2 * r);
    ctx.restore();

    disegnaGhiera();
    if (L) disegnaNomi();
  }

  function disegnaPaesi(L) {
    const r = vista.r;
    const angolo = Math.hypot(vw, vh) / 2 < r ? Math.asin(Math.hypot(vw, vh) / 2 / r) : Math.PI / 2;
    const vede = (p) => Math.acos(limita(su(base.u, p.centro), -1, 1)) < angolo + p.raggio + 0.01;
    trama.setTransform(new DOMMatrix().scale(1 / Math.min(dpr, 1.5)));
    for (const f of L.paesi) {
      ctx.beginPath();
      let qualcosa = false;
      for (const p of f.poligoni) {
        if (!vede(p)) continue;
        qualcosa = true;
        for (const anello of p.anelli) traccia(L, anello, true);
      }
      if (!qualcosa) continue;
      const c = colore(f.id);
      ctx.fillStyle = c === 'rosso' ? trama : c ? tema[c] : tema.terra;
      ctx.fill('evenodd');
      // copre la cucitura lungo i 180 gradi
      if (f.id === 'RU' || f.id === 'FJ' || f.id === '-') {
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
      }
    }
    ctx.beginPath();
    for (const i of L.confini) traccia(L, [i], false);
    ctx.lineJoin = 'bevel';
    ctx.lineWidth = limita(0.6 + (r / intero() - 1) * 0.25, 0.6, 1.3);
    ctx.strokeStyle = tema.confine;
    ctx.stroke();
    for (const [id, w, c] of [
      [sopra !== scelto && sopra, 1.8, 'inchiostro'],
      [scelto, 6.5, 'confine'],
      [scelto, 2.8, 'inchiostro'],
    ]) {
      const f = id && L.paesi.find((z) => z.id === id);
      if (!f) continue;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const p of f.poligoni) if (vede(p)) for (const anello of p.anelli) traccia(L, anello, false);
      ctx.lineWidth = w;
      ctx.strokeStyle = tema[c];
      ctx.stroke();
    }
  }

  /** L'anello graduato attorno al globo: gira con lui e in basso indica la longitudine al centro. */
  function disegnaGhiera() {
    const g = ghiera();
    const dentroR = vista.r + 5;
    const fuoriR = dentroR + g;
    if (dentroR > Math.hypot(vw, vh) / 2) return;
    const cx = vw / 2;
    const cy = vh / 2;
    const punto = (a, raggio) => [cx + Math.cos(a) * raggio, cy + Math.sin(a) * raggio];
    ctx.beginPath();
    ctx.arc(cx, cy, fuoriR, 0, 2 * Math.PI);
    ctx.moveTo(cx + dentroR, cy);
    ctx.arc(cx, cy, dentroR, 0, 2 * Math.PI);
    ctx.fillStyle = tema.ghiera;
    ctx.fill('evenodd');
    ctx.strokeStyle = tema.inchiostro;
    for (const [passo, lungo, w] of [
      [5, 0.22, 1],
      [10, 0.36, 1],
      [30, 0.36, 2],
    ]) {
      ctx.beginPath();
      for (let lon = 0; lon < 360; lon += passo) {
        const a = Math.PI / 2 - (lon - vista.lon) * RAD;
        ctx.moveTo(...punto(a, dentroR));
        ctx.lineTo(...punto(a, dentroR + g * lungo));
      }
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.fillStyle = tema.inchiostro;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${g < 25 ? 9 : 12}px B612, sans-serif`;
    for (let lon = -150; lon <= 180; lon += 30) {
      const a = Math.PI / 2 - (lon - vista.lon) * RAD;
      const [x, y] = punto(a, dentroR + g * 0.69);
      ctx.save();
      ctx.translate(x, y);
      // le cifre restano leggibili: nella metà alta si girano
      ctx.rotate(Math.sin(a) > 0 ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(lon === 0 || lon === 180 ? String(Math.abs(lon)) : Math.abs(lon) + (lon > 0 ? 'E' : 'W'), 0, 0);
      ctx.restore();
    }
    // la tacca fissa di lettura
    ctx.beginPath();
    ctx.moveTo(cx, cy + fuoriR - 2);
    ctx.lineTo(cx - 6, cy + fuoriR + 8);
    ctx.lineTo(cx + 6, cy + fuoriR + 8);
    ctx.closePath();
    ctx.fillStyle = tema.inchiostro;
    ctx.fill();
    ctx.textAlign = 'left';
  }

  /** Nomi e puntini si disegnano una volta e poi si stampano: rifarli a ogni fotogramma costa troppo. */
  function stampa(chiave, w, h, x, y, fai) {
    let c = timbri.get(chiave);
    if (!c) {
      if (timbri.size > 400) timbri.clear();
      c = document.createElement('canvas');
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil(h * dpr);
      const q = c.getContext('2d');
      q.scale(dpr, dpr);
      q.translate(w / 2, h / 2);
      fai(q);
      timbri.set(chiave, c);
    }
    // su pixel interi, altrimenti il testo si sfoca
    const px = Math.round((x - w / 2) * dpr) / dpr;
    const py = Math.round((y - h / 2) * dpr) / dpr;
    ctx.drawImage(c, px, py, c.width / dpr, c.height / dpr);
  }
  const raggioPunto = () => Math.round(limita(2.8 + Math.log2(vista.r / intero()) * 1.1, 2.8, 6.5) * 4) / 4;
  const piccolo = (q) => Math.max(q.w, q.h) * RAD * vista.r < 9;
  function disegnaPunto(id, x, y, rp) {
    const c = colore(id);
    const forte = id === scelto;
    const lato = 2 * rp + 8;
    stampa(`${c}/${rp}/${forte ? 2 : id === sopra ? 1 : 0}`, lato, lato, x, y, (q) => {
      q.arc(0, 0, rp, 0, 2 * Math.PI);
      if (forte) {
        q.lineWidth = 6.5;
        q.strokeStyle = tema.confine;
        q.stroke();
      }
      q.fillStyle = c ? tema[c] : tema.terra;
      q.fill();
      q.lineWidth = forte ? 2.6 : 1.2;
      q.strokeStyle = forte || id === sopra ? tema.inchiostro : tema.confine;
      q.stroke();
    });
  }
  const larghezze = new Map();
  function disegnaNomi() {
    const rp = raggioPunto();
    const nomi = [];
    for (const id in luoghi) {
      const q = luoghi[id];
      const p = proietta(q.v);
      if (p.z < 0.06 || p.x < -60 || p.x > vw + 60 || p.y < -30 || p.y > vh + 30) continue;
      const punto = piccolo(q);
      // vicino al bordo la superficie è di scorcio: c'è meno posto per il nome
      const k = RAD * vista.r * (0.35 + 0.65 * p.z);
      nomi.push({ id, ...p, punto, lw: q.w * k, lh: q.h * k, peso: q.w * q.h });
      if (punto) disegnaPunto(id, p.x, p.y, rp);
    }
    const messi = [];
    nomi.sort((a, b) => (b.id === scelto) - (a.id === scelto) || b.peso - a.peso);
    for (const n of nomi) {
      const testo = nome(n.id);
      if (!testo || !colore(n.id)) continue;
      const forte = n.id === scelto;
      if (!forte && (n.z < 0.3 || (n.punto && vista.r < intero() * 2.6))) continue;
      const dim = (n.punto ? 12 : limita(9 + Math.sqrt(n.lw) * 0.55, 11, 17)) | 0;
      const font = `${forte ? 700 : 400} ${dim}px B612, "Segoe UI", system-ui, sans-serif`;
      const chiave = font + testo;
      let w = larghezze.get(chiave);
      if (w == null) {
        ctx.font = font;
        larghezze.set(chiave, (w = ctx.measureText(testo).width));
      }
      const ciSta = (n.lw >= w * 0.82 && n.lh >= dim * 1.05) || (n.lw >= w * 0.42 && n.lh >= dim * 2.4);
      if (!forte && !n.punto && !ciSta) continue;
      const x = n.punto ? n.x + rp + 5 + w / 2 : n.x;
      const q = { x0: x - w / 2 - 3, x1: x + w / 2 + 3, y0: n.y - dim * 0.62, y1: n.y + dim * 0.62 };
      if (messi.some((m) => m.x0 < q.x1 && m.x1 > q.x0 && m.y0 < q.y1 && m.y1 > q.y0)) continue;
      messi.push(q);
      stampa(chiave, w + 8, dim * 1.6 + 4, x, n.y, (t) => {
        t.font = font;
        t.textAlign = 'center';
        t.textBaseline = 'middle';
        t.lineJoin = 'round';
        t.lineWidth = 3.5;
        t.strokeStyle = tema.alone;
        t.strokeText(testo, 0, 0);
        t.fillStyle = tema.inchiostro;
        t.fillText(testo, 0, 0);
      });
    }
  }

  /* ---------- Che cosa c'è sotto il dito o il mouse ---------- */
  function trova(mx, my, tocco) {
    orienta();
    const punto = { id: null, d: 1e9 }; // il puntino più vicino
    const centro = { id: null, d: 1e9 }; // il centro di Paese più vicino, puntini compresi
    for (const id in luoghi) {
      const p = proietta(luoghi[id].v);
      if (p.z < 0.06) continue;
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < centro.d) Object.assign(centro, { id, d });
      if (d < punto.d && piccolo(luoghi[id])) Object.assign(punto, { id, d });
    }
    if (punto.d <= raggioPunto() + (tocco ? 7 : 3)) return punto.id;
    const qui = inversa(mx, my);
    const L = livelli.alta || livelli.bassa;
    if (!qui || !L) return null;
    const [lon, lat] = qui;
    for (const f of L.paesi) {
      if (f.id === '-') continue;
      for (const { riquadro: q, piani } of f.poligoni) {
        if (lon >= q[0] && lon <= q[2] && lat >= q[1] && lat <= q[3] && dentro(lon, lat, piani)) return f.id;
      }
    }
    // in mezzo al mare: vale il Paese che ha lì il suo centro, come gli arcipelaghi
    return centro.d <= (tocco ? 22 : 9) ? centro.id : null;
  }

  /* ---------- Movimento ---------- */
  const ferma = () => {
    cancelAnimationFrame(anim);
    anim = 0;
    inMoto = false;
  };
  function avvisaCambio() {
    cambio?.(vista.r > intero() * 1.12);
  }
  /** Durante un movimento continuo conta i fotogrammi in ritardo: se sono la maggioranza, il disegno si alleggerisce. */
  function cronometra(ms) {
    fotogrammi++;
    if (ms > 26) inRitardo++;
    if (fotogrammi < 20) return;
    if (inRitardo > 10) lento = true;
    fotogrammi = 0;
    inRitardo = 0;
  }
  /** Gira il globo e lo ingrandisce fino alla meta, lungo la via più breve. */
  function vola({ lon = vista.lon, lat = vista.lat, r = vista.r }, durata) {
    ferma();
    lat = limita(lat, -85, 85);
    r = entro(r);
    if (calmo.matches) {
      Object.assign(vista, { lon: giro(lon), lat, r });
      avvisaCambio();
      return chiedi();
    }
    const A = vettore(vista.lon, vista.lat);
    const B = vettore(lon, lat);
    const arco = Math.acos(limita(su(A, B), -1, 1));
    const l0 = Math.log(vista.r);
    const l1 = Math.log(r);
    // nei viaggi lunghi da vicino si alza un po', per far capire dove si va
    const alto = Math.max(0, Math.min(l0, l1) - Math.log(intero() * 1.2)) * Math.min(1, arco / 0.8);
    const T = durata ?? limita(480 + arco * 380 + Math.abs(l1 - l0) * 120, 480, 1300);
    const t0 = performance.now();
    let prima = t0;
    const passo = (t) => {
      cronometra(t - prima);
      prima = t;
      const w = limita((t - t0) / T, 0, 1);
      const e = w < 0.5 ? 4 * w ** 3 : 1 - (-2 * w + 2) ** 3 / 2;
      if (arco > 1e-6) {
        const s = Math.sin(arco) || 1e-9;
        const a = Math.sin((1 - e) * arco) / s;
        const b = Math.sin(e * arco) / s;
        const p = arco > 3.1 ? B : [0, 1, 2].map((i) => A[i] * a + B[i] * b);
        vista.lon = Math.atan2(p[1], p[0]) / RAD;
        vista.lat = limita(Math.asin(limita(p[2], -1, 1)) / RAD, -89, 89);
      }
      vista.r = Math.exp(l0 + (l1 - l0) * e - alto * Math.sin(Math.PI * e));
      inMoto = w < 1;
      if (w === 1) Object.assign(vista, { lon: giro(lon), lat, r });
      disegna();
      anim = w < 1 ? requestAnimationFrame(passo) : 0;
      if (w === 1) avvisaCambio();
    };
    anim = requestAnimationFrame(passo);
  }
  /** Porta un Paese al centro, a una grandezza che lascia vedere anche i vicini. */
  function verso(id) {
    const q = luoghi[id];
    if (!q) return;
    const [o, s, e, n] = q.vista;
    const lat = (s + n) / 2;
    const largo = Math.sin(Math.min(80, ((e - o) / 2) * Math.cos(lat * RAD)) * RAD);
    const alto = Math.sin(Math.min(80, (n - s) / 2) * RAD);
    const r = Math.min((vw * 0.3) / Math.max(largo, 1e-4), (vh * 0.3) / Math.max(alto, 1e-4), intero() * 11);
    vola({ lon: (o + e) / 2, lat, r });
  }
  /** Gira il globo di (dx, dy) pixel, misurati al centro. */
  function trascina(dx, dy) {
    vista.lat = limita(vista.lat + dy / vista.r / RAD, -85, 85);
    vista.lon = giro(vista.lon - dx / (vista.r * Math.max(0.3, Math.cos(vista.lat * RAD))) / RAD);
  }
  /** Gira il globo finché il punto geografico dato cade in (mx, my). Falso se non si può, o se girerebbe di colpo. */
  function porta([lon, lat], mx, my) {
    const x = (mx - vw / 2) / vista.r;
    const y = (vh / 2 - my) / vista.r;
    const q = 1 - x * x - y * y;
    if (q < 0.05) return false;
    const z = Math.sqrt(q);
    const seno = Math.sin(lat * RAD) / Math.hypot(y, z);
    if (Math.abs(seno) > 0.999) return false;
    // due latitudini del centro vanno bene: si tiene la più vicina a quella di adesso
    const qui = vista.lat * RAD;
    const [b] = [Math.asin(seno), Math.PI - Math.asin(seno)]
      .map((v) => v - Math.atan2(y, z))
      .sort((v, w) => Math.abs(v - qui) - Math.abs(w - qui));
    const l = giro(lon - Math.atan2(x, z * Math.cos(b) - y * Math.sin(b)) / RAD);
    if (Math.abs(b) > 85 * RAD || Math.abs(giro(l - vista.lon)) > 12) return false;
    vista.lon = l;
    vista.lat = b / RAD;
    return true;
  }
  /** Sposta sotto (x1, y1) il punto del globo che stava sotto (x0, y0). */
  function afferra(x0, y0, x1, y1) {
    orienta();
    const p = inversa(x0, y0);
    if (!p || !porta(p, x1, y1)) trascina(x1 - x0, y1 - y0);
  }
  /** Ingrandisce attorno al punto dato, che resta sotto il dito o il mouse. */
  function scala(f, mx = vw / 2, my = vh / 2) {
    orienta();
    const p = inversa(mx, my);
    vista.r = entro(vista.r * f);
    if (p) porta(p, mx, my);
    avvisaCambio();
    chiedi();
  }

  function comandi() {
    const dita = new Map();
    let coppia = null;
    let mosso = 0;
    let vx = 0;
    let vy = 0;
    let tp = 0;
    let doppio = -1e9;
    const qui = (e) => {
      const b = tela.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const passa = (e) => {
      const p = qui(e);
      const id = trova(p.x, p.y, false);
      if (id !== sopra) {
        sopra = id;
        chiedi();
      }
      tela.classList.toggle('sopra', !!id);
      avvisaSopra(id, p.x, p.y);
    };
    const esci = () => {
      if (sopra) chiedi();
      sopra = null;
      avvisaSopra(null);
    };
    tela.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      ferma();
      tela.setPointerCapture(e.pointerId);
      dita.set(e.pointerId, qui(e));
      if (dita.size === 1) mosso = 0;
      coppia = null;
      vx = vy = 0;
      tp = e.timeStamp;
    });
    tela.addEventListener('pointermove', (e) => {
      const d = dita.get(e.pointerId);
      if (!d) {
        if (e.pointerType === 'mouse') passa(e);
        return;
      }
      const p = qui(e);
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      Object.assign(d, p);
      mosso += Math.hypot(dx, dy);
      if (dita.size === 1) {
        if (mosso < 5) return;
        inMoto = true;
        tela.classList.add('sposta');
        esci();
        afferra(p.x - dx, p.y - dy, p.x, p.y);
        const dt = Math.max(1, e.timeStamp - tp);
        tp = e.timeStamp;
        vx = vx * 0.6 + (dx / dt) * 0.4;
        vy = vy * 0.6 + (dy / dt) * 0.4;
        chiedi();
      } else if (dita.size === 2) {
        const [a, b] = [...dita.values()];
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
        if (coppia) {
          inMoto = true;
          afferra(coppia.x, coppia.y, m.x, m.y);
          scala(m.d / coppia.d, m.x, m.y);
        }
        coppia = m;
        mosso = 99;
      }
    });
    const alza = (e) => {
      if (!dita.delete(e.pointerId)) return;
      coppia = null;
      tela.classList.remove('sposta');
      if (dita.size) return;
      inMoto = false;
      const p = qui(e);
      if (e.type === 'pointerup' && mosso < 8) {
        if (e.timeStamp - doppio < 300) {
          doppio = -1e9;
          return scala(2, p.x, p.y);
        }
        doppio = e.timeStamp;
        clic(trova(p.x, p.y, e.pointerType !== 'mouse'));
      } else if (e.type === 'pointerup' && !calmo.matches && e.timeStamp - tp < 60 && Math.hypot(vx, vy) > 0.15) {
        // lasciato in corsa, continua a girare e rallenta
        let t = performance.now();
        const scivola = (n) => {
          const dt = n - t;
          t = n;
          cronometra(dt);
          trascina(vx * dt, vy * dt);
          const f = Math.pow(0.9965, dt);
          vx *= f;
          vy *= f;
          inMoto = Math.hypot(vx, vy) > 0.02;
          disegna();
          anim = inMoto ? requestAnimationFrame(scivola) : 0;
        };
        anim = requestAnimationFrame(scivola);
      }
      chiedi();
    };
    tela.addEventListener('pointerup', alza);
    tela.addEventListener('pointercancel', alza);
    tela.addEventListener('pointerleave', esci);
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
        const p = qui(e);
        scala(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
      },
      { passive: false },
    );
    tela.addEventListener('keydown', (e) => {
      const s = Math.min(90, vista.r * 0.3);
      const m = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
      if (m) {
        ferma();
        trascina(...m);
        chiedi();
        e.preventDefault();
      } else if (e.key === '+' || e.key === '=') scala(1.5);
      else if (e.key === '-') scala(1 / 1.5);
      else if (e.key === '0') vola({ r: intero() });
    });
  }

  function misura() {
    const b = tela.parentElement.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const prima = vw ? vista.r / intero() : 1;
    vw = b.width;
    vh = b.height;
    const nitidezza = Math.min(2, devicePixelRatio || 1);
    if (nitidezza !== dpr) timbri.clear();
    dpr = nitidezza;
    fitto = 0; // la tela si rifà al prossimo disegno
    vista.r = entro(prima * intero());
    // subito, non al prossimo fotogramma: altrimenti ridimensionando la tela lampeggia
    if (livelli.bassa) disegna();
    else chiedi();
  }

  leggiTema();
  misura();
  new ResizeObserver(misura).observe(tela.parentElement);
  comandi();

  return {
    vista,
    trova,
    vola,
    verso,
    scala,
    chiedi,
    leggiTema,
    intero,
    carica(livello, topo) {
      livelli[livello] = prepara(topo);
      if (topo.punti) {
        luoghi = Object.fromEntries(
          Object.entries(topo.punti).map(([id, [lon, lat, w, h, ...riquadro]]) => [
            id,
            { v: vettore(lon, lat), w: w * Math.cos(lat * RAD), h, vista: riquadro },
          ]),
        );
      }
      chiedi();
    },
    scegli(id) {
      scelto = id;
      chiedi();
    },
    nuoviCaratteri() {
      larghezze.clear();
      timbri.clear();
      chiedi();
    },
    /** Dove si trova un Paese sullo schermo; `z` vicino a 1 vuol dire al centro. */
    dove(id) {
      orienta();
      return proietta(luoghi[id].v);
    },
    stato: () => ({ scelto, r: vista.r, alta: !!livelli.alta, lento, inMoto: inMoto || !!anim }),
  };
}
