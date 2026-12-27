// Prova la pagina in un browser vero, da computer e da telefono.
//   npm run prove
// Usa Google Chrome se è installato sul computer.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { servi } from './servi.mjs';

const cartella = fileURLToPath(new URL('../dist/prova', import.meta.url));
const { indirizzo: SITO, chiudi } = await servi(cartella, { percorso: '/bigAIP/' });
const root = process.getuid?.() === 0;
const browser = await chromium.launch({ channel: 'chrome', args: root ? ['--no-sandbox'] : [] });
const errori = new Set();
let superate = 0;
const ok = (testo) => {
  superate++;
  console.log('ok  ' + testo);
};

/** Apre la pagina e aspetta che i confini dettagliati siano arrivati e il globo sia fermo. */
async function apri(opzioni) {
  const pagina = await (await browser.newContext(opzioni)).newPage();
  pagina.on('console', (m) => m.type() === 'error' && errori.add(m.text()));
  pagina.on('pageerror', (e) => errori.add(e.message));
  pagina.on('request', (r) => {
    if (!r.url().startsWith(SITO) && !r.url().startsWith('data:')) errori.add('richiesta esterna: ' + r.url());
  });
  await pagina.goto(SITO);
  await pagina.waitForFunction(() => window.bigaipProva?.globo()?.stato().alta);
  await fermo(pagina);
  return pagina;
}
const fermo = (pagina) => pagina.waitForFunction(() => !window.bigaipProva.globo().stato().inMoto);

/** Punto della finestra in cui si trova un Paese. Con `giro` prima ruota il globo e lo lascia lontano dal centro. */
const dove = (pagina, id, giro) =>
  pagina.evaluate(
    async ([id, giro]) => {
      const g = window.bigaipProva.globo();
      if (giro) {
        const { punti } = await (await fetch('mappa-bassa.json')).json();
        Object.assign(g.vista, { lon: punti[id][0] + giro[0], lat: Math.max(-85, Math.min(85, punti[id][1] + giro[1])) });
      }
      const { x, y, z } = g.dove(id);
      const q = document.querySelector('#mappa').getBoundingClientRect();
      if (z <= 0) throw new Error(id + ' sta dietro al globo');
      return [q.left + x, q.top + y];
    },
    [id, giro],
  );
const vista = (pagina) => pagina.evaluate(() => ({ ...window.bigaipProva.globo().vista }));
const scheda = (pagina) => pagina.textContent('#nome-paese');
const area = (pagina, nome) => pagina.locator('.area > button', { hasText: new RegExp(`^${nome}\\d`) });

// ---------- Computer ----------
let p = await apri({ viewport: { width: 1440, height: 900 } });

const DA_CLICCARE = {
  BR: 'Brasile', LY: 'Libia', CN: 'Cina', AU: 'Australia', WS: 'Samoa', US: 'Stati Uniti', LS: 'Lesotho', FJ: 'Figi', RU: 'Russia',
};
for (const [id, nome] of Object.entries(DA_CLICCARE)) {
  await p.keyboard.press('Escape');
  await p.mouse.click(...(await dove(p, id, [-22, 14])));
  await p.waitForTimeout(340);
  await fermo(p);
  assert.equal(await scheda(p), nome);
}
ok('clic sul globo: 9 Paesi, anche lontano dal centro, isole ed enclave comprese');

assert.match(await p.getAttribute('#scheda .collegamenti a', 'href'), /^http:\/\/www\.caica\.ru/);
assert.equal(await p.getAttribute('#scheda .collegamenti a', 'target'), '_blank');
ok('la scheda porta al link giusto, in una nuova finestra');

assert.equal(await p.evaluate(() => location.hash), '#RU');
await p.keyboard.press('Escape');
assert(await p.isHidden('#scheda'));
assert(await p.isVisible('#indice'));
ok('Esc chiude la scheda e riporta all’elenco');

await p.mouse.move(...(await dove(p, 'MX', [10, 5])));
await p.waitForTimeout(80);
assert.match(await p.textContent('#fumetto'), /Messico/);
ok('passando sopra un Paese compare il nome');

await p.fill('#cerca', 'paro');
assert.match(await p.textContent('#trovati'), /Bhutan/);
await p.keyboard.press('Enter');
await p.waitForTimeout(60);
await fermo(p);
assert.equal(await scheda(p), 'Bhutan');
const centro = await vista(p);
assert(Math.hypot(centro.lon - 90.4, centro.lat - 27.4) < 1.5, 'il globo non è arrivato sul Bhutan');
ok('la ricerca di «paro» porta al Bhutan e gira il globo fin lì');

const RICERCHE = {
  'inghil': 'Regno Unito', 'curacao': 'Curaçao', 'usa': 'Stati Uniti', 'olanda': 'Paesi Bassi', 'fær': 'Isole Fær Øer',
  'faer': 'Isole Fær Øer', 'saint-pierre': 'Saint-Pierre e Miquelon', "sant'el": 'Sant’Elena e Ascensione',
  'emirati': 'Emirati Arabi Uniti',
};
for (const [testo, atteso] of Object.entries(RICERCHE)) {
  await p.fill('#cerca', testo);
  assert.equal(await p.textContent('#trovati .voce-paese:first-child b'), atteso, testo);
}
ok('ricerca con accenti, sinonimi e apostrofi');

await p.fill('#cerca', 'xyz');
assert.match(await p.textContent('#trovati'), /Nessun Paese/);
await p.fill('#cerca', '');
await p.keyboard.press('Escape');
ok('una ricerca senza risultati viene spiegata');

const contaIndice = () => p.evaluate(() => [...document.querySelectorAll('.area > button span')].reduce((n, s) => n + +s.textContent, 0));
const totale = await p.evaluate(async () => (await (await fetch('aip.json')).json()).paesi.length);
const verdi = await p.evaluate(() => +document.querySelector('#legenda .verde .numero').textContent);
await p.click('#legenda .verde');
assert.equal(await contaIndice(), totale - verdi);
for (const c of ['blu', 'arancione', 'rosso']) await p.click('#legenda .' + c);
assert.match(await p.textContent('#aree'), /Tutti i colori sono nascosti/);
for (const c of ['verde', 'blu', 'arancione', 'rosso']) await p.click('#legenda .' + c);
assert.equal(await contaIndice(), totale);
ok(`la legenda filtra globo ed elenco (${totale} schede)`);

const prima = (await vista(p)).r;
await p.click('#zoom [data-zoom="1.8"]');
await p.waitForTimeout(40);
await fermo(p);
assert((await vista(p)).r > prima * 1.7);
await p.click('#tutto');
await p.waitForTimeout(40);
await fermo(p);
assert(await p.isHidden('#tutto'));
ok('i pulsanti ingrandiscono e riportano al globo intero');

// la rotella ingrandisce attorno al mouse, il trascinamento porta con sé il punto afferrato
const qui = await dove(p, 'TR', [-15, -8]);
await p.mouse.move(...qui);
for (let i = 0; i < 4; i++) await p.mouse.wheel(0, -200);
await p.waitForTimeout(250);
const dopo = await dove(p, 'TR');
assert(Math.hypot(dopo[0] - qui[0], dopo[1] - qui[1]) < 3, 'con la rotella il punto sotto il mouse si è spostato');
const presa = await dove(p, 'TR', [0, 0]);
await p.mouse.move(...presa);
await p.mouse.down();
await p.mouse.move(presa[0] + 120, presa[1] + 60, { steps: 12 });
await p.waitForTimeout(120);
await p.mouse.up();
await fermo(p);
const lasciata = await dove(p, 'TR');
assert(Math.hypot(lasciata[0] - presa[0] - 120, lasciata[1] - presa[1] - 60) < 12, 'il globo non segue il mouse');
assert(await p.isHidden('#scheda'), 'un trascinamento non deve aprire una scheda');
ok('rotella e trascinamento seguono il punto sotto il mouse');

await p.focus('#mappa');
const lon = (await vista(p)).lon;
await p.keyboard.press('ArrowRight');
await p.waitForTimeout(40);
assert((await vista(p)).lon > lon);
ok('il globo gira anche con le frecce');

const AREE = {
  'Europa': [16, 52], 'Medio Oriente': [46, 27], 'Asia': [92, 32], 'Africa': [18, 2], 'Nord e Centro America': [-95, 42],
  'Sud America': [-60, -20], 'Oceania': [155, -18],
};
let righe = 0;
for (const [nome, [a, b]] of Object.entries(AREE)) {
  await area(p, nome).click();
  await p.waitForTimeout(40);
  await fermo(p);
  const v = await vista(p);
  assert(Math.hypot(v.lon - a, v.lat - b) < 0.5, nome);
  righe += await p.locator('.area li').count();
}
assert.equal(righe, totale);
ok('le 7 aree si aprono, girano il globo e contengono tutte le schede');

const incomplete = await p.evaluate(async () => {
  const { paesi } = await (await fetch('aip.json')).json();
  const male = [];
  for (const x of paesi) {
    location.hash = x.id;
    await new Promise((fatto) => setTimeout(fatto, 12));
    const s = document.querySelector('#scheda');
    if (document.querySelector('#nome-paese').textContent !== x.nome) male.push(`${x.id}: nome`);
    if (s.querySelectorAll('a').length !== x.link.length) male.push(`${x.id}: link`);
    if (x.colore !== 'verde' && !/Come recuperar/.test(s.innerText)) male.push(`${x.id}: nota`);
    if (x.colore === 'rosso' && !/Perché è in rosso/.test(s.innerText)) male.push(`${x.id}: motivo`);
  }
  return male;
});
assert.deepEqual(incomplete, []);
ok('tutte le schede sono complete: note per blu, arancioni e rossi, motivo per i rossi');

// ---------- Ogni Paese si trova nel punto giusto ----------
p = await apri({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const sbagliati = await p.evaluate(async () => {
  const g = window.bigaipProva.globo();
  const { punti } = await (await fetch('mappa-bassa.json')).json();
  const male = [];
  for (const id in punti) {
    const [lon, lat] = punti[id];
    for (const [dx, dy, k] of [[-30, 20, 1], [8, -5, 6]]) {
      Object.assign(g.vista, { lon: lon + dx, lat: Math.max(-85, Math.min(85, lat + dy)), r: g.intero() * k });
      const { x, y } = g.dove(id);
      const trovato = g.trova(x, y, true);
      if (trovato !== id) male.push(`${id} (${trovato}) a ${k}×`);
    }
  }
  return male;
});
// da lontano alcune isole e microstati stanno a pochi pixel dal vicino: lì vince il puntino più vicino
assert.deepEqual(sbagliati.filter((t) => t.endsWith('6×')), []);
assert(sbagliati.length <= 6, 'da lontano: ' + sbagliati.join(', '));
ok('ogni Paese risponde nel punto in cui è disegnato');

// ---------- Telefono ----------
p = await apri({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
ok('telefono: niente scorrimento laterale');

await p.evaluate(() => (location.hash = 'TO'));
await p.waitForTimeout(60);
await fermo(p);
assert.equal(await scheda(p), 'Tonga');
await p.tap('#scheda .indietro');
assert(await p.isHidden('#scheda'));
ok('telefono: la scheda si apre e si chiude');

await area(p, 'Africa').tap();
await p.waitForTimeout(60);
await fermo(p);
await p.touchscreen.tap(...(await dove(p, 'DZ')));
await p.waitForTimeout(400);
assert.equal(await scheda(p), 'Algeria');
ok('telefono: tocco sul globo');

await p.tap('#scheda .indietro');
const piccoli = await p.evaluate(() =>
  [...document.querySelectorAll('button, input, a')]
    .filter((n) => n.offsetParent && !n.closest('dialog') && n.getBoundingClientRect().height < 44)
    .map((n) => n.textContent || n.id),
);
assert.deepEqual(piccoli, []);
ok('telefono: ogni pulsante è alto almeno 44 pixel');

/** Paesi che, una volta scelti, restano fuori dal globo visibile o coperti dal pannello. */
const nascosti = (pagina) =>
  pagina.evaluate(async () => {
    const g = window.bigaipProva.globo();
    const { paesi } = await (await fetch('aip.json')).json();
    const male = [];
    for (const { id, nome } of paesi) {
      location.hash = id;
      await new Promise((fatto) => setTimeout(fatto, 20));
      const q = document.querySelector('#mappa').getBoundingClientRect();
      const s = document.querySelector('#scheda').getBoundingClientRect();
      const { x, y, z } = g.dove(id);
      const libera = s.right <= q.left + 1 || s.top >= q.bottom - 1;
      if (z <= 0 || x < 0 || y < 0 || x > q.width || y > q.height || !libera) male.push(nome);
    }
    return male;
  });

const SCHERMI = {
  'telefono 390×844': { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  'telefono 360×640': { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true },
  'telefono in orizzontale': { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  'tablet 820×1180': { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true },
  'tablet 1024×768': { viewport: { width: 1024, height: 768 } },
  'computer 1440×900': { viewport: { width: 1440, height: 900 } },
};
for (const [nome, schermo] of Object.entries(SCHERMI)) {
  p = await apri({ ...schermo, reducedMotion: 'reduce' });
  assert.deepEqual(await nascosti(p), [], nome);
}
ok(`il Paese scelto resta sempre in vista, su ${Object.keys(SCHERMI).length} tipi di schermo`);

// ---------- Errori di chi modifica i dati ----------
p = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage();
await p.route('**/aip.json', (r) => r.fulfill({ contentType: 'application/json', body: '{ "paesi": [ { "id": "IT", ] }' }));
await p.goto(SITO);
await p.waitForSelector('#avviso:not([hidden])');
assert.match(await p.textContent('#avviso'), /aip\.json contiene un errore di scrittura/);
ok('un errore di scrittura in aip.json viene spiegato nella pagina');

await p.unroute('**/aip.json');
await p.route('**/aip.json', async (r) => {
  const dati = await (await fetch(SITO + 'aip.json')).json();
  dati.paesi[0].colore = 'viola';
  dati.paesi[1].link = [{ testo: 'male', url: 'javascript:alert(1)' }];
  await r.fulfill({ json: dati });
});
await p.goto(SITO + '?2');
await p.waitForSelector('#avviso:not([hidden])');
assert.match(await p.textContent('#avviso'), /viola/);
ok('un colore sbagliato viene segnalato e i link non web vengono scartati');

assert.deepEqual([...errori], []);
ok('nessun errore in console e nessuna richiesta verso l’esterno');
console.log(`${superate} prove superate`);
await browser.close();
chiudi();
