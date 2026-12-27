// Controlla che punti noti cadano nel Paese giusto: capitali, enclave, territori lontani e aree contese.
// Serve soprattutto dopo aver rifatto i confini con npm run mappa.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { feature } from 'topojson-client';

const mappa = JSON.parse(fs.readFileSync(new URL('../mappa/mappa-alta.json', import.meta.url)));
const forme = feature(mappa, mappa.objects.p).features;

function dentro([x, y], anelli) {
  let si = false;
  for (const a of anelli) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const [xi, yi] = a[i];
      const [xj, yj] = a[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) si = !si;
    }
  }
  return si;
}
const paeseIn = (lon, lat) =>
  forme.find(({ geometry: g }) => {
    const poligoni = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    return poligoni.some((p) => dentro([lon, lat], p));
  })?.id ?? 'mare';

const PUNTI = {
  // capitali e aeroporti
  'Roma': [12.5, 41.9, 'IT'], 'Paro': [89.42, 27.43, 'BT'], 'Tokyo': [139.6, 35.75, 'JP'], 'Pechino': [116.4, 39.9, 'CN'],
  'Nuova Delhi': [77.2, 28.6, 'IN'], 'Ottawa': [-75.7, 45.35, 'CA'], 'Canberra': [149.1, -35.3, 'AU'],
  'Wellington': [175.0, -41.1, 'NZ'], 'Brasilia': [-47.9, -15.8, 'BR'], 'Nairobi': [36.8, -1.3, 'KE'],
  // enclave e parti staccate
  'Kaliningrad': [20.8, 54.7, 'RU'], 'Nakhchivan': [45.4, 39.25, 'AZ'], 'Cabinda': [12.4, -5.2, 'AO'],
  'Oecusse': [124.35, -9.3, 'TL'], 'Lesotho': [28.3, -29.5, 'LS'], 'Alaska': [-150, 64, 'US'], 'Hawaii': [-155.5, 19.6, 'US'],
  // territori con un AIP diverso da quello della madrepatria
  'Groenlandia': [-42, 72, 'GL'], 'Guyana francese': [-53, 4, 'GF'], 'Riunione': [55.5, -21.1, 'RE'],
  'Nuova Caledonia': [165.5, -21.4, 'NC'], 'Porto Rico': [-66.4, 18.2, 'PR'], 'Falkland': [-59, -51.8, 'FK'],
  // confini nella versione italiana di Natural Earth
  'Crimea': [34.1, 45.2, 'UA'], 'Transnistria': [29.5, 47, 'MD'], 'Abkhazia': [41.3, 43, 'GE'], 'Kosovo': [21, 42.6, 'XK'],
  'Cipro nord': [33.4, 35.27, 'CY'], 'Sahara Occidentale': [-13, 25, 'EH'], 'Somaliland': [45, 9.6, 'SO'],
  'Taiwan': [121, 23.7, 'TW'],
  // aree lasciate in grigio, o troppo piccole per comparire
  'Golan': [35.8, 33.05, '-'], 'Abyei': [28.4, 9.7, '-'], 'Bir Tawil': [33.7, 21.87, '-'], 'Kerguelen': [69.5, -49.3, '-'],
  'Antartide': [80, -75, '-'], 'Polo Sud': [10, -89.5, '-'],
  'Spratly': [114.36, 10.38, 'mare'],
};

for (const [luogo, [lon, lat, atteso]] of Object.entries(PUNTI)) assert.equal(paeseIn(lon, lat), atteso, luogo);
console.log(`ok  ${Object.keys(PUNTI).length} punti noti cadono nel Paese giusto`);

const { paesi } = await import('../dati/dati.mjs');
const senzaForma = Object.keys(paesi).filter((id) => !forme.some((f) => f.id === id));
const senzaScheda = forme.map((f) => f.id).filter((id) => id !== '-' && !paesi[id]);
assert.deepEqual({ senzaForma, senzaScheda }, { senzaForma: [], senzaScheda: [] });
console.log(`ok  ${Object.keys(paesi).length} schede, ognuna con la sua forma sul globo`);
