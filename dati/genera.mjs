// Controlla i dati di dati.mjs e prepara aip.json, il file che la pagina legge.
import fs from 'node:fs';
import { alias, aree, meta, nomi, paesi } from './dati.mjs';

const nomiNE = JSON.parse(fs.readFileSync(new URL('../mappa/nomi.json', import.meta.url)));

// Stati che EUROCONTROL indica nella libreria AIP di EAD Basic: è una seconda strada, gratuita con
// registrazione, utile quando il sito nazionale non funziona
const EAD = 'https://www.ead.eurocontrol.int/cms-eadbasic/opencms/en/login/ead-basic/';
const IN_EAD = new Set(
  ('AL AT BY BE LU BA BG HR CY CZ DK FO GL EE FI MK FR DE GR HU IS IE XK LV LT MT MD ME NL NO PT RO RS SK SI ES SE TR ' +
    'GB KZ KG').split(' '),
);
export const COLORI = ['verde', 'blu', 'arancione', 'rosso'];

const errori = [];
const areaDi = {};
for (const [area, codici] of Object.entries(aree)) {
  for (const id of codici.split(' ')) {
    if (areaDi[id]) errori.push(`${id}: compare in due aree`);
    if (!paesi[id]) errori.push(`${id}: manca la scheda`);
    areaDi[id] = area;
  }
}

export const schede = Object.entries(paesi).map(([id, p]) => {
  const nome = nomi[id] || nomiNE[id];
  if (!nome) errori.push(`${id}: manca il nome`);
  if (!areaDi[id]) errori.push(`${id}: manca l'area`);
  if (p.colore !== 'verde' && !p.come) errori.push(`${id}: manca la nota su come recuperare l'AIP`);
  if (p.colore === 'rosso' && !(p.motivo && p.causa)) errori.push(`${id}: manca il motivo del rosso`);
  if (p.colore !== 'rosso' && !p.link.length) errori.push(`${id}: manca il link`);
  for (const l of p.link) {
    if (!/^https?:\/\/[^\s/]+\.[^\s]+$/.test(l.url)) errori.push(`${id}: link non valido: ${l.url}`);
  }

  let link = p.link;
  if (IN_EAD.has(id)) {
    link = link.filter((l) => l.url !== EAD);
    link = [...link, { testo: 'EAD Basic, in alternativa (con registrazione)', url: EAD }];
  }
  // i campi vuoti non finiscono nel file; l'ordine è quello documentato in docs/dati.md
  const { colore, ente, causa, motivo, come, nota, controllo } = p;
  return { id, nome, area: areaDi[id], colore, ente, causa, motivo, come, nota, link, controllo, cerca: alias[id] };
});

if (errori.length) {
  console.error('Errori in dati/dati.mjs:\n  ' + errori.join('\n  '));
  process.exit(1);
}
schede.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));

const righe = schede.map((s) => '    ' + JSON.stringify(s, null, 2).replace(/\n/g, '\n    '));
export const aipJson =
  `{\n  "versione": "${meta.versione}",\n  "dati_del": "${meta.dati_del}",\n  "paesi": [\n` +
  `${righe.join(',\n')}\n  ]\n}\n`;

export const quanti = (colore) => schede.filter((s) => s.colore === colore).length;
export const riepilogo = `${schede.length} schede: ${COLORI.map((c) => `${quanti(c)} ${c}`).join(', ')}`;
