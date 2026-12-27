// Costruisce il sito in dist/sito.
//   npm run compila
// Con --prova lo costruisce in dist/prova, con l'aggancio window.bigaipProva che serve ai test.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { aipJson, riepilogo } from './dati/genera.mjs';

const prova = process.argv.includes('--prova');
const qui = (percorso) => fileURLToPath(new URL(percorso, import.meta.url));
const sito = qui(prova ? 'dist/prova' : 'dist/sito');

const FILE = [
  'app/index.html',
  'app/stile.css',
  'app/icona.svg',
  'app/licenze.txt',
  'mappa/mappa-alta.json',
  'mappa/mappa-bassa.json',
  'node_modules/@fontsource/b612/files/b612-latin-400-normal.woff2',
  'node_modules/@fontsource/b612/files/b612-latin-700-normal.woff2',
];

fs.rmSync(sito, { recursive: true, force: true });
fs.mkdirSync(sito, { recursive: true });
for (const file of FILE) fs.copyFileSync(qui(file), `${sito}/${file.split('/').at(-1)}`);
fs.writeFileSync(`${sito}/aip.json`, aipJson);
await build({
  entryPoints: [qui('app/app.js')],
  outfile: `${sito}/app.js`,
  bundle: true,
  minify: true,
  target: 'es2020',
  define: { PROVA: String(prova) },
  logLevel: 'warning',
});

const peso = fs.readdirSync(sito).reduce((somma, f) => somma + fs.statSync(`${sito}/${f}`).size, 0);
console.log(`${riepilogo}\n${sito}: ${Math.round(peso / 1000)} kB`);
