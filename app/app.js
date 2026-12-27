import { creaGlobo } from './globo.js';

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
  verde: { lunga: 'Pubblico, senza registrazione', corta: 'Libero' },
  blu: { lunga: 'Pubblico e gratuito, con registrazione', corta: 'Con account' },
  arancione: { lunga: 'In teoria gratuito, ma difficile da reperire', corta: 'Difficile' },
  rosso: { lunga: 'Difficile o impossibile da reperire', corta: 'Non si trova' },
};
const ORDINE = Object.keys(COLORI);
const CAUSE = { guerra: 'guerra', 'a pagamento': 'a pagamento', 'non online': 'non è online' };
// centro di ogni area e quante volte ingrandire rispetto al globo intero
const AREE = {
  Europa: [16, 52, 2.4],
  'Medio Oriente': [46, 27, 2.8],
  Asia: [92, 32, 1.25],
  Africa: [18, 2, 1.25],
  'Nord e Centro America': [-95, 42, 1.15],
  'Sud America': [-60, -20, 1.4],
  Oceania: [155, -18, 1.3],
};

const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const attivi = new Set(ORDINE);
const perId = new Map();
let dati;
let globo;
let scelto = null;
let aperta = null; // l'area aperta nell'indice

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

/* ---------- Fumetto ---------- */
function fumetto(id, x, y) {
  const f = $('#fumetto');
  const p = id && perId.get(id);
  if (!p) {
    f.hidden = true;
    return;
  }
  if (f.dataset.id !== id) {
    f.dataset.id = id;
    f.replaceChildren(el('b', {}, p.nome), COLORI[p.colore].lunga);
  }
  f.hidden = false;
  const { clientWidth: vw, clientHeight: vh } = $('#globo');
  const h = f.offsetHeight;
  f.style.transform = `translate(${Math.min(vw - f.offsetWidth - 8, x + 14)}px,${y + 18 + h > vh ? y - h - 12 : y + 18}px)`;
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
const causa = (p) => (p.causa ? ` (${CAUSE[p.causa] || p.causa})` : '');
const blocco = (titolo, testo) => testo && el('div', { class: 'blocco' }, el('h3', {}, titolo), el('p', {}, testo));

function apri(id, { fuoco = false, gira = true } = {}) {
  const p = perId.get(id);
  if (!p) return;
  scelto = id;
  fumetto(null);
  const rosso = p.colore === 'rosso';
  const s = $('#scheda');
  s.className = p.colore;
  s.replaceChildren(
    el('button', { type: 'button', class: 'indietro', onclick: () => chiudi(true) }, 'Tutti i Paesi'),
    el('div', { class: 'fascia tacca ' + p.colore }),
    el(
      'div',
      { class: 'dentro' },
      el('div', {}, el('h2', { id: 'nome-paese', tabindex: '-1' }, p.nome), el('p', { class: 'ente' }, p.ente)),
      el('p', { class: 'stato' }, COLORI[p.colore].lunga + causa(p)),
      rosso && blocco('Perché è in rosso', p.motivo),
      rosso && blocco('Come recuperare le informazioni', p.come),
      p.link.length > 0 &&
        el(
          'div',
          { class: 'collegamenti' },
          ...p.link.map((l, i) => {
            const primo = !i && !rosso;
            return el(
              'a',
              { href: l.url, target: '_blank', rel: 'noopener noreferrer', class: primo && 'primo' },
              (primo ? 'Apri ' : '') + l.testo,
            );
          }),
        ),
      !rosso && blocco('Come recuperarlo', p.come),
      blocco('Da sapere', p.nota),
      el('p', { class: 'controllo' }, controllo(p)),
    ),
  );
  s.hidden = false;
  $('#indice').hidden = true;
  $('#corpo').scrollTop = 0;
  if (location.hash !== '#' + id) indirizzo('#' + id);
  globo.scegli(id);
  if (gira) globo.verso(id);
  if (fuoco) $('#nome-paese').focus({ preventScroll: true });
}
function chiudi(ridai) {
  if (!scelto) return;
  const id = scelto;
  scelto = null;
  globo.scegli(null);
  $('#scheda').hidden = true;
  $('#indice').hidden = false;
  indirizzo(location.pathname + location.search);
  // si torna nell'indice dove si era
  const voce = document.querySelector(`#aree [data-id="${id}"]`);
  voce?.scrollIntoView({ block: 'center' });
  if (ridai === true) (voce || $('#mappa')).focus({ preventScroll: true });
}

/* ---------- Indice: colori e aree ---------- */
const voce = (p, fai, attr = {}) =>
  el(
    'button',
    { type: 'button', class: 'voce-paese ' + p.colore, 'data-id': p.id, onclick: () => fai(p.id), ...attr },
    el('span', { class: 'tacca' }),
    el('b', {}, p.nome),
    el('small', {}, p.causa ? CAUSE[p.causa] || p.causa : COLORI[p.colore].corta),
  );
function riempiAree() {
  const c = $('#aree');
  c.replaceChildren();
  for (const area of new Set([...Object.keys(AREE), ...dati.paesi.map((p) => p.area)])) {
    const qui = dati.paesi.filter((p) => p.area === area && attivi.has(p.colore));
    if (!qui.length) continue;
    const si = area === aperta;
    c.append(
      el(
        'div',
        { class: 'area' },
        el(
          'button',
          { type: 'button', 'aria-expanded': String(si), onclick: () => apriArea(si ? null : area) },
          area,
          el('span', {}, String(qui.length)),
        ),
        si &&
          el(
            'ul',
            {},
            ...qui.map((p) =>
              el(
                'li',
                {},
                voce(p, (id) => apri(id, { fuoco: true })),
              ),
            ),
          ),
      ),
    );
  }
  if (!c.children.length) c.append(el('p', {}, 'Tutti i colori sono nascosti. Riattivane almeno uno.'));
}
function apriArea(area) {
  const prima = aperta;
  aperta = area;
  riempiAree();
  const b = [...document.querySelectorAll('.area > button')].find((n) => n.firstChild.data === (area || prima));
  b?.focus({ preventScroll: true });
  if (!area) return;
  b?.scrollIntoView({ block: 'start' });
  const v = AREE[area];
  if (v) globo.vola({ lon: v[0], lat: v[1], r: globo.intero() * v[2] });
}
function legenda() {
  for (const k of ORDINE) {
    const n = dati.paesi.filter((p) => p.colore === k).length;
    const v = COLORI[k];
    $('#legenda').append(
      el(
        'button',
        {
          type: 'button',
          class: k,
          'aria-pressed': 'true',
          'aria-label': `${v.lunga}: ${n}`,
          onclick: (e) => {
            const si = !attivi.has(k);
            if (si) attivi.add(k);
            else attivi.delete(k);
            e.currentTarget.setAttribute('aria-pressed', String(si));
            riempiAree();
            globo.chiedi();
          },
        },
        el('span', { class: 'tacca' }),
        el('span', { class: 'voce' }, el('span', { class: 'lunga' }, v.lunga), el('span', { class: 'corta' }, v.corta)),
        el('span', { class: 'numero' }, String(n)),
      ),
    );
  }
}

/* ---------- Ricerca ---------- */
const piano = (t) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/ø/gi, 'o')
    .replace(/æ/gi, 'ae')
    .toLowerCase()
    .trim();
/** Più basso è il voto, più il Paese somiglia a quello che si è scritto. */
function voto(p, q) {
  const n = piano(p.nome);
  if (n.startsWith(q)) return 0;
  if ((' ' + n).includes(' ' + q) || p.id.toLowerCase() === q) return 1;
  if ((' ' + piano(p.cerca || '')).includes(' ' + q)) return 2;
  return q.length > 2 && n.includes(q) ? 3 : 9;
}
function ricerca() {
  const c = $('#cerca');
  const t = $('#trovati');
  let att = -1;
  const mostra = (si) => {
    t.hidden = !si;
    c.setAttribute('aria-expanded', String(si));
  };
  const segna = (n) => {
    const o = [...t.querySelectorAll('.voce-paese')];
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
    apri(id, { fuoco: true });
  };
  const cerca = () => {
    const q = piano(c.value);
    att = -1;
    c.removeAttribute('aria-activedescendant');
    if (!q) return mostra(false);
    const r = dati.paesi
      .map((p) => [voto(p, q), p])
      .filter((x) => x[0] < 9)
      .sort((x, y) => x[0] - y[0])
      .slice(0, 8);
    t.replaceChildren(
      ...(r.length
        ? r.map(([, p], i) => voce(p, vai, { role: 'option', id: 'op' + i, tabindex: '-1', 'aria-selected': 'false' }))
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
      const b = t.querySelectorAll('.voce-paese')[att];
      if (b && !t.hidden) vai(b.dataset.id);
    } else if (e.key === 'Escape' && !t.hidden) {
      mostra(false);
      e.stopPropagation();
    }
  });
  t.addEventListener('pointerdown', (e) => e.preventDefault());
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#ricerca')) mostra(false);
  });
}

async function avvia() {
  globo = creaGlobo({
    tela: $('#mappa'),
    colore: (id) => {
      const p = perId.get(id);
      return p && attivi.has(p.colore) ? p.colore : null;
    },
    nome: (id) => perId.get(id)?.nome,
    // un Paese già in vista resta dov'è: gira solo chi è vicino al bordo
    clic: (id) => (id ? apri(id, { gira: globo.dove(id).z < 0.55 }) : chiudi()),
    sopra: fumetto,
    cambio: (vicino) => ($('#tutto').hidden = !vicino),
  });
  let bassa;
  try {
    [dati, bassa] = await Promise.all([carica('aip.json'), carica('mappa-bassa.json')]);
  } catch (e) {
    return avvisa(`Il mappamondo non si carica. ${e.message}`);
  }
  if (!Array.isArray(dati.paesi)) return avvisa('Il mappamondo non si carica. In aip.json manca l’elenco «paesi».');
  const strani = [];
  for (const p of dati.paesi) {
    p.link = Array.isArray(p.link) ? p.link.filter((l) => l && /^https?:\/\//i.test(l.url)) : [];
    if (!COLORI[p.colore]) {
      strani.push(`${p.nome || p.id}: «${p.colore}»`);
      p.colore = 'arancione';
    }
    perId.set(p.id, p);
  }
  if (strani.length) avvisa(`Colore non valido in aip.json, mostrato come arancione. ${strani.join('; ')}.`);

  $('#versione').textContent = dati.versione || '';
  const conta = (t) => dati.paesi.filter((p) => p.link.length && p.controllo === t).length;
  $('#origine').textContent =
    `${dati.paesi.length} schede, dati del ${dati.dati_del}. In ${conta('aperto')} il sito è stato aperto e controllato. In ${conta('elenco')} il link viene dagli elenchi di EUROCONTROL e dell’università aeronautica Embry-Riddle ed è ancora da provare. In ${conta('muto')} il sito non rispondeva. Lo trovi scritto in fondo a ogni scheda.`;
  legenda();
  riempiAree();
  ricerca();
  globo.carica('bassa', bassa);

  $('#zoom').addEventListener('click', (e) => {
    if (e.target.id === 'tutto') globo.vola({ r: globo.intero() });
    else if (e.target.dataset.zoom) globo.vola({ r: globo.vista.r * e.target.dataset.zoom }, 260);
  });
  $('#apri-info').addEventListener('click', () => $('#info').showModal());
  $('#info').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#info').open) chiudi(true);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', globo.leggiTema);
  new MutationObserver(globo.leggiTema).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  Promise.all(['400', '700'].map((peso) => document.fonts.load(peso + ' 14px B612'))).then(globo.nuoviCaratteri);

  const daHash = () => {
    const id = decodeURIComponent(location.hash.slice(1)).toUpperCase();
    if (id && id !== scelto && perId.has(id)) apri(id);
  };
  daHash();
  addEventListener('hashchange', daHash);
  if (!scelto && !calmo.matches) {
    // un giro di apertura, una volta sola
    Object.assign(globo.vista, { lon: -75, lat: 12 });
    globo.vola({ lon: 12, lat: 28 }, 1500);
  }
  try {
    globo.carica('alta', await carica('mappa-alta.json'));
  } catch {
    /* restano i confini semplificati */
  }
}
avvia();
if (PROVA) window.bigaipProva = { globo: () => globo };
