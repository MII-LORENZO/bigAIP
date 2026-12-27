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

/** Apre la pagina e aspetta la mappa dettagliata. Segna gli errori e ogni richiesta verso l'esterno. */
async function apri(opzioni) {
  const pagina = await (await browser.newContext(opzioni)).newPage();
  pagina.on('console', (m) => m.type() === 'error' && errori.add(m.text()));
  pagina.on('pageerror', (e) => errori.add(e.message));
  pagina.on('request', (r) => {
    if (!r.url().startsWith(SITO) && !r.url().startsWith('data:')) errori.add('richiesta esterna: ' + r.url());
  });
  await pagina.goto(SITO);
  await pagina.waitForFunction(() => window.bigaipProva?.stato().alta);
  return pagina;
}

/** Posizione sullo schermo del nome di un Paese, a destra del riquadro della legenda. */
const dove = (pagina, id) =>
  pagina.evaluate((id) => {
    const { vista, punti } = window.bigaipProva;
    const giro = 3600 * vista.k;
    const telefono = matchMedia('(max-width: 820px)').matches;
    const minimo = telefono ? 0 : document.querySelector('#cartiglio').getBoundingClientRect().right + 4;
    let x = innerWidth / 2 + (punti[id].x - vista.x) * vista.k;
    while (x < minimo) x += giro;
    while (x > innerWidth) x -= giro;
    return [x, innerHeight / 2 + (punti[id].y - vista.y) * vista.k];
  }, id);

const scheda = (pagina) => pagina.textContent('#nome-paese');
const zona = (pagina, nome) => pagina.locator('#zone button', { hasText: new RegExp(`^${nome}$`) });

// ---------- Computer ----------
let p = await apri({ viewport: { width: 1440, height: 900 } });

const DA_CLICCARE = { BR: 'Brasile', LY: 'Libia', CN: 'Cina', AU: 'Australia', WS: 'Samoa', US: 'Stati Uniti', LS: 'Lesotho', RU: 'Russia' };
for (const [id, nome] of Object.entries(DA_CLICCARE)) {
  await p.keyboard.press('Escape');
  await p.mouse.move(5, 895);
  await p.mouse.click(...(await dove(p, id)));
  await p.waitForTimeout(340);
  assert.equal(await scheda(p), nome);
}
ok('clic sulla mappa: 8 Paesi, isole ed enclave comprese');

assert.match(await p.getAttribute('#scheda a', 'href'), /^http:\/\/www\.caica\.ru/);
assert.equal(await p.getAttribute('#scheda a', 'target'), '_blank');
ok('la scheda porta al link giusto, in una nuova finestra');

assert.equal(await p.evaluate(() => location.hash), '#RU');
await p.keyboard.press('Escape');
assert(await p.isHidden('#scheda'));
ok('Esc chiude la scheda');

await p.mouse.move(...(await dove(p, 'MX')));
await p.waitForTimeout(80);
assert.match(await p.textContent('#fumetto'), /Messico/);
ok('passando sopra un Paese compare il nome');

await p.fill('#cerca', 'paro');
assert.match(await p.textContent('#trovati'), /Bhutan/);
await p.keyboard.press('Enter');
await p.waitForTimeout(700);
assert.equal(await scheda(p), 'Bhutan');
ok('la ricerca di «paro» porta al Bhutan');

const RICERCHE = {
  'inghil': 'Regno Unito', 'curacao': 'Curaçao', 'usa': 'Stati Uniti', 'olanda': 'Paesi Bassi', 'fær': 'Isole Fær Øer',
  'faer': 'Isole Fær Øer', 'saint-pierre': 'Saint-Pierre e Miquelon', "sant'el": 'Sant’Elena e Ascensione',
  'emirati': 'Emirati Arabi Uniti',
};
for (const [testo, atteso] of Object.entries(RICERCHE)) {
  await p.fill('#cerca', testo);
  assert.equal(await p.textContent('#trovati .striscia:first-child b'), atteso, testo);
}
ok('ricerca con accenti, sinonimi e apostrofi');

await p.fill('#cerca', 'xyz');
assert.match(await p.textContent('#trovati'), /Nessun Paese/);
await p.fill('#cerca', '');
ok('una ricerca senza risultati viene spiegata');

const inElenco = p.locator('#strisce .striscia');
const totale = await p.evaluate(async () => (await (await fetch('aip.json')).json()).paesi.length);
const verdi = await p.evaluate(() => +document.querySelector('#legenda .verde .numero').textContent);
await p.click('#legenda .verde');
await p.click('#apri-elenco');
assert.equal(await inElenco.count(), totale - verdi);
await p.click('#chiudi-elenco');
await p.click('#legenda .verde');
await p.click('#apri-elenco');
assert.equal(await inElenco.count(), totale);
await p.click('#chiudi-elenco');
ok(`la legenda filtra mappa ed elenco (${totale} schede)`);

const zoom = () => p.evaluate(() => window.bigaipProva.stato().k);
const prima = await zoom();
await p.click('#zoom button:first-child');
assert((await zoom()) > prima * 1.5);
await p.mouse.move(800, 450);
await p.mouse.wheel(0, -400);
await p.waitForTimeout(60);
await p.mouse.down();
await p.mouse.move(500, 400, { steps: 6 });
await p.mouse.up();
ok('zoom con pulsanti e rotella, trascinamento');

for (const z of ['Mondo', 'Europa', 'Medio Oriente', 'Asia', 'Africa', 'Nord e Centro America', 'Sud America', 'Oceania']) {
  await zona(p, z).click();
  await p.waitForTimeout(620);
}
ok('le 8 zone si aprono');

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

// ---------- Telefono ----------
p = await apri({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
ok('telefono: niente scorrimento laterale');

await p.evaluate(() => (location.hash = 'TO'));
await p.waitForTimeout(800);
assert.equal(await scheda(p), 'Tonga');
assert((await p.locator('#scheda .capo button').boundingBox()).height >= 44);
await p.tap('#scheda .capo button');
assert(await p.isHidden('#scheda'));
ok('telefono: la scheda si apre e si chiude');

await zona(p, 'Africa').evaluate((b) => b.click());
await p.waitForTimeout(700);
await p.touchscreen.tap(...(await dove(p, 'DZ')));
await p.waitForTimeout(400);
assert.equal(await scheda(p), 'Algeria');
ok('telefono: tocco sulla mappa');

/** Paesi che, una volta scelti, restano nascosti dalla scheda o fuori dallo schermo. */
const nascosti = (pagina) =>
  pagina.evaluate(async () => {
    const { vista, punti } = window.bigaipProva;
    const { paesi } = await (await fetch('aip.json')).json();
    const piccolo = matchMedia('(max-width: 820px), (max-height: 500px)').matches;
    const male = [];
    for (const { id, nome } of paesi) {
      location.hash = id;
      await new Promise((fatto) => setTimeout(fatto, 25));
      const barra = document.querySelector('#cartiglio').getBoundingClientRect();
      const scheda = document.querySelector('#scheda').getBoundingClientRect();
      const sotto = scheda.width > innerWidth * 0.7;
      const sinistra = piccolo ? 0 : barra.right;
      const destra = sotto ? innerWidth : scheda.left;
      const giro = 3600 * vista.k;
      const y = innerHeight / 2 + (punti[id].y - vista.y) * vista.k;
      let x = innerWidth / 2 + (punti[id].x - vista.x) * vista.k;
      while (x > sinistra) x -= giro;
      const visibile = x + giro <= destra && y >= (piccolo ? barra.bottom : 0) && y <= (sotto ? scheda.top : innerHeight);
      if (!visibile) male.push(nome);
    }
    return male;
  });

const SCHERMI = {
  'telefono 390×844': { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  'telefono 360×640': { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true },
  'telefono in orizzontale': { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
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
